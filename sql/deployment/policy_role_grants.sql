-- Optional explicit alpha.6 host governance upgrade. After migrations 017/018 and collective_role_grants.sql.
-- The trusted host MUST resolve project lead authorization separately from operator authorization.
-- No new privileges for the legacy CLI operator or read-only application role.
\set ON_ERROR_STOP on
BEGIN;
GRANT SELECT ON openpayables.project_approval_policies, openpayables.project_approval_policy_history, openpayables.collective_award_cancellations TO openpayables_contribution_writer;
GRANT UPDATE (mode,revision,changed_by,reason) ON openpayables.project_approval_policies TO openpayables_contribution_writer;
GRANT INSERT (proposal_id,cancelled_by,reason) ON openpayables.collective_award_cancellations TO openpayables_contribution_writer;
COMMIT;
