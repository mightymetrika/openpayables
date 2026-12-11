# OpenPayables — self-hosted technical preview (TEST only)

**Current public release:** [v0.2.0-alpha.7](https://github.com/mightymetrika/openpayables/releases/tag/v0.2.0-alpha.7). This is a locally installable technical preview, not a published npm package, hosted SaaS, bank-settled payment product or LIVE-enabled release. Do not configure LIVE write credentials or enable execution. Alpha.7 adds migrations 019–020 and configurable scoring tables and bounded CEL formulas, independent of approval policy.

**Acceptance (Windows PowerShell 5.1, December 10, 2026):** 264 tests across 35 files, ESLint, TypeScript/Vercel builds, 20 local TEST migrations, independent installed-package contribution, collective governance, table and formula scoring and policy transition HTTP workflows, and consolidated browser acceptance. Legacy installed CLI/read-only smoke passed with synthetic 8:3 votes and 2,000-cent basis yielding 1,455/545 cents. No LIVE operations or hosted provisioning were performed. Release assets must be verified against their published checksum.

## What ships

A Node.js 24+ tarball (`openpayables-0.2.0-alpha.7.tgz`) built with `npm pack`. It contains compiled JavaScript + declarations, 20 versioned PostgreSQL migrations, the README, installation, contribution, governance and hosted LIVE observer guides, and MIT license. Installed entry points are:

- `openpayables` — the existing trusted, single-operator CLI, including credits, votes, GitHub evidence review, `distribution create-revenue`, and TEST Stripe operations.
- `openpayables-migrate` — applies versioned migrations to a **dedicated** OpenPayables PostgreSQL database using `OPENPAYABLES_DATABASE_URL`.

- `openpayables-live-readiness` — restricted read-only LIVE inspection; not a payment executor. The public preview is TEST-only for financial execution.
- `openpayables/server` — server-side reconciliation exports; deploying a LIVE observer requires separately approved operator infrastructure.

Additional exports: `openpayables/read` (existing read-only server integration), `openpayables/contributions` and `openpayables/governance` (trusted server only), `openpayables/browser` (browser-safe types) and `openpayables/react` (host-provided React peer). See [embeddable contributions](EMBEDDABLE_CONTRIBUTIONS.md) and [embeddable governance](EMBEDDABLE_GOVERNANCE.md).

The `package.json` stays `private: true` to prevent accidental npm registry publication. `npm pack` produces a portable tarball without publishing it; don't change this flag for the initial preview. The release tarball must not contain source-control metadata, `.env` files, credentials, or key files. The smoke script checks expected package entries and forbids unexpected source/secrets.

## Requirements and installation (Windows PowerShell 5.1)

1. Node.js **24+** and npm; PostgreSQL **16+** in an operator-owned environment. Create a separate database (and ideally a restricted database user) exclusively for OpenPayables. Do **not** use BlindStats, RandomPlayables or any other app's database.
2. A trusted terminal under the operator's control. `OPENPAYABLES_OPERATOR_ID` is a recorded operator label, **not** a password or authenticated login. Do not expose these binaries or database credentials as an unauthenticated remote service.
3. Download the published `.tgz` and `SHA256SUMS.txt` from the GitHub release and verify the archive's SHA-256. Alternatively, maintainers can create a distribution archive from a verified clean source checkout with `npm install`, `npm run check` (using the dedicated TEST database) and `npm pack`. `npm pack` automatically runs `npm run build`; it does not publish to npm.

4. Copy that tarball to the independent operator's chosen folder or computer. In a new empty folder (not the source checkout):

   ```powershell
   npm init -y
   npm install --no-audit --no-fund "C:\path\to\openpayables-0.2.0-alpha.7.tgz"
   $env:OPENPAYABLES_DATABASE_URL = 'postgresql://USER:PASSWORD@127.0.0.1:5432/DEDICATED_OPENPAYABLES_DATABASE'
   $env:OPENPAYABLES_OPERATOR_ID = 'trusted-operator'
   .\node_modules\.bin\openpayables-migrate.cmd
   .\node_modules\.bin\openpayables.cmd --help
   ```

   Use your **own real** database credentials, not values from sample test files. Supply secrets only in the trusted environment or an appropriately managed secret store, never in Git or chats. Set TEST Stripe/GitHub App variables only when required by the chosen workflow, using the source repository's documentation (this guide, the two embeddable integration guides and the hosted LIVE observer guide are packaged). The GitHub App private key remains outside the installation and is never packaged.

## Upgrade from alpha.5

Coordinate the upgrade of all writers to alpha.7 before enabling custom scoring. Apply pending migrations through 020 to the explicitly authorized dedicated OpenPayables database using the administrator migrator. For the opt-in governance host writer, apply the applicable `sql/deployment/policy_role_grants.sql`, `sql/deployment/scoring_role_grants.sql`, and `sql/deployment/formula_role_grants.sql` in order after the existing contribution and collective grants and corresponding migrations, and verify effective privileges. See [embeddable governance](EMBEDDABLE_GOVERNANCE.md). Existing credits and finalized decisions remain unchanged; the default policy is flexible. Hosted provisioning is a separate operation.

## Operator workflows

For a basic standalone workflow (does not access GitHub/Stripe):

```powershell
.\node_modules\.bin\openpayables.cmd project create my-project "My project"
.\node_modules\.bin\openpayables.cmd contributor create alice "Alice"
.\node_modules\.bin\openpayables.cmd project join my-project alice
.\node_modules\.bin\openpayables.cmd credit award my-project alice development large manual issue-123 author "Accepted work"
.\node_modules\.bin\openpayables.cmd credit balances my-project
.\node_modules\.bin\openpayables.cmd distribution preview my-project 2000
```

For a real repository-backed workflow, see `docs/OPERATOR_SETUP_v0.1.md` and `docs/CONTRIBUTOR_REVIEW_WORKFLOW_v0.1.md`. Repository setup requires the operator's own configured GitHub App and permitted installation; the existing shared Mightymetrika App is **not** generally available for other operators. GitHub candidates require explicit human approval before credits. For periodic pool accounting, see `docs/REVENUE_POOL_BASIS_v0.1.md`: operator attestation is not verified business income or provider funding. All distributions still need separately recorded TEST funding and approval; no LIVE settlement is supported.

## Acceptance on the development workstation

With `OPENPAYABLES_TEST_DATABASE_URL` set to the **dedicated** `openpayables_test` database, and `OPENPAYABLES_DATABASE_URL` pointing at the distinct development DB, run:

```powershell
# Also set the separate local OPENPAYABLES_TEST_ADMIN_DATABASE_URL privately.
npm run check
Remove-Item Env:OPENPAYABLES_TEST_ADMIN_DATABASE_URL
.\scripts\technical-preview-smoke.ps1
```

The final command compiles the project, packs its allowlisted files, installs the `.tgz` into a throwaway **external consumer folder**, launches installed `openpayables-migrate` and `openpayables` binaries, and checks a synthetic 8:3 contribution/governance flow plus a 2000-cent operator-attested revenue-pool approval. It tests packaging and standalone CLI behavior rather than replaying `tsx` from the repository. It writes **only synthetic, immutable test records** to `openpayables_test`, makes **no** GitHub or Stripe requests, and deletes its temporary local install afterward. Existing source/install files remain unchanged. No dummy PRs, recipient payouts or LIVE payments are created.

**Preview acceptance:** the alpha.7 application source is accepted. For future application changes, validate the dedicated TEST suite and installed tarball, review the staged changes, and publish a new version only with explicit authorization. Preserve existing release tags and assets; do not publish to npm without explicit authorization.

## Explicit stop line

The technical preview deliberately excludes: hosted operator registration, centralized multi-tenant identity, webhook routing for unrelated businesses, tax software, automated GitHub scoring, private-repo support, arbitrary project payments, and general LIVE payment execution. Completion of this packaging acceptance is sufficient for a **technical preview**. The separate production financial release still depends on Stripe eligibility, applicable legal/tax/operations approval, and genuine live transfer plus payout reconciliation, as specified in `docs/LIVE_PAYMENT_READINESS_v0.1.md`.
