-- Optional alpha.7 upgrade after 019 and policy_role_grants.sql; administrator only.
-- Existing CLI operator is not granted policy activation. No financial privileges.
\set ON_ERROR_STOP on
BEGIN;
GRANT SELECT, INSERT (project_id,revision,mode,default_points,category_points,changed_by,reason) ON openpayables.project_scoring_policies TO openpayables_contribution_writer;
GRANT SELECT (scoring_revision), INSERT (scoring_revision) ON openpayables.credit_events TO openpayables_contribution_writer;
COMMIT;
