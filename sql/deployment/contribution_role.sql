-- Optional separate host-server login. Run as database administrator AFTER migration 016.
-- Never provision on LIVE as part of alpha.5 development. No default privileges changed.
\set ON_ERROR_STOP on
BEGIN;
CREATE ROLE openpayables_contribution_writer LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION CONNECTION LIMIT 5;
GRANT USAGE ON SCHEMA openpayables TO openpayables_contribution_writer;
GRANT SELECT (project_id, contributor_id) ON openpayables.project_contributors TO openpayables_contribution_writer;
GRANT SELECT (id, display_name) ON openpayables.contributors TO openpayables_contribution_writer;
GRANT SELECT (project_id, code, description) ON openpayables.categories TO openpayables_contribution_writer;
GRANT SELECT, INSERT ON openpayables.contribution_submissions, openpayables.contribution_submission_decisions TO openpayables_contribution_writer;
GRANT SELECT (id, project_id, contributor_id, category_code, event_type, size, points_delta, source, source_id, role, reason, approved_by, approved_at),
  INSERT (id, project_id, contributor_id, category_code, event_type, size, points_delta, source, source_id, role, reason, approved_by)
  ON openpayables.credit_events TO openpayables_contribution_writer;
ALTER ROLE openpayables_contribution_writer SET statement_timeout = '15s';
COMMIT;
-- Grant CONNECT to the dedicated database if PUBLIC CONNECT has been revoked.
SET password_encryption = 'scram-sha-256';
\password openpayables_contribution_writer
