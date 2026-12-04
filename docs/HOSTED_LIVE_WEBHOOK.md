# Dedicated hosted LIVE pilot observer — provisioned, execution locked

Not an execution release. The LIVE execution CLI remains hard-disabled. This observer is for one operator-owned frozen pilot only, never for routing other projects' funds. Do not redeploy the accepted hosted TEST reference or change the Supabase read-only integration.

**Mightymetrika status (December 4, 2026):** The dedicated LIVE database, all 15 migrations, restricted runtime logins, certificate-verified client TLS, and application database guard passed. The separate Vercel deployment from `c389493` is ready; GET 405 and unsigned POST 503 verified on all four unconfigured routes. No LIVE Stripe webhook destinations or application runtime secrets have been configured. BlindStats is registered and has one genuine manual contribution award; no financial pilot approvals, attempts, or observations exist. The public alpha.4 release is TEST-only for execution. See `PROJECT_HANDOFF.md` for accepted operational details. The steps below are for new installations or remaining authorized configuration, not instructions to reprovision the accepted environment.

## Provisioning (separate authorization and configuration)

1. Create an isolated operator-owned PostgreSQL 17 database named `openpayables_live` in a new Neon project. Use a separate offline administrator with verified TLS. Apply migrations 001–015 using the installed migrator or `npm run db:migrate` with a process-scoped admin URL, explicitly verify the database identity first, then remove the admin URL from the process. Do not copy synthetic TEST records. Use an actual login (not SET ROLE) named `openpayables_live_operator` for trusted CLI work. No admin role membership. The operator needs the minimum project/credit writes, necessary reads and pilot approval/attempt/observation INSERTs; do not grant ownership, historical mutation or DDL. Establish and verify the grants before use.
2. Create a separate SQL login named `openpayables_live_webhook` (not a Neon console-created elevated role); use a private password and no inherited roles. Grant CONNECT on the dedicated database and USAGE on the `openpayables` schema. Grant only the four SELECTs and two INSERTs shown below. Run the grants as the offline administrator on the verified LIVE database only. The role must be newly created, unprivileged, and not own any objects. No admin or operator credential belongs in the webhook service.

```sql
BEGIN;
DO $$ BEGIN
  IF current_database() <> 'openpayables_live' THEN
    RAISE EXCEPTION 'Wrong database';
  END IF;
END $$;
GRANT CONNECT ON DATABASE openpayables_live TO openpayables_live_webhook;
GRANT USAGE ON SCHEMA openpayables TO openpayables_live_webhook;
GRANT SELECT ON openpayables.live_pilot_approvals,
  openpayables.live_pilot_attempts,
  openpayables.live_pilot_transfer_observations,
  openpayables.live_pilot_payout_observations TO openpayables_live_webhook;
GRANT INSERT ON openpayables.live_pilot_transfer_observations,
  openpayables.live_pilot_payout_observations TO openpayables_live_webhook;
COMMIT;
```

3. Confirm actual TLS login and effective grants using `assertHostedLiveDatabase` in `src/server/hosted-live-webhook.ts` (compiled to `dist/server/hosted-live-webhook.js`). It requires the exact database/login, no elevated flags, role memberships, schema/database CREATE or unexpected table writes, and all observation grants. Independently inspect other schemas, PUBLIC privileges, column grants and function permissions to ensure no escalation path. Migration 015 only replaces the two existing insert guards: LIVE webhook observation inserts are allowed, attempt inserts remain operator-only, all immutability and TEST guards remain. Validate both guards and role privileges on an isolated environment before authorizing any financial operation.
4. Deploy in a separate Vercel project, with LIVE routes `/api/stripe-live-platform` and `/api/stripe-live-connected`. Neither is a payment execution route. Initially leave them unconfigured: GET returns 405 and unsigned POST returns 503. Never add LIVE secrets to the accepted TEST project. Do not set the TEST enable confirmation in the LIVE deployment. The hosted LIVE reference requires a restricted `rk_live_` key with account and balance reads, transfers read and connected-account payout and balance-transaction reads. Verify actual permissions in Stripe (prefix is not proof). Verify `/v1/account` and `/v1/balance` before operations; use independent secrets for LIVE platform and connected snapshot destinations. Select transfer.created/updated/reversed and payout.created/updated/paid/failed/canceled/reconciliation_completed respectively. Use the existing provider API version and Stripe snapshot events. Do not use thin events.
5. After written or operational top-up eligibility evidence, separately authorized funding, actual eligible recipient and explicit approval, configure the frozen approval UUID, payer and recipient. No transfer or payout IDs are required. The adapter authenticates raw bytes, filters to the configured pilot, requires an existing durable attempt, verifies payer and recipient against the ledger and retrieves provider evidence with the read-only clients. Unrelated signed events are acknowledged; a payout arriving before the transfer observation returns retryable 503. If a payout cannot yet be traced, use later reconciliation-completed events or the existing manual read-only command; no automatic retry of transfer execution. Signed events are routing hints, not financial truth.
6. Configure only the server-side variables in `.env.example` under Hosted LIVE. Use a direct PostgreSQL connection URL without query parameters (TLS certificate/hostname verification is set explicitly by the handler). Verify GET 405, unsigned POST 400 after configuration, invalid signature/wrong mode tests, role guards, and readiness of the endpoint. No hosted approval, migration, top-up, transfer, payout or onboarding calls. Keep the execution lock in place until a separate exact pilot authorization and reviewed activation.

## Actual LIVE financial acceptance (not yet performed)

Record the genuine approved contribution, operator ownership, eligibility, funding receipt and exact recipient under the established first-payout contract. Only after explicit authorization, execute one approved transfer, reconcile actual signed events and independently read the ledger. Capture provider HTTP delivery receipt where available; verify duplicates do not append conflicting or duplicate observations. Report Stripe-reported paid separately from independent bank receipt. No second transfer to generate test events. Keep public package execution locked and document all remaining limitations.
