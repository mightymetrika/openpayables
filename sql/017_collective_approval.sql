-- Add a binding to the existing proposal and decision records; legacy proposals remain advisory.
CREATE TABLE openpayables.collective_award_proposals (
  proposal_id UUID PRIMARY KEY REFERENCES openpayables.proposals(id),
  project_id TEXT NOT NULL,
  submission_id UUID NOT NULL UNIQUE,
  award_size TEXT NOT NULL CHECK (award_size IN ('small','medium','large')),
  reason TEXT NOT NULL CHECK (length(btrim(reason)) BETWEEN 1 AND 4000),
  deadline TIMESTAMPTZ NOT NULL,
  FOREIGN KEY (project_id,submission_id) REFERENCES openpayables.contribution_submissions(project_id,id)
);
ALTER TABLE openpayables.contribution_submission_decisions ADD COLUMN governance_proposal_id UUID UNIQUE REFERENCES openpayables.collective_award_proposals(proposal_id);
CREATE TRIGGER collective_award_proposals_immutable BEFORE UPDATE OR DELETE ON openpayables.collective_award_proposals
  FOR EACH ROW EXECUTE FUNCTION openpayables.prevent_historical_mutation();
-- Guards are SECURITY DEFINER so existing narrowly granted writers need no new privileges.
-- All relation names are schema-qualified; there is no dynamic SQL.
CREATE FUNCTION openpayables.guard_collective_binding() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE p openpayables.proposals%ROWTYPE; recipient text;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('openpayables:submission:'||NEW.submission_id::text,0));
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
CREATE TRIGGER collective_binding_guard BEFORE INSERT ON openpayables.collective_award_proposals FOR EACH ROW EXECUTE FUNCTION openpayables.guard_collective_binding();
CREATE FUNCTION openpayables.guard_collective_vote() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE deadline_at timestamptz; proposal_status text;
BEGIN
  -- Serialize even direct inserts with binding and finalization.
  SELECT status INTO proposal_status FROM openpayables.proposals WHERE id=NEW.proposal_id FOR UPDATE;
  SELECT deadline INTO deadline_at FROM openpayables.collective_award_proposals WHERE proposal_id=NEW.proposal_id;
  IF FOUND THEN
    IF TG_TABLE_NAME='proposal_weights' THEN RAISE EXCEPTION 'Collective voting weights are frozen'; END IF;
    IF NEW.cast_by<>NEW.contributor_id THEN RAISE EXCEPTION 'Collective ballots must identify the voter'; END IF;
    IF proposal_status<>'open' OR clock_timestamp()>=deadline_at THEN RAISE EXCEPTION 'Collective voting is closed'; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER collective_weights_guard BEFORE INSERT ON openpayables.proposal_weights FOR EACH ROW EXECUTE FUNCTION openpayables.guard_collective_vote();
CREATE TRIGGER collective_ballot_guard BEFORE INSERT ON openpayables.ballots FOR EACH ROW EXECUTE FUNCTION openpayables.guard_collective_vote();
CREATE FUNCTION openpayables.guard_collective_decision() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE binding openpayables.collective_award_proposals%ROWTYPE; proposal_status text; eligible bigint; cast_weight bigint; yes_weight bigint; passed boolean;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('openpayables:submission:'||NEW.submission_id::text,0));
  SELECT * INTO binding FROM openpayables.collective_award_proposals WHERE submission_id=NEW.submission_id;
  IF NOT FOUND THEN
    IF NEW.governance_proposal_id IS NOT NULL THEN RAISE EXCEPTION 'Unknown collective award binding'; END IF;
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
CREATE TRIGGER collective_decision_guard BEFORE INSERT ON openpayables.contribution_submission_decisions FOR EACH ROW EXECUTE FUNCTION openpayables.guard_collective_decision();
CREATE FUNCTION openpayables.guard_collective_close() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM openpayables.collective_award_proposals WHERE proposal_id=OLD.id) THEN
    IF OLD.status<>'open' OR NEW.status<>'closed' OR NEW.closed_at IS NULL OR
      (NEW.id,NEW.project_id,NEW.title,NEW.description,NEW.opened_by,NEW.opened_at) IS DISTINCT FROM (OLD.id,OLD.project_id,OLD.title,OLD.description,OLD.opened_by,OLD.opened_at) OR
      NOT EXISTS (SELECT 1 FROM openpayables.contribution_submission_decisions WHERE governance_proposal_id=OLD.id AND decided_by=NEW.closed_by)
    THEN RAISE EXCEPTION 'Collective proposal requires atomic finalization'; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER collective_close_guard BEFORE UPDATE ON openpayables.proposals FOR EACH ROW EXECUTE FUNCTION openpayables.guard_collective_close();
CREATE FUNCTION openpayables.check_collective_closed() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  IF NEW.governance_proposal_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM openpayables.proposals WHERE id=NEW.governance_proposal_id AND status='closed') THEN RAISE EXCEPTION 'Collective decision must close its proposal in the same transaction'; END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER collective_decision_closed AFTER INSERT ON openpayables.contribution_submission_decisions DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION openpayables.check_collective_closed();
