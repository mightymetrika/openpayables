-- Additive project approval policies. Existing projects keep alpha.5 flexible behavior.
CREATE TABLE openpayables.project_approval_policies (
  project_id TEXT PRIMARY KEY REFERENCES openpayables.projects(id),
  mode TEXT NOT NULL DEFAULT 'flexible' CHECK (mode IN ('operator_only','flexible','collective_required')),
  revision INTEGER NOT NULL DEFAULT 0 CHECK (revision>=0),
  changed_by TEXT, reason TEXT, changed_at TIMESTAMPTZ
);
CREATE TABLE openpayables.project_approval_policy_history (
  project_id TEXT NOT NULL REFERENCES openpayables.project_approval_policies(project_id),
  revision INTEGER NOT NULL CHECK (revision>0), previous_mode TEXT NOT NULL, mode TEXT NOT NULL,
  changed_by TEXT NOT NULL, reason TEXT NOT NULL, changed_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY(project_id,revision)
);
INSERT INTO openpayables.project_approval_policies(project_id) SELECT id FROM openpayables.projects;
CREATE FUNCTION openpayables.initialize_approval_policy() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  INSERT INTO openpayables.project_approval_policies(project_id) VALUES(NEW.id);
  RETURN NEW;
END $$;
CREATE TRIGGER initialize_approval_policy AFTER INSERT ON openpayables.projects FOR EACH ROW EXECUTE FUNCTION openpayables.initialize_approval_policy();
CREATE FUNCTION openpayables.audit_approval_policy() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  IF NEW.project_id IS DISTINCT FROM OLD.project_id OR NEW.revision<>OLD.revision+1 OR NEW.mode=OLD.mode
    OR NEW.changed_by IS NULL OR length(btrim(NEW.changed_by)) NOT BETWEEN 1 AND 1000
    OR NEW.reason IS NULL OR length(btrim(NEW.reason)) NOT BETWEEN 1 AND 4000
  THEN RAISE EXCEPTION 'Invalid approval policy transition'; END IF;
  NEW.changed_at := clock_timestamp();
  INSERT INTO openpayables.project_approval_policy_history(project_id,revision,previous_mode,mode,changed_by,reason,changed_at)
    VALUES(OLD.project_id,NEW.revision,OLD.mode,NEW.mode,NEW.changed_by,NEW.reason,NEW.changed_at);
  RETURN NEW;
END $$;
CREATE TRIGGER audit_approval_policy BEFORE UPDATE ON openpayables.project_approval_policies FOR EACH ROW EXECUTE FUNCTION openpayables.audit_approval_policy();
CREATE TRIGGER approval_policy_no_delete BEFORE DELETE ON openpayables.project_approval_policies FOR EACH ROW EXECUTE FUNCTION openpayables.prevent_historical_mutation();
CREATE TRIGGER approval_policy_history_immutable BEFORE UPDATE OR DELETE ON openpayables.project_approval_policy_history FOR EACH ROW EXECUTE FUNCTION openpayables.prevent_historical_mutation();
-- A shared row lock serializes award admission and vote opening with policy transitions.
-- The current row always exists, including revision zero. Definer avoids broad writer grants.
CREATE FUNCTION openpayables.lock_approval_policy(target_project text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE result text;
BEGIN
  SELECT mode INTO STRICT result FROM openpayables.project_approval_policies WHERE project_id=target_project FOR SHARE;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION openpayables.lock_approval_policy(text) FROM PUBLIC;

-- Cancelled proposals retain their binding, terms, ballots and historical outcome.
ALTER TABLE openpayables.collective_award_proposals ADD COLUMN cancelled BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE openpayables.collective_award_proposals DROP CONSTRAINT collective_award_proposals_submission_id_key;
CREATE UNIQUE INDEX collective_award_active_submission ON openpayables.collective_award_proposals(submission_id) WHERE NOT cancelled;
CREATE TABLE openpayables.collective_award_cancellations (
  proposal_id UUID PRIMARY KEY REFERENCES openpayables.collective_award_proposals(proposal_id),
  cancelled_by TEXT NOT NULL CHECK (length(btrim(cancelled_by)) BETWEEN 1 AND 1000),
  reason TEXT NOT NULL CHECK (length(btrim(reason)) BETWEEN 1 AND 4000),
  cancelled_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
CREATE TRIGGER collective_cancellation_immutable BEFORE UPDATE OR DELETE ON openpayables.collective_award_cancellations FOR EACH ROW EXECUTE FUNCTION openpayables.prevent_historical_mutation();
DROP TRIGGER collective_award_proposals_immutable ON openpayables.collective_award_proposals;
CREATE FUNCTION openpayables.guard_binding_history() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  IF TG_OP='DELETE' THEN RAISE EXCEPTION 'OpenPayables historical records are immutable'; END IF;
  IF OLD.cancelled OR NOT NEW.cancelled OR
    (NEW.proposal_id,NEW.project_id,NEW.submission_id,NEW.award_size,NEW.reason,NEW.deadline) IS DISTINCT FROM
    (OLD.proposal_id,OLD.project_id,OLD.submission_id,OLD.award_size,OLD.reason,OLD.deadline) OR
    NOT EXISTS (SELECT 1 FROM openpayables.collective_award_cancellations WHERE proposal_id=OLD.proposal_id)
  THEN RAISE EXCEPTION 'OpenPayables historical records are immutable'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER collective_award_proposals_immutable BEFORE UPDATE OR DELETE ON openpayables.collective_award_proposals FOR EACH ROW EXECUTE FUNCTION openpayables.guard_binding_history();
CREATE FUNCTION openpayables.guard_collective_cancellation() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE binding openpayables.collective_award_proposals%ROWTYPE; proposal_status text;
BEGIN
  IF current_setting('transaction_isolation') NOT IN ('read committed','read uncommitted') THEN
    RAISE EXCEPTION 'Submission decisions, bindings and cancellation require READ COMMITTED transactions';
  END IF;
  SELECT * INTO STRICT binding FROM openpayables.collective_award_proposals WHERE proposal_id=NEW.proposal_id;
  PERFORM pg_advisory_xact_lock(hashtextextended('openpayables:submission:'||binding.submission_id::text,0));
  SELECT status INTO proposal_status FROM openpayables.proposals WHERE id=NEW.proposal_id FOR UPDATE;
  IF proposal_status<>'open' OR EXISTS (SELECT 1 FROM openpayables.contribution_submission_decisions WHERE submission_id=binding.submission_id)
    OR EXISTS (SELECT 1 FROM openpayables.collective_award_cancellations WHERE proposal_id=NEW.proposal_id)
  THEN RAISE EXCEPTION 'Collective proposal cannot be cancelled'; END IF;
  NEW.cancelled_at := clock_timestamp();
  RETURN NEW;
END $$;
CREATE TRIGGER collective_cancellation_guard BEFORE INSERT ON openpayables.collective_award_cancellations FOR EACH ROW EXECUTE FUNCTION openpayables.guard_collective_cancellation();
CREATE FUNCTION openpayables.apply_collective_cancellation() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  UPDATE openpayables.collective_award_proposals SET cancelled=true WHERE proposal_id=NEW.proposal_id;
  UPDATE openpayables.proposals SET status='closed',closed_by=NEW.cancelled_by,closed_at=NEW.cancelled_at WHERE id=NEW.proposal_id;
  RETURN NULL;
END $$;
CREATE TRIGGER apply_collective_cancellation AFTER INSERT ON openpayables.collective_award_cancellations FOR EACH ROW EXECUTE FUNCTION openpayables.apply_collective_cancellation();

-- Mark awards admitted under collective-required mode, even if policy is changed later
-- in the same transaction. The exact linked decision must exist before commit.
ALTER TABLE openpayables.credit_events ADD COLUMN collective_policy_required BOOLEAN NOT NULL DEFAULT false;
CREATE FUNCTION openpayables.guard_credit_approval_policy() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  NEW.collective_policy_required := false;
  IF NEW.event_type='award' THEN
    NEW.collective_policy_required := openpayables.lock_approval_policy(NEW.project_id)='collective_required';
    IF NEW.collective_policy_required AND NEW.source<>'submission' THEN
      RAISE EXCEPTION 'Approval policy requires collective submission approval';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER credit_approval_policy_guard BEFORE INSERT ON openpayables.credit_events FOR EACH ROW EXECUTE FUNCTION openpayables.guard_credit_approval_policy();
CREATE FUNCTION openpayables.check_collective_policy_credit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM openpayables.contribution_submission_decisions d
    JOIN openpayables.collective_award_proposals a ON a.proposal_id=d.governance_proposal_id
    JOIN openpayables.proposals p ON p.id=a.proposal_id
    WHERE d.credit_event_id=NEW.id AND d.project_id=NEW.project_id AND d.outcome='approved' AND NOT a.cancelled AND p.status='closed')
  THEN RAISE EXCEPTION 'Approval policy requires a finalized collective award'; END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER credit_collective_policy_required AFTER INSERT ON openpayables.credit_events
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (NEW.collective_policy_required) EXECUTE FUNCTION openpayables.check_collective_policy_credit();

CREATE OR REPLACE FUNCTION openpayables.guard_collective_binding() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE p openpayables.proposals%ROWTYPE; recipient text;
BEGIN
  IF current_setting('transaction_isolation') NOT IN ('read committed','read uncommitted') THEN
    RAISE EXCEPTION 'Submission decisions, bindings and cancellation require READ COMMITTED transactions';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('openpayables:submission:'||NEW.submission_id::text,0));
  IF NEW.cancelled OR openpayables.lock_approval_policy(NEW.project_id)='operator_only' THEN RAISE EXCEPTION 'Approval policy does not allow new collective award votes'; END IF;
  SELECT * INTO p FROM openpayables.proposals WHERE id=NEW.proposal_id FOR UPDATE;
  SELECT contributor_id INTO recipient FROM openpayables.contribution_submissions WHERE id=NEW.submission_id AND project_id=NEW.project_id;
  IF recipient IS NULL OR p.id IS NULL OR p.project_id<>NEW.project_id OR p.status<>'open'
     OR NEW.deadline<>p.opened_at+interval '168 hours'
     OR EXISTS (SELECT 1 FROM openpayables.contribution_submission_decisions WHERE submission_id=NEW.submission_id)
     OR EXISTS (SELECT 1 FROM openpayables.ballots WHERE proposal_id=NEW.proposal_id)
     OR NOT EXISTS (SELECT 1 FROM openpayables.proposal_weights WHERE proposal_id=NEW.proposal_id)
     OR EXISTS (SELECT 1 FROM openpayables.proposal_weights w WHERE w.proposal_id=NEW.proposal_id AND (w.contributor_id=recipient OR NOT EXISTS (SELECT 1 FROM openpayables.project_contributors pc WHERE pc.project_id=NEW.project_id AND pc.contributor_id=w.contributor_id)))
  THEN RAISE EXCEPTION 'Invalid collective award binding'; END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION openpayables.guard_collective_decision() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE binding openpayables.collective_award_proposals%ROWTYPE; proposal_status text; eligible bigint; cast_weight bigint; yes_weight bigint; passed boolean;
BEGIN
  IF current_setting('transaction_isolation') NOT IN ('read committed','read uncommitted') THEN
    RAISE EXCEPTION 'Submission decisions, bindings and cancellation require READ COMMITTED transactions';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('openpayables:submission:'||NEW.submission_id::text,0));
  SELECT * INTO binding FROM openpayables.collective_award_proposals WHERE submission_id=NEW.submission_id AND NOT cancelled;
  IF NOT FOUND THEN
    IF NEW.governance_proposal_id IS NOT NULL THEN RAISE EXCEPTION 'Unknown collective award binding'; END IF;
    IF NEW.outcome='approved' AND openpayables.lock_approval_policy(NEW.project_id)='collective_required' THEN RAISE EXCEPTION 'Approval policy requires collective submission approval'; END IF;
    RETURN NEW;
  END IF;
  IF NEW.governance_proposal_id IS DISTINCT FROM binding.proposal_id THEN RAISE EXCEPTION 'Submission requires collective finalization'; END IF;
  SELECT status INTO proposal_status FROM openpayables.proposals WHERE id=binding.proposal_id FOR UPDATE;
  SELECT COALESCE(sum(w.weight),0),COALESCE(sum(w.weight) FILTER (WHERE b.choice IS NOT NULL),0),COALESCE(sum(w.weight) FILTER (WHERE b.choice='yes'),0)
    INTO eligible,cast_weight,yes_weight FROM openpayables.proposal_weights w LEFT JOIN openpayables.ballots b USING(proposal_id,contributor_id) WHERE w.proposal_id=binding.proposal_id;
  IF proposal_status<>'open' OR eligible=0 OR (clock_timestamp()<binding.deadline AND cast_weight<>eligible) THEN RAISE EXCEPTION 'Collective proposal is not ready for finalization'; END IF;
  passed := yes_weight > eligible-yes_weight;
  IF NEW.outcome IS DISTINCT FROM (CASE WHEN passed THEN 'approved' ELSE 'declined' END)
     OR NEW.award_size IS DISTINCT FROM (CASE WHEN passed THEN binding.award_size ELSE NULL END)
     OR NEW.reason IS DISTINCT FROM binding.reason THEN RAISE EXCEPTION 'Decision does not match collective outcome'; END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION openpayables.guard_collective_close() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM openpayables.collective_award_proposals WHERE proposal_id=OLD.id) THEN
    IF OLD.status<>'open' OR NEW.status<>'closed' OR NEW.closed_at IS NULL OR
      (NEW.id,NEW.project_id,NEW.title,NEW.description,NEW.opened_by,NEW.opened_at) IS DISTINCT FROM (OLD.id,OLD.project_id,OLD.title,OLD.description,OLD.opened_by,OLD.opened_at) OR
      NOT (EXISTS (SELECT 1 FROM openpayables.contribution_submission_decisions WHERE governance_proposal_id=OLD.id AND decided_by=NEW.closed_by)
        OR EXISTS (SELECT 1 FROM openpayables.collective_award_cancellations WHERE proposal_id=OLD.id AND cancelled_by=NEW.closed_by AND cancelled_at=NEW.closed_at))
    THEN RAISE EXCEPTION 'Collective proposal requires atomic finalization'; END IF;
  END IF;
  RETURN NEW;
END $$;
