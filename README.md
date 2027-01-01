# OpenPayables

Free, open-source, self-hosted software for contribution tracking, contributor governance, and deterministic compensation allocation.

**Current public release: [v0.2.0-alpha.7](https://github.com/mightymetrika/openpayables/releases/tag/v0.2.0-alpha.7)**. This is a technical preview under the MIT license. Financial execution is **TEST-only**; LIVE execution remains locked.

**Development candidate · 0.2.0-alpha.8 (unpublished).** [Distribution policies](docs/DISTRIBUTION_POLICIES.md) add optional historical and recent shares, contribution periods without revenue and immutable TEST approvals. Lifetime remains the default. Use the [candidate upgrade instructions](docs/TECHNICAL_PREVIEW_RELEASE.md) for migrations 021 and 022. The download instructions below refer to the published alpha.7.

Alpha.7 adds project-lead-controlled scoring: the original 1/3/8 rubric, custom tables with optional category overrides, and bounded CEL mathematical expressions with explicit numerical inputs. Scoring is independent of approval policies; immutable revisions preserve historical awards and open vote terms. See [embeddable governance](docs/EMBEDDABLE_GOVERNANCE.md). Existing projects retain flexible approval and default scoring.

OpenPayables is software, not a centralized payment intermediary. Each independent operator controls its own database, Stripe account, funds, contributor relationships, and financial obligations. Adopting projects can monetize their own products independently of OpenPayables.

## What you can do

- Register projects, contributors, contribution categories, and public GitHub evidence sources.
- Award auditable contribution credits using default, custom table or mathematical expression scoring; reverse credits through separate immutable events.
- Discover public GitHub pull requests and reviews, verify contributor GitHub identity, and explicitly approve evidence. No automatic scoring or payments.
- Run weighted governance votes with frozen voting weights.
- Preview deterministic integer-cent allocations and approve TEST-funded distribution periods with locked point snapshots.
- Exercise Stripe Connect TEST transfers, reversals, and payout reconciliation, including signed webhooks.
- Integrate a trusted server application with the read-only `openpayables/read` interface. The `openpayables/server` export provides reconciliation helpers.

## Embeddable contribution and governance toolkit

Alpha.5 adds contributor evidence submission, operator approval/decline, a contributor dashboard, advisory governance and optional collective award approval through browser-safe `openpayables/browser`, `openpayables/react` and trusted-server `openpayables/contributions` and `openpayables/governance` exports. See [embeddable contributions](docs/EMBEDDABLE_CONTRIBUTIONS.md) and [embeddable governance](docs/EMBEDDABLE_GOVERNANCE.md) for host authorization, restricted roles and the local reference application.

## Install the public technical preview

Requires Node.js 24+, npm, and a dedicated operator-owned PostgreSQL 16+ database (validated on PostgreSQL 17). Use a trusted terminal; the operator ID is a recorded label, not an authentication mechanism.

1. Download `openpayables-0.2.0-alpha.7.tgz` and `SHA256SUMS.txt` from the [GitHub release](https://github.com/mightymetrika/openpayables/releases/tag/v0.2.0-alpha.7).
2. Verify the archive's SHA-256 against `SHA256SUMS.txt` (PowerShell: `Get-FileHash -Algorithm SHA256 .\openpayables-0.2.0-alpha.7.tgz`).
3. In a separate operator installation directory, install and configure the package:

```powershell
npm init -y
npm install --no-audit --no-fund "C:\path\to\openpayables-0.2.0-alpha.7.tgz"
# Supply your own dedicated database URL privately in the session.
$env:OPENPAYABLES_DATABASE_URL = 'postgresql://USER:PASSWORD@127.0.0.1:5432/DEDICATED_OPENPAYABLES_DATABASE'
$env:OPENPAYABLES_OPERATOR_ID = 'trusted-operator'
.\node_modules\.bin\openpayables-migrate.cmd
.\node_modules\.bin\openpayables.cmd --help
```

Never point the migrator at another application's database. Do not put secrets in source control or chats. The package is deliberately `private: true` to prevent accidental npm registry publication; installation from the GitHub tarball is supported.

For upgrades to the published alpha.7, coordinate all writers on alpha.7, apply all pending migrations through 020 in the dedicated database, and provision the applicable optional policy, scoring and formula grants before enabling custom scoring. See [the installation and operator guide](docs/TECHNICAL_PREVIEW_RELEASE.md) for details.

## Try the contribution workflow

The following example uses an independent demonstration project and does not contact GitHub or Stripe. Use a dedicated development database for demonstrations, not a real contribution ledger.

```powershell
.\node_modules\.bin\openpayables.cmd project create my-project "My project"
.\node_modules\.bin\openpayables.cmd contributor create alice "Alice"
.\node_modules\.bin\openpayables.cmd project join my-project alice
.\node_modules\.bin\openpayables.cmd credit award my-project alice development large manual issue-123 author "Accepted work"
.\node_modules\.bin\openpayables.cmd credit balances my-project
.\node_modules\.bin\openpayables.cmd distribution preview my-project 2000
```

The final command is a hypothetical $20 allocation, not funding, a payment obligation, or a transfer. A real contribution requires actual evidence and a documented operator approval. A GitHub identity or credit award does not establish payment eligibility.

## Integrations and financial boundaries

For repository-backed discovery, see [operator setup](docs/OPERATOR_SETUP_v0.1.md), [GitHub App installation](docs/GITHUB_APP_INSTALLATION_v0.1.md), and [contributor review](docs/CONTRIBUTOR_REVIEW_WORKFLOW_v0.1.md). Independent operators configure their own GitHub App; the existing Mightymetrika App is not generally available. Public source registration alone does not require an App. Real merged-PR ingestion and approval remain to be exercised; manual commit-based recognition has been used for a genuine adopting project.

For a host application's read-only integration, see [BlindStats integration pilot](docs/BLINDSTATS_INTEGRATION_PILOT_v0.1.md). The host must authenticate users, authorize project access, and resolve contributor identities server-side. It must keep database credentials private and separate. PostgreSQL hosting is operator-owned; see the [Supabase deployment guide](docs/SUPABASE_POSTGRES_DEPLOYMENT.md).

`fund add` records operator-attested TEST funding; `fund import-topup` reads a succeeded Stripe TEST top-up and attributes the receipt to one project. Neither proves subscription revenue or available business profit. TEST distributions require recorded funding and explicit approval. A transfer into a connected Stripe account is not a bank payout, and a provider-reported paid payout is not independent bank receipt.

The published package includes a restricted read-only LIVE readiness command and observation-only reconciliation helpers. These are not payment executors. Separate LIVE infrastructure has been provisioned and validated while unconfigured; no LIVE funding, transfer, or payout has been initiated. Do not unlock execution or supply LIVE write credentials. See [operator Stripe ownership](docs/OPERATOR_STRIPE_OWNERSHIP_v0.1.md), [LIVE readiness](docs/LIVE_PAYMENT_READINESS_v0.1.md), [hosted TEST webhooks](docs/HOSTED_SANDBOX_WEBHOOK.md), and [hosted LIVE observer](docs/HOSTED_LIVE_WEBHOOK.md).

## Development and validation

From a clean source checkout, install dependencies and run validation against separate dedicated development and TEST databases:

```powershell
npm install
# Set OPENPAYABLES_DATABASE_URL to the dedicated development database.
# Set OPENPAYABLES_TEST_DATABASE_URL to the separate local openpayables_test database.
# Set OPENPAYABLES_TEST_ADMIN_DATABASE_URL to its separate local administrator URL.
npm run check
Remove-Item Env:OPENPAYABLES_TEST_ADMIN_DATABASE_URL
.\scripts\technical-preview-smoke.ps1
```

Alpha.7 acceptance (December 10, 2026): 264 tests across 35 files, ESLint, TypeScript/Vercel compilation, 20 local TEST migrations, independent installed-package contribution, governance, table and formula scoring, policy transition HTTP acceptance, legacy CLI/read-only smoke, and consolidated browser acceptance. The prior alpha.4 hosted TEST milestone accepted genuine signed Stripe events and duplicate reconciliation. No LIVE financial acceptance or independent bank receipt is claimed.

## Project status

BlindStats is the first genuine adopting project. On December 4, 2026, its public GitHub repository and `mightymetrika` contributor were registered in a dedicated OpenPayables ledger, and the first genuine development contribution received eight points with operator self-approval disclosed. No funded allocation or payment was created. The existing BlindStats read-only pilot remains separate and unchanged.

Development now prioritizes real adoption over speculative functionality. LIVE execution remains locked pending eligible recipient, appropriate funding, compliance and explicit pilot authorization. See [PROJECT_HANDOFF.md](PROJECT_HANDOFF.md) for historical checkpoints, operational acceptance evidence, and continuation instructions. The release tag remains immutable; documentation closeout on the default branch does not replace the published tarball.

## License

[MIT](LICENSE).

For the optional embeddable governance and collective award workflow, see [EMBEDDABLE_GOVERNANCE.md](docs/EMBEDDABLE_GOVERNANCE.md).
