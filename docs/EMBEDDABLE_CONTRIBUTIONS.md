# Embeddable contribution workflow (alpha.8 candidate)

This toolkit was introduced in alpha.5. Alpha.6 adds project approval policies and cancellation (see `EMBEDDABLE_GOVERNANCE.md`); direct approval and CLI/manual/GitHub positive awards are available only when the selected policy permits them. Existing read API and TEST/LIVE financial controls are unchanged. No contribution approval creates a payment, funding event, allocation or financial obligation.

## Package interfaces

- `openpayables/browser`: browser-safe DTOs and original 1/3/8 award rubric. No Node/PostgreSQL imports.
- `openpayables/react`: `ContributionSubmissionForm`, `ContributionReviewQueue`, `ContributorDashboard`. React 18.2+ or 19 is a host-provided optional peer; development tests use the pinned React 19 version. Components have semantic markup, labels, status/error announcements, optional root className, no bundled CSS, no API calls or routing. Supply authorized data and async callbacks that reject on failed writes; refresh data after success. For a larger queue, use the server methods' 50-item offset pagination and host-provided navigation.
- `openpayables/contributions`: trusted SERVER ONLY `OpenPayablesContributions(connectionString)`. Do not import this entry point in client bundles. Instantiate per server process and call `close()` at shutdown. All scopes must be created by the authenticated host server.
- `openpayables/read`: existing dashboard reader, unchanged. Use only the fields required by the browser dashboard; do not send unrelated financial details to the client.

## Host integration contract

The host authenticates each request, checks project access and maps the authenticated user to a project-specific contributor identity or an explicitly authorized operator. Membership does NOT confer operator authority. Never accept roles, operator IDs, contributor IDs or project IDs from an untrusted request as authorization. The contributor service enforces role shape and membership; operator project authorization is the host's responsibility. A host API must not expose arbitrary trusted service arguments directly.

```ts
import { OpenPayablesContributions, type ContributorScope, type OperatorScope } from 'openpayables/contributions';
import { OpenPayablesReadOnly } from 'openpayables/read';

// Construct once in a trusted server process, from separate private URLs.
const contributions = new OpenPayablesContributions(contributionWriterUrl);
const reader = new OpenPayablesReadOnly(readOnlyUrl);
// These scopes must be resolved by the host from authenticated authorization data.
const contributor: ContributorScope = { role: 'contributor', projectId, contributorId };
const operator: OperatorScope = { role: 'operator', projectId, operatorId };
const categories = await contributions.listCategories(contributor);
const submission = await contributions.submitContribution(contributor, {
  category: 'development', description: 'Implemented and tested feature', evidenceRef: 'stable-evidence-reference',
});
const pending = await contributions.listPendingSubmissions(operator);
await contributions.approveSubmission(operator, submission.id, 'medium', 'Reviewed evidence');
// OR decline a still-pending submission with rejectSubmission(operator, id, reason).
const { displayName, points, recentCredits } = await reader.contributorView(projectId, contributorId);
const submissions = await contributions.listOwnSubmissions(contributor);
const dashboard = { displayName, points, recentCredits, submissions };
```

Do not call approve and reject for the same submission in production. Same-terms retries by the same operator are idempotent; changed size, reason, outcome or operator is rejected once decided. A stable evidence reference is unique per project and contributor; exact same-terms submission retries return the original, even after a decision. Changed descriptions/categories for that reference are rejected. There is no edit/reopen mechanism in this slice. If an approved credit must be corrected, the existing CLI reversal process remains available; a historical approval remains an approval, with the reversal visible separately in the credit history and balance.

Approvals acquire a transaction-scoped lock, write through the existing ledger insertion logic, and persist an immutable decision with an exact database-validated award link. Declines produce no credit. Submission-source credit identities are `(project, submission, evidence_ref, contributor, contributor_id, award)` using the existing ledger uniqueness rule. A project may recognize different contributors for the same work. Distinct text references, other roles and other sources (e.g. GitHub) cannot be semantically deduplicated automatically. Operators must check the existing ledger and evidence; the review component accepts an optional `existingCreditsByContributor` mapping of recent evidence from the existing reader. This is not an exhaustive cross-source check; older history can be checked with the existing CLI/operator processes. Keep evidence references stable and avoid sensitive personal data in descriptions.

## Database privileges

Apply numbered migrations through 022 (016 introduces contribution submissions; 017/018 add collective approval and project policy controls) to a dedicated database using the existing administrator migrator. For real deployments use `sql/deployment/contribution_role.sql` as an administrator in the dedicated database, only after explicit provisioning approval. It creates a separate non-owner login with column-bounded SELECT and INSERT grants for contribution data and award insertion, no finance table grants and no UPDATE/DELETE/DDL rights over contribution records. Give it CONNECT only if necessary, use a private distinct password and verify effective privileges including inherited/PUBLIC privileges. Do not assign it existing operator or webhook roles. Retain the independent existing read-only role. This is a trusted application-server writer, not an end-user database identity; host authorization is required for every operation. Never run this against LIVE as part of local validation.

## Local reference and acceptance

Node 24+, installed locked dev dependencies and a local `openpayables_test` PostgreSQL database are required. Set `OPENPAYABLES_TEST_DATABASE_URL` privately in your shell to the ordinary local database owner (e.g. `openpayables`) for migrations, fixtures and application tests. Set `OPENPAYABLES_TEST_ADMIN_DATABASE_URL` separately to the local `postgres` administrator for the transaction-only role-grant test. Both must use the same loopback host/port and dedicated `openpayables_test` database, without URL query options or fragments, and differ from `OPENPAYABLES_DATABASE_URL`. The administrator connection is opened only inside the role-grant test and closed afterward; it is not used for other tests, migrations, or the example application. Missing administrator configuration fails that test explicitly rather than silently skipping it or elevating the ordinary role. `npm run check` runs all tests once, including database integration when configured, lint and TypeScript/Vercel compilation. Clear the administrator environment variable after validation (PowerShell: `Remove-Item Env:OPENPAYABLES_TEST_ADMIN_DATABASE_URL`). Do not persist either secret in Git or share it in logs.

```powershell
npm run build
npm run example:contributions -- --smoke --allow-registry
npm run example:contributions -- --allow-registry
```

The example packs the built package, installs it in a fresh independent temporary consumer, bundles browser code from installed exports, verifies that privileged server modules are absent, and migrates only the local TEST database. By default npm is offline; `--allow-registry` permits npm registry access if cache entries are absent (not GitHub). `--smoke` runs authenticated HTTP tests through the installed package and exits. Interactive mode prints a loopback URL and four ephemeral demo tokens (contributor Alice, voter Bob, operator and project lead). Open the URL, enter the contributor token, submit evidence, switch to the operator token, review/approve, then switch back and inspect the updated dashboard. For optional collective voting and advisory proposals, see [EMBEDDABLE_GOVERNANCE.md](EMBEDDABLE_GOVERNANCE.md). A new synthetic project is created on each run and remains in the local TEST database; no historical data is reset. The demo uses the TEST owner connection solely for fixture simplicity; the separate restricted writer grant is tested independently in a rolled-back transaction. The demo is NOT a deployable authentication system; it binds only to loopback, uses random in-memory tokens, fixed server-owned identity scopes, same-origin checks, no persistent secrets, and no financial routes. Do not expose it externally. Stop with Ctrl+C. No GitHub, Stripe or hosted resources are involved.
