-- Additive migration: preserve every 019 policy, credit and frozen vote.
-- The trusted lead server compiles CEL over the entire bounded integer domain.
-- PostgreSQL validates the lookup shape, resolves inputs and freezes points; it never executes CEL.
ALTER TABLE openpayables.project_scoring_policies DROP CONSTRAINT project_scoring_policies_mode_check,
  ADD CHECK (mode IN ('default','table','formula')),
  ADD COLUMN formula jsonb, ADD COLUMN formula_lookup jsonb;
ALTER TABLE openpayables.credit_events ADD COLUMN scoring_inputs jsonb;
ALTER TABLE openpayables.collective_award_proposals ADD COLUMN scoring_inputs jsonb;
CREATE FUNCTION openpayables.validate_formula_lookup(formula jsonb, lookup jsonb) RETURNS void
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $$
DECLARE d jsonb; name text; names text[]:=ARRAY[]::text[]; lo integer; hi integer; total integer:=3; keys text[]:=ARRAY['small:','medium:','large:']; newkeys text[]; k text; i integer; j integer:=0; v jsonb;
BEGIN
  IF jsonb_array_length(formula->'inputs')>4 THEN RAISE EXCEPTION 'Too many formula inputs'; END IF;
  FOR d IN SELECT value FROM jsonb_array_elements(formula->'inputs') LOOP
    name:=d->>'name';
    IF jsonb_typeof(d) IS DISTINCT FROM 'object' OR jsonb_typeof(d->'name') IS DISTINCT FROM 'string' OR name !~ '^[a-z][a-z0-9_]{0,31}$' OR name=ANY(names) OR name='size_points' OR jsonb_typeof(d->'min') IS DISTINCT FROM 'number' OR jsonb_typeof(d->'max') IS DISTINCT FROM 'number' THEN RAISE EXCEPTION 'Invalid formula input definition'; END IF;
    IF (d->>'min')::numeric NOT BETWEEN -1000000 AND 1000000 OR (d->>'max')::numeric NOT BETWEEN -1000000 AND 1000000 OR trunc((d->>'min')::numeric)<>(d->>'min')::numeric OR trunc((d->>'max')::numeric)<>(d->>'max')::numeric THEN RAISE EXCEPTION 'Invalid formula input range'; END IF;
    lo:=(d->>'min')::numeric::integer; hi:=(d->>'max')::numeric::integer;
    IF lo>hi OR total::bigint*(hi-lo+1)>4096 THEN RAISE EXCEPTION 'Invalid formula combination count'; END IF;
    total:=total*(hi-lo+1); names:=array_append(names,name);newkeys:=ARRAY[]::text[];
    FOREACH k IN ARRAY keys LOOP
      FOR i IN lo..hi LOOP newkeys:=array_append(newkeys,k||CASE WHEN j=0 THEN '' ELSE ',' END||i::text); END LOOP;
    END LOOP;
    keys:=newkeys;j:=j+1;
  END LOOP;
  IF (SELECT count(*) FROM jsonb_object_keys(lookup))<>total THEN RAISE EXCEPTION 'Incomplete compiled formula lookup'; END IF;
  FOREACH k IN ARRAY keys LOOP
    v:=lookup->k;
    IF jsonb_typeof(v) IS DISTINCT FROM 'number' THEN RAISE EXCEPTION 'Missing compiled formula score'; END IF;
    IF (v::text)::numeric NOT BETWEEN 1 AND 100000 OR trunc((v::text)::numeric)<>(v::text)::numeric THEN RAISE EXCEPTION 'Invalid compiled formula score'; END IF;
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION openpayables.validate_formula_lookup(jsonb,jsonb) FROM PUBLIC;
CREATE OR REPLACE FUNCTION openpayables.guard_scoring_policy() RETURNS trigger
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
  IF NEW.mode IN ('default','formula') AND (NEW.default_points<>'{"small":1,"medium":3,"large":8}'::jsonb OR NEW.category_points<>'{}'::jsonb) THEN
    RAISE EXCEPTION 'Invalid default scoring policy';
  END IF;
  FOR k,v IN SELECT key,value FROM jsonb_each(NEW.category_points) LOOP
    IF NOT openpayables.valid_scoring_row(v) OR NOT EXISTS (SELECT 1 FROM openpayables.categories WHERE project_id=NEW.project_id AND code=k) THEN
      RAISE EXCEPTION 'Invalid scoring category or points';
    END IF;
  END LOOP;
  IF NEW.mode='formula' THEN
    IF jsonb_typeof(NEW.formula) IS DISTINCT FROM 'object' OR NEW.formula->>'engine' IS DISTINCT FROM 'cel-js@8.0.0'
       OR jsonb_typeof(NEW.formula->'expression') IS DISTINCT FROM 'string' OR length(NEW.formula->>'expression') NOT BETWEEN 1 AND 512
       OR jsonb_typeof(NEW.formula->'inputs') IS DISTINCT FROM 'array' OR jsonb_typeof(NEW.formula_lookup) IS DISTINCT FROM 'object' THEN
      RAISE EXCEPTION 'Invalid formula policy';
    END IF;
    PERFORM openpayables.validate_formula_lookup(NEW.formula,NEW.formula_lookup);
  ELSIF NEW.formula IS NOT NULL OR NEW.formula_lookup IS NOT NULL THEN
    RAISE EXCEPTION 'Formula is only allowed in formula mode';
  END IF;
  NEW.changed_at:=clock_timestamp();
  RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION openpayables.scoring_terms(target_project text, target_category text, target_size text)
RETURNS TABLE(revision integer, points integer) LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE policy openpayables.project_scoring_policies%ROWTYPE;
BEGIN
  IF target_size IS NULL OR target_size NOT IN ('small','medium','large') THEN RAISE EXCEPTION 'Invalid award size'; END IF;
  PERFORM openpayables.lock_scoring_project(target_project);
  SELECT * INTO policy FROM openpayables.project_scoring_policies WHERE project_id=target_project ORDER BY project_scoring_policies.revision DESC LIMIT 1;
  IF NOT FOUND THEN
    RETURN QUERY SELECT 0, CASE target_size WHEN 'small' THEN 1 WHEN 'medium' THEN 3 ELSE 8 END;
  ELSIF policy.mode='formula' THEN
    RAISE EXCEPTION 'Formula inputs required';
  ELSE
    RETURN QUERY SELECT policy.revision, ((COALESCE(policy.category_points->target_category,policy.default_points)->>target_size)::numeric)::integer;
  END IF;
END $$;
CREATE FUNCTION openpayables.scoring_terms_with_inputs(target_project text,target_category text,target_size text,inputs jsonb)
RETURNS TABLE(revision integer,points integer) LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE policy openpayables.project_scoring_policies%ROWTYPE; d jsonb; v jsonb; key text; vals text[]:=ARRAY[]::text[];
BEGIN
  IF target_size IS NULL OR target_size NOT IN ('small','medium','large') THEN RAISE EXCEPTION 'Invalid award size'; END IF;
  PERFORM openpayables.lock_scoring_project(target_project);
  SELECT * INTO policy FROM openpayables.project_scoring_policies WHERE project_id=target_project ORDER BY project_scoring_policies.revision DESC LIMIT 1;
  IF NOT FOUND OR policy.mode<>'formula' THEN
    IF inputs IS NOT NULL THEN RAISE EXCEPTION 'Formula inputs are not allowed under the current scoring policy'; END IF;
    RETURN QUERY SELECT * FROM openpayables.scoring_terms(target_project,target_category,target_size); RETURN;
  END IF;
  IF jsonb_typeof(inputs) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Formula inputs required'; END IF;
  IF (SELECT count(*) FROM jsonb_object_keys(inputs))<>jsonb_array_length(policy.formula->'inputs') THEN RAISE EXCEPTION 'Supply exactly the defined formula inputs'; END IF;
  FOR d IN SELECT value FROM jsonb_array_elements(policy.formula->'inputs') LOOP
    v:=inputs->(d->>'name');
    IF jsonb_typeof(v) IS DISTINCT FROM 'number' THEN RAISE EXCEPTION 'Invalid formula input %',d->>'name'; END IF;
    IF trunc((v::text)::numeric)<>(v::text)::numeric OR (v::text)::numeric NOT BETWEEN (d->>'min')::integer AND (d->>'max')::integer THEN RAISE EXCEPTION 'Invalid formula input %',d->>'name'; END IF;
    vals:=array_append(vals,((v::text)::numeric::integer)::text);
  END LOOP;
  key:=target_size||':'||COALESCE(array_to_string(vals,','),'');
  v:=policy.formula_lookup->key;
  IF jsonb_typeof(v) IS DISTINCT FROM 'number' THEN RAISE EXCEPTION 'Missing compiled formula score'; END IF;
  RETURN QUERY SELECT policy.revision,(v::text)::numeric::integer;
END $$;
REVOKE ALL ON FUNCTION openpayables.scoring_terms_with_inputs(text,text,text,jsonb) FROM PUBLIC;
CREATE OR REPLACE FUNCTION openpayables.freeze_scoring_binding() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE category text; terms record;
BEGIN
  SELECT category_code INTO STRICT category FROM openpayables.contribution_submissions WHERE project_id=NEW.project_id AND id=NEW.submission_id;
  SELECT * INTO STRICT terms FROM openpayables.scoring_terms_with_inputs(NEW.project_id,category,NEW.award_size,NEW.scoring_inputs);
  IF NEW.scoring_inputs IS NOT NULL AND NEW.scoring_revision IS NULL THEN RAISE EXCEPTION 'Explicit scoring revision required for formula'; END IF;
  IF NEW.scoring_revision IS NOT NULL AND NEW.scoring_revision<>terms.revision THEN RAISE EXCEPTION 'Scoring policy changed; refresh before retrying'; END IF;
  IF NEW.proposed_points IS NOT NULL AND NEW.proposed_points<>terms.points THEN RAISE EXCEPTION 'Invalid proposed scoring points'; END IF;
  NEW.scoring_revision:=terms.revision;
  NEW.proposed_points:=terms.points;
  RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION openpayables.guard_credit_scoring() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE binding openpayables.collective_award_proposals%ROWTYPE; terms record; actual_revision integer; actual_points integer; balance bigint; project_total numeric;
BEGIN
  IF NEW.event_type<>'award' THEN
    IF NEW.scoring_revision IS NOT NULL OR NEW.scoring_inputs IS NOT NULL THEN RAISE EXCEPTION 'Invalid reversal scoring revision'; END IF;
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
    IF NEW.scoring_inputs IS NOT NULL AND NEW.scoring_inputs IS DISTINCT FROM binding.scoring_inputs THEN RAISE EXCEPTION 'Formula inputs do not match frozen vote'; END IF;
    NEW.scoring_inputs:=binding.scoring_inputs;
  ELSE
    IF NEW.scoring_inputs IS NOT NULL AND NEW.scoring_revision IS NULL THEN RAISE EXCEPTION 'Explicit scoring revision required for formula'; END IF;
    SELECT * INTO STRICT terms FROM openpayables.scoring_terms_with_inputs(NEW.project_id,NEW.category_code,NEW.size,NEW.scoring_inputs);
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
        COALESCE(e.scoring_revision,0)=COALESCE(a.scoring_revision,0) AND e.scoring_inputs IS NOT DISTINCT FROM a.scoring_inputs AND
        e.points_delta=COALESCE(a.proposed_points,CASE NEW.award_size WHEN 'small' THEN 1 WHEN 'medium' THEN 3 WHEN 'large' THEN 8 END)))
  ) THEN RAISE EXCEPTION 'Submission decision does not match its credit award'; END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION openpayables.guard_binding_history() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  IF TG_OP='DELETE' THEN RAISE EXCEPTION 'OpenPayables historical records are immutable'; END IF;
  IF OLD.cancelled OR NOT NEW.cancelled OR
    (NEW.proposal_id,NEW.project_id,NEW.submission_id,NEW.award_size,NEW.reason,NEW.deadline,NEW.scoring_revision,NEW.proposed_points,NEW.scoring_inputs) IS DISTINCT FROM
    (OLD.proposal_id,OLD.project_id,OLD.submission_id,OLD.award_size,OLD.reason,OLD.deadline,OLD.scoring_revision,OLD.proposed_points,OLD.scoring_inputs) OR
    NOT EXISTS (SELECT 1 FROM openpayables.collective_award_cancellations WHERE proposal_id=OLD.proposal_id)
  THEN RAISE EXCEPTION 'OpenPayables historical records are immutable'; END IF;
  RETURN NEW;
END $$;
