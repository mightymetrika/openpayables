-- Additive contribution intake. Existing award, governance and payment tables are unchanged.
CREATE TABLE openpayables.contribution_submissions (
  id UUID PRIMARY KEY,
  project_id TEXT NOT NULL,
  contributor_id TEXT NOT NULL,
  category_code TEXT NOT NULL,
  description TEXT NOT NULL CHECK (length(btrim(description)) BETWEEN 1 AND 4000),
  evidence_ref TEXT NOT NULL CHECK (length(btrim(evidence_ref)) BETWEEN 1 AND 1000),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (project_id, contributor_id) REFERENCES openpayables.project_contributors(project_id, contributor_id),
  FOREIGN KEY (project_id, category_code) REFERENCES openpayables.categories(project_id, code),
  UNIQUE (project_id, contributor_id, evidence_ref),
  UNIQUE (project_id, id)
);
CREATE INDEX contribution_submissions_project_time ON openpayables.contribution_submissions(project_id, submitted_at DESC, id DESC);
CREATE TABLE openpayables.contribution_submission_decisions (
  submission_id UUID PRIMARY KEY,
  project_id TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('approved','declined')),
  award_size TEXT CHECK (award_size IN ('small','medium','large')),
  reason TEXT NOT NULL CHECK (length(btrim(reason)) BETWEEN 1 AND 4000),
  decided_by TEXT NOT NULL CHECK (length(btrim(decided_by)) > 0),
  credit_event_id UUID UNIQUE REFERENCES openpayables.credit_events(id),
  decided_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (project_id, submission_id) REFERENCES openpayables.contribution_submissions(project_id, id),
  CHECK ((outcome='approved' AND award_size IS NOT NULL AND credit_event_id IS NOT NULL)
      OR (outcome='declined' AND award_size IS NULL AND credit_event_id IS NULL))
);
-- Enforce the exact award linkage even for direct SQL writers.
CREATE FUNCTION openpayables.check_submission_award() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.outcome = 'approved' AND NOT EXISTS (
    SELECT 1 FROM openpayables.contribution_submissions s
    JOIN openpayables.credit_events e ON e.id=NEW.credit_event_id
    WHERE s.id=NEW.submission_id AND s.project_id=NEW.project_id
      AND e.project_id=s.project_id AND e.contributor_id=s.contributor_id
      AND e.category_code=s.category_code AND e.event_type='award'
      AND e.source='submission' AND e.source_id=s.evidence_ref AND e.role='contributor'
      AND e.size=NEW.award_size AND e.points_delta=CASE NEW.award_size WHEN 'small' THEN 1 WHEN 'medium' THEN 3 WHEN 'large' THEN 8 END
      AND e.reason=NEW.reason AND e.approved_by=NEW.decided_by
  ) THEN RAISE EXCEPTION 'Submission decision does not match its credit award'; END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER contribution_submission_award_guard BEFORE INSERT ON openpayables.contribution_submission_decisions
  FOR EACH ROW EXECUTE FUNCTION openpayables.check_submission_award();
CREATE TRIGGER contribution_submissions_immutable BEFORE UPDATE OR DELETE ON openpayables.contribution_submissions
  FOR EACH ROW EXECUTE FUNCTION openpayables.prevent_historical_mutation();
CREATE TRIGGER contribution_submission_decisions_immutable BEFORE UPDATE OR DELETE ON openpayables.contribution_submission_decisions
  FOR EACH ROW EXECUTE FUNCTION openpayables.prevent_historical_mutation();
