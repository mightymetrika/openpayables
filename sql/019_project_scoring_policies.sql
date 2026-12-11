-- Versioned scoring tables. Revision zero is the implicit immutable 1/3/8 rubric.
-- Formula scoring is deliberately not enabled in this implementation.
CREATE TABLE openpayables.project_scoring_policies (
  project_id text NOT NULL REFERENCES openpayables.projects(id),
  revision integer NOT NULL CHECK (revision > 0),
  mode text NOT NULL CHECK (mode IN ('default','table')),
  default_points jsonb NOT NULL,
  category_points jsonb NOT NULL,
  changed_by text NOT NULL CHECK (length(btrim(changed_by)) BETWEEN 1 AND 1000),
  reason text NOT NULL CHECK (length(btrim(reason)) BETWEEN 1 AND 4000),
  changed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(project_id,revision)
);
CREATE TRIGGER scoring_policy_immutable BEFORE UPDATE OR DELETE ON openpayables.project_scoring_policies
  FOR EACH ROW EXECUTE FUNCTION openpayables.prevent_historical_mutation();

CREATE FUNCTION openpayables.valid_scoring_row(row_points jsonb) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $$
DECLARE k text; v jsonb;
BEGIN
  IF jsonb_typeof(row_points) IS DISTINCT FROM 'object' THEN RETURN false; END IF;
  IF NOT (row_points ?& ARRAY['small','medium','large']) OR (SELECT count(*) FROM jsonb_object_keys(row_points))<>3 THEN RETURN false; END IF;
  FOR k,v IN SELECT key,value FROM jsonb_each(row_points) LOOP
    IF jsonb_typeof(v)<>'number' THEN RETURN false; END IF;
    IF (v::text)::numeric NOT BETWEEN 1 AND 100000 OR trunc((v::text)::numeric)<>(v::text)::numeric THEN RETURN false; END IF;
  END LOOP;
  RETURN true;
END $$;

-- This lock serializes policy activation, binding creation and positive award admission.
-- READ COMMITTED is required so a waiter sees the committed policy revision.
CREATE FUNCTION openpayables.lock_scoring_project(target_project text) RETURNS void
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
  IF current_setting('transaction_isolation') NOT IN ('read committed','read uncommitted') THEN
    RAISE EXCEPTION 'Scoring mutations require READ COMMITTED transactions';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('openpayables:scoring:'||target_project,0));
END $$;
CREATE FUNCTION openpayables.guard_scoring_policy() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE latest integer; k text; v jsonb;
BEGIN
  PERFORM openpayables.lock_scoring_project(NEW.project_id);
  SELECT COALESCE(max(revision),0) INTO latest FROM openpayables.project_scoring_policies WHERE project_id=NEW.project_id;
  IF NEW.revision::bigint<>latest::bigint+1 THEN RAISE EXCEPTION 'Scoring policy changed; refresh before retrying'; END IF;
  IF NOT openpayables.valid_scoring_row(NEW.default_points) OR jsonb_typeof(NEW.category_points) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'Invalid scoring table';
  END IF;
  IF (SELECT count(*) FROM jsonb_object_keys(NEW.category_points))>100 THEN RAISE EXCEPTION 'Invalid scoring table: maximum 100 category overrides'; END IF;
  IF NEW.mode='default' AND (NEW.default_points<>'{"small":1,"medium":3,"large":8}'::jsonb OR NEW.category_points<>'{}'::jsonb) THEN
    RAISE EXCEPTION 'Invalid default scoring policy';
  END IF;
  FOR k,v IN SELECT key,value FROM jsonb_each(NEW.category_points) LOOP
    IF NOT openpayables.valid_scoring_row(v) OR NOT EXISTS (SELECT 1 FROM openpayables.categories WHERE project_id=NEW.project_id AND code=k) THEN
      RAISE EXCEPTION 'Invalid scoring category or points';
    END IF;
  END LOOP;
  NEW.changed_at:=clock_timestamp();
  RETURN NEW;
END $$;
CREATE TRIGGER scoring_policy_guard BEFORE INSERT ON openpayables.project_scoring_policies
  FOR EACH ROW EXECUTE FUNCTION openpayables.guard_scoring_policy();

CREATE FUNCTION openpayables.scoring_terms(target_project text, target_category text, target_size text)
RETURNS TABLE(revision integer, points integer) LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE policy openpayables.project_scoring_policies%ROWTYPE;
BEGIN
  IF target_size IS NULL OR target_size NOT IN ('small','medium','large') THEN RAISE EXCEPTION 'Invalid award size'; END IF;
  PERFORM openpayables.lock_scoring_project(target_project);
  SELECT * INTO policy FROM openpayables.project_scoring_policies WHERE project_id=target_project ORDER BY project_scoring_policies.revision DESC LIMIT 1;
  IF NOT FOUND THEN
    RETURN QUERY SELECT 0, CASE target_size WHEN 'small' THEN 1 WHEN 'medium' THEN 3 ELSE 8 END;
  ELSE
    RETURN QUERY SELECT policy.revision, ((COALESCE(policy.category_points->target_category,policy.default_points)->>target_size)::numeric)::integer;
  END IF;
END $$;
REVOKE ALL ON FUNCTION openpayables.scoring_terms(text,text,text) FROM PUBLIC;

-- NULL denotes pre-019 history; it is not rewritten. Existing open votes retain 1/3/8.
ALTER TABLE openpayables.credit_events ADD COLUMN scoring_revision integer CHECK (scoring_revision>=0);
ALTER TABLE openpayables.collective_award_proposals ADD COLUMN scoring_revision integer CHECK (scoring_revision>=0),
  ADD COLUMN proposed_points integer CHECK (proposed_points BETWEEN 1 AND 100000),
  ADD CHECK ((scoring_revision IS NULL)=(proposed_points IS NULL));

CREATE FUNCTION openpayables.freeze_scoring_binding() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE category text; terms record;
BEGIN
  SELECT category_code INTO STRICT category FROM openpayables.contribution_submissions WHERE project_id=NEW.project_id AND id=NEW.submission_id;
  SELECT * INTO STRICT terms FROM openpayables.scoring_terms(NEW.project_id,category,NEW.award_size);
  IF NEW.scoring_revision IS NOT NULL AND NEW.scoring_revision<>terms.revision THEN RAISE EXCEPTION 'Scoring policy changed; refresh before retrying'; END IF;
  IF NEW.proposed_points IS NOT NULL AND NEW.proposed_points<>terms.points THEN RAISE EXCEPTION 'Invalid proposed scoring points'; END IF;
  NEW.scoring_revision:=terms.revision;
  NEW.proposed_points:=terms.points;
  RETURN NEW;
END $$;
-- Alphabetically after the existing collective binding authorization guard.
CREATE TRIGGER zz_scoring_binding_guard BEFORE INSERT ON openpayables.collective_award_proposals
  FOR EACH ROW EXECUTE FUNCTION openpayables.freeze_scoring_binding();

CREATE FUNCTION openpayables.guard_credit_scoring() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE binding openpayables.collective_award_proposals%ROWTYPE; terms record; actual_revision integer; actual_points integer; balance bigint; project_total numeric;
BEGIN
  IF NEW.event_type<>'award' THEN
    IF NEW.scoring_revision IS NOT NULL THEN RAISE EXCEPTION 'Invalid reversal scoring revision'; END IF;
    RETURN NEW;
  END IF;
  PERFORM openpayables.lock_scoring_project(NEW.project_id);
  -- An open collective proposal supplies immutable terms, including pre-migration votes.
  IF NEW.source='submission' AND NEW.role='contributor' THEN
    SELECT a.* INTO binding FROM openpayables.collective_award_proposals a
      JOIN openpayables.contribution_submissions s ON s.id=a.submission_id
      JOIN openpayables.proposals p ON p.id=a.proposal_id
      WHERE a.project_id=NEW.project_id AND NOT a.cancelled AND p.status='open'
        AND s.contributor_id=NEW.contributor_id AND s.category_code=NEW.category_code AND s.evidence_ref=NEW.source_id
        AND a.award_size=NEW.size;
  END IF;
  IF binding.proposal_id IS NOT NULL THEN
    actual_revision:=COALESCE(binding.scoring_revision,0);
    actual_points:=COALESCE(binding.proposed_points,CASE NEW.size WHEN 'small' THEN 1 WHEN 'medium' THEN 3 WHEN 'large' THEN 8 END);
  ELSE
    SELECT * INTO STRICT terms FROM openpayables.scoring_terms(NEW.project_id,NEW.category_code,NEW.size);
    actual_revision:=terms.revision; actual_points:=terms.points;
  END IF;
  IF NEW.scoring_revision IS NOT NULL AND NEW.scoring_revision<>actual_revision THEN RAISE EXCEPTION 'Scoring policy changed; refresh before retrying'; END IF;
  -- NULL requests authoritative calculation. Explicit points must match, including direct SQL writers.
  IF NEW.points_delta IS NOT NULL AND NEW.points_delta<>actual_points THEN RAISE EXCEPTION 'Credit award does not match scoring policy'; END IF;
  SELECT COALESCE(sum(points_delta),0) INTO balance FROM openpayables.credit_events WHERE project_id=NEW.project_id AND contributor_id=NEW.contributor_id;
  IF balance+actual_points>2147483647 THEN RAISE EXCEPTION 'Scoring award exceeds contributor voting weight limit'; END IF;
  SELECT COALESCE(sum(points_delta::numeric),0) INTO project_total FROM openpayables.credit_events WHERE project_id=NEW.project_id;
  IF project_total+actual_points>9007199254740991 THEN RAISE EXCEPTION 'Scoring award exceeds safe project total'; END IF;
  NEW.scoring_revision:=actual_revision; NEW.points_delta:=actual_points;
  RETURN NEW;
END $$;
CREATE TRIGGER zz_credit_scoring_guard BEFORE INSERT ON openpayables.credit_events
  FOR EACH ROW EXECUTE FUNCTION openpayables.guard_credit_scoring();

-- Preserve every original decision linkage check, but use the immutable scoring terms.
CREATE OR REPLACE FUNCTION openpayables.check_submission_award() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  IF NEW.outcome='approved' AND NOT EXISTS (
    SELECT 1 FROM openpayables.contribution_submissions s
    JOIN openpayables.credit_events e ON e.id=NEW.credit_event_id
    LEFT JOIN openpayables.collective_award_proposals a ON a.proposal_id=NEW.governance_proposal_id
    WHERE s.id=NEW.submission_id AND s.project_id=NEW.project_id
      AND e.project_id=s.project_id AND e.contributor_id=s.contributor_id
      AND e.category_code=s.category_code AND e.event_type='award'
      AND e.source='submission' AND e.source_id=s.evidence_ref AND e.role='contributor'
      AND e.size=NEW.award_size AND e.reason=NEW.reason AND e.approved_by=NEW.decided_by
      AND (e.scoring_revision IS NOT NULL OR e.points_delta=CASE NEW.award_size WHEN 'small' THEN 1 WHEN 'medium' THEN 3 WHEN 'large' THEN 8 END)
      AND (NEW.governance_proposal_id IS NULL OR (a.proposal_id IS NOT NULL AND
        COALESCE(e.scoring_revision,0)=COALESCE(a.scoring_revision,0) AND
        e.points_delta=COALESCE(a.proposed_points,CASE NEW.award_size WHEN 'small' THEN 1 WHEN 'medium' THEN 3 WHEN 'large' THEN 8 END)))
  ) THEN RAISE EXCEPTION 'Submission decision does not match its credit award'; END IF;
  RETURN NEW;
END $$;

-- Cancellation is the sole permissible binding update. Frozen scoring terms remain immutable.
CREATE OR REPLACE FUNCTION openpayables.guard_binding_history() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  IF TG_OP='DELETE' THEN RAISE EXCEPTION 'OpenPayables historical records are immutable'; END IF;
  IF OLD.cancelled OR NOT NEW.cancelled OR
    (NEW.proposal_id,NEW.project_id,NEW.submission_id,NEW.award_size,NEW.reason,NEW.deadline,NEW.scoring_revision,NEW.proposed_points) IS DISTINCT FROM
    (OLD.proposal_id,OLD.project_id,OLD.submission_id,OLD.award_size,OLD.reason,OLD.deadline,OLD.scoring_revision,OLD.proposed_points) OR
    NOT EXISTS (SELECT 1 FROM openpayables.collective_award_cancellations WHERE proposal_id=OLD.proposal_id)
  THEN RAISE EXCEPTION 'OpenPayables historical records are immutable'; END IF;
  RETURN NEW;
END $$;
