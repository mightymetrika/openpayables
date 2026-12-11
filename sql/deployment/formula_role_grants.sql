-- Optional alpha.7 upgrade after migration 020 and prior scoring grants. Administrator only.
\set ON_ERROR_STOP on
BEGIN;
GRANT INSERT (formula,formula_lookup) ON openpayables.project_scoring_policies TO openpayables_contribution_writer;
GRANT SELECT (scoring_inputs), INSERT (scoring_inputs) ON openpayables.credit_events TO openpayables_contribution_writer;
COMMIT;
