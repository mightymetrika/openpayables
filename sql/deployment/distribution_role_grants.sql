-- Optional trusted host upgrade after 021. No payment permissions.
\set ON_ERROR_STOP on
BEGIN;
GRANT SELECT ON openpayables.distribution_policy_revisions, openpayables.contribution_periods,
  openpayables.contribution_period_events TO openpayables_contribution_writer;
GRANT EXECUTE ON FUNCTION openpayables.change_distribution_policy(text,text,integer,text,integer,integer,text),
  openpayables.close_contribution_period(text,text,integer,integer,text,text,bigint) TO openpayables_contribution_writer;
COMMIT;
