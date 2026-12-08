# OpenPayables — self-hosted technical preview (TEST only)

**Current release:** [v0.2.0-alpha.4](https://github.com/mightymetrika/openpayables/releases/tag/v0.2.0-alpha.4), published December 3, 2026 from `c389493e86955b37a36fa5dce983f980107e6bf0`. This is a locally installable preview, **not** a published npm package, hosted SaaS, bank-settled payment product, or LIVE-enabled release. Do not configure LIVE write credentials or enable execution.

**Packaging validation (Windows PowerShell 5.1, December 3, 2026):** 196 tests across 29 files, ESLint, TypeScript/Vercel compilation, and independent installed-package smoke passed. The smoke installed the tarball outside the repository, verified installed binaries, server exports and read-only integration, all 15 migrations, and synthetic 8:3 votes with a 2,000-cent revenue basis yielding 1,455/545 cents. It used only the dedicated local TEST database and performed no external GitHub/Stripe calls. The published tarball and checksum were downloaded and verified against the local artifact; the release tag points to the accepted source. A documentation-only closeout does not replace the original release assets.

## Alpha.5 development candidate (feature accepted; not yet published)

The current development candidate adds migrations 016 and 017, trusted server exports `openpayables/contributions` and `openpayables/governance`, and browser-safe `openpayables/browser` and `openpayables/react` exports (optional React peer). See [embeddable contributions](EMBEDDABLE_CONTRIBUTIONS.md) and [embeddable governance](EMBEDDABLE_GOVERNANCE.md). The host application remains responsible for authentication, authorization and server-side identity mapping. The public release instructions in this guide still refer to alpha.4 until alpha.5 publication. Embedded browser components are now supported by the candidate; the standalone hosted service exclusions and TEST-only financial execution remain unchanged.

For alpha.5 development validation, use the separate local TEST owner and administrator URLs described in the contribution guide; clear the administrator variable after `npm run check`. Run `npm run example:contributions -- --smoke --allow-registry` for independent installed-package browser/API acceptance and `scripts/technical-preview-smoke.ps1` for the legacy installed CLI/read-only acceptance. Both must target only the dedicated local TEST database. The candidate passed the 212-test suite and both browser workflows; the legacy installed CLI smoke is a separate closeout gate. No LIVE provisioning or payment is authorized.

## What ships

A Node.js 24+ tarball (`openpayables-0.2.0-alpha.4.tgz`) built with `npm pack`. It contains compiled JavaScript + declarations, 15 versioned PostgreSQL migrations, the README, this public installation guide and MIT license. Installed entry points are:

- `openpayables` — the existing trusted, single-operator CLI, including credits, votes, GitHub evidence review, `distribution create-revenue`, and TEST Stripe operations.
- `openpayables-migrate` — applies versioned migrations to a **dedicated** OpenPayables PostgreSQL database using `OPENPAYABLES_DATABASE_URL`.

- `openpayables-live-readiness` — restricted read-only LIVE inspection; not a payment executor. The public preview is TEST-only for financial execution.
- `openpayables/server` — server-side reconciliation exports; deploying a LIVE observer requires separately approved operator infrastructure.

The `package.json` stays `private: true` to prevent accidental npm registry publication. `npm pack` produces a portable tarball without publishing it; don't change this flag for the initial preview. The release tarball must not contain source-control metadata, `.env` files, credentials, or key files. The smoke script checks expected package entries and forbids unexpected source/secrets.

## Requirements and installation (Windows PowerShell 5.1)

1. Node.js **24+** and npm; PostgreSQL **16+** in an operator-owned environment. Create a separate database (and ideally a restricted database user) exclusively for OpenPayables. Do **not** use BlindStats, RandomPlayables or any other app's database.
2. A trusted terminal under the operator's control. `OPENPAYABLES_OPERATOR_ID` is a recorded operator label, **not** a password or authenticated login. Do not expose these binaries or database credentials as an unauthenticated remote service.
3. Download the published `.tgz` and `SHA256SUMS.txt` from the GitHub release and verify the archive's SHA-256. Alternatively, maintainers can create a distribution archive from a verified clean source checkout with `npm install`, `npm run check` (using the dedicated TEST database) and `npm pack`. `npm pack` automatically runs `npm run build`; it does not publish to npm.

4. Copy that tarball to the independent operator's chosen folder or computer. In a new empty folder (not the source checkout):

   ```powershell
   npm init -y
   npm install --no-audit --no-fund "C:\path\to\openpayables-0.2.0-alpha.4.tgz"
   $env:OPENPAYABLES_DATABASE_URL = 'postgresql://USER:PASSWORD@127.0.0.1:5432/DEDICATED_OPENPAYABLES_DATABASE'
   $env:OPENPAYABLES_OPERATOR_ID = 'trusted-operator'
   .\node_modules\.bin\openpayables-migrate.cmd
   .\node_modules\.bin\openpayables.cmd --help
   ```

   Use your **own real** database credentials, not values from sample test files. Supply secrets only in the trusted environment or an appropriately managed secret store, never in Git or chats. Set TEST Stripe/GitHub App variables only when required by the chosen workflow, using the source repository's documentation (only this guide and the hosted LIVE observer guide are packaged). The GitHub App private key remains outside the installation and is never packaged.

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
npm run check
.\scripts\technical-preview-smoke.ps1
```

The final command compiles the project, packs its allowlisted files, installs the `.tgz` into a throwaway **external consumer folder**, launches installed `openpayables-migrate` and `openpayables` binaries, and checks a synthetic 8:3 contribution/governance flow plus a 2000-cent operator-attested revenue-pool approval. It tests packaging and standalone CLI behavior rather than replaying `tsx` from the repository. It writes **only synthetic, immutable test records** to `openpayables_test`, makes **no** GitHub or Stripe requests, and deletes its temporary local install afterward. Existing source/install files remain unchanged. No dummy PRs, recipient payouts or LIVE payments are created.

**Preview acceptance:** alpha.4 is published and accepted. For future application changes, validate the dedicated TEST suite and installed tarball, review the staged changes, and publish a new version only with explicit authorization. Preserve existing release tags and assets; do not publish to npm without explicit authorization.

## Explicit stop line

The technical preview deliberately excludes: hosted operator registration, multi-tenant identity, browser dashboards, webhook routing for unrelated businesses, tax software, automated GitHub scoring, private-repo support, arbitrary project payments, and general LIVE payment execution. Completion of this packaging acceptance is sufficient for a **technical preview**. The separate production financial release still depends on Stripe eligibility, applicable legal/tax/operations approval, and genuine live transfer plus payout reconciliation, as specified in `docs/LIVE_PAYMENT_READINESS_v0.1.md`.
