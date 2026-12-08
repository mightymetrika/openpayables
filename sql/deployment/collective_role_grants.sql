-- Optional opt-in AFTER migration 017 and contribution_role.sql. Run as administrator.
-- Extends the trusted host contribution writer; never run on LIVE during development.
\set ON_ERROR_STOP on
BEGIN;
GRANT SELECT, INSERT ON openpayables.proposals, openpayables.proposal_weights, openpayables.ballots, openpayables.collective_award_proposals TO openpayables_contribution_writer;
GRANT UPDATE (status,closed_by,closed_at) ON openpayables.proposals TO openpayables_contribution_writer;
COMMIT;
