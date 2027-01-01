# 2027-01-01 — Alpha.8 Implementation 07 · Local TEST candidate

Read [AGENTS.md](AGENTS.md) and [the candidate checklist](docs/TECHNICAL_PREVIEW_RELEASE.md).
Base bee847dc3e0d5a601f82e2febc49fe3309259157 passed the Windows 06a installed
consumer and six-period workflow. The 06 suite passed 300/301. Its future-date
fixture expired, and the restricted writer lacked reversal link access.

The new UTC boundary test restores the clock. Reapply the optional distribution
grants only on authorized upgrade. The writer can read the reversal link.
Fresh operator grants allow reads of the three policy and period tables without
direct writes. Existing roles need separate review. Package metadata and the
guide target unpublished alpha.8. No UI, runtime, dependency or migration change.

Offline checks covered four date rollovers, 5,454 allocation comparisons, a
six-period reversal, package metadata, guide inclusion in a partial build and
the 22 migration names. Full Windows regression, rollback-only privilege probes
and an independent installed consumer run are pending. No hosted acceptance,
release publication or adopter changes are part of this checkpoint.

# 2026-12-31 — Alpha.8 Implementation 05 · Local TEST candidate

Read [AGENTS.md](AGENTS.md) and [distribution policies](docs/DISTRIBUTION_POLICIES.md).
The Windows checkout synchronized cleanly to Implementation 04 on development
at 4a381cb0112a9453d33e4c98486704ad7ad7fa30.

Preview 06 is the design baseline. The contribution workflow now uses three
collapsible lead sections after scoring. Closure stays aggregate-only. Review
and saved history use the shared paginated list. The host supplies trusted
scopes. Review is read-only and approval uses the existing TEST transaction.
Lifetime remains the default. No payment execution, CSS, schema or dependency
changes. Keep previews and installer evidence outside the repository.

Isolated Linux TEST used 22 migrations, 301 tests and a temporary reference
build with installed dependencies. Chromium exercised 500 contributors,
including a filtered approval and reconciliation of all 50 pages against
history at a $1,000.01 pool. The offline npm cache lacked React metadata,
so fresh consumer installation remains unverified. Windows validation is
pending. No publication, hosted operation or adopter change authorized.

# 2026-12-30 — Alpha.8 Implementation 04 · Local TEST approval candidate

Read [AGENTS.md](AGENTS.md) and the [review and approval guide](docs/DISTRIBUTION_POLICIES.md).
Base 0ea6f01c4d4f332e384ee4bbacf7849561b84af9 passed 288 Windows tests,
5,454 comparisons and 21 migrations. The synchronized checkout was clean.

Migration 022 seals the TEST approval basis and the existing snapshot rows.
The new draft review binds the pool and ledger to one financial draft. An
explicit closed period uses its pinned policy. The current lifetime route
remains available on lifetime projects. No-revenue closes still contribute
to lookback and cannot anchor a paid approval. Inspect distribution show
after an uncertain result. Never retry by creating a replacement draft.

Linux isolated TEST passed 297 tests across 37 files, lint and both builds.
Windows 04 validation is pending. Review evidence before any checkpoint.
No hosted migration, publication, adopter, UI, LIVE or payment execution
change. Keep the evidence, installer and rehearsal fixtures outside Git.

---

# 2026-12-30 — Alpha.8 Implementation 03 · Operator preview candidate

Read [AGENTS.md](AGENTS.md) and [the preview guide](docs/DISTRIBUTION_POLICIES.md).
Development checkpoint bebac042a935d7a35c380bc37d12587d291f07e6 combined
01a and 02. Windows passed 283 tests, 21 local migrations and 5,454 arithmetic
comparisons. The synchronized checkout was clean.

The existing preview still reads current lifetime credits. Optional --period N
uses one SELECT for the closed period, pinned revision and complete eligible
ledger, then calls the shared allocation engine. No schema, UI, payment,
deployment, release or adopter changes. Approval still uses lifetime credits.

Linux isolated PostgreSQL passed 288 tests across 37 files, lint and both builds.
Windows 03 verification remains pending. Review evidence before any checkpoint.
Before a future approval integration, agree on immutable input snapshots and
stale-preview handling. No authority to change financial execution is implied.

---

# 2026-12-30 — Alpha.8 Implementation 02 · Local TEST candidate

Read [AGENTS.md](AGENTS.md) and [the period rules](docs/DISTRIBUTION_POLICIES.md).
Base remains 363fcda04f2601f483c37db75a75225c84067848 with the five verified
01a paths. Windows 01a passed 198 unit tests, lint, both type checks and 5,454
arithmetic cases. The Windows handoff hash reflects CRLF.

Migration 021 adds lifetime revision zero, lead-controlled policy history and
explicit sequential contribution closes. A no-revenue close can contain awards
or zero events. Membership freezes at close and later reversals remain separate.
No financial period, payout, UI, adopter, package version or LIVE change.
The optional trusted writer grants require separate provisioning.

Linux isolated PostgreSQL 17.12 passed 276 baseline and 283 candidate tests,
including seven new integration tests, lint and both builds. Windows 02
validation is pending. Review the log before a development checkpoint.
A future increment can connect policy-aware preview and approval with shared
frozen inputs. Current financial preview and approval still use lifetime credits.

---

# 2026-12-30 — Alpha.8 Implementation 01a · Offline candidate

Start with [AGENTS.md](AGENTS.md) for scope discipline, design continuity and
verification. Keep one-off previews and evidence outside the repository.
Preserve existing workflows and change only what the approved task requires.

- Base is alpha.7 closeout `363fcda04f2601f483c37db75a75225c84067848`.
  The three [Implementation 01](docs/DISTRIBUTION_POLICIES.md) files are
  unchanged. This update adds the repository instructions and this entry.
- The owner confirmed independent historical and recent shares. The current
  period counts toward the recent window. The engine supports lifetime and
  split calculations offline. The example percentages are illustrative.
  Existing CLI and approval behavior still use lifetime credits.
- For BlindStats, use evidence from `mightymetrika/blindstats` only for now.
  Preserve support for multiple registered repositories. Tools used to develop
  a contribution do not earn separate credit automatically. LLM-assisted
  quantification is a future option. No adopter or source registration changed.
- Linux offline checks passed for the candidate. Review the Windows validation
  log before accepting it. The next proposed work is versioned project-lead
  settings and explicit contribution periods. No migration, release, hosted
  action or payment is part of this increment. Keep LIVE execution locked.

---

# 2026-12-10 - Alpha.7 PUBLIC RELEASE VERIFIED; feature milestone CLOSED

- Public GitHub prerelease: https://github.com/mightymetrika/openpayables/releases/tag/v0.2.0-alpha.7
- Release source and immutable tag v0.2.0-alpha.7: 98e5770a93023945a79f74410a58706ba4c50a7b (verified remote tag).
- Published tarball openpayables-0.2.0-alpha.7.tgz SHA-256: 84d73cba390d9d2847fcdb55951309c15f356e19ba8d6cfe305e84aecefd008c. Both assets downloaded and verified; no npm publication. private:true retained.
- Acceptance: 264/264 tests across 35 files, 20/20 local TEST migrations, lint/build, installed-package HTTP workflows, consolidated browser acceptance, standalone CLI/read-only smoke. No additional feature or UI changes after acceptance.
- No direct hosted migration, permission provisioning, deployment command or financial operation performed. LIVE execution lock retained. Git pushes can trigger independently configured automatic deployment integrations; local acceptance does not verify hosted state.
- This is a documentation-only closeout. Keep the published tag and assets immutable. BlindStats adoption is separate, in its owning chat; use the verified alpha.7 tarball when its prerequisites are ready. Further development is adoption-driven.

---

# 2026-12-10 — Alpha.7 feature acceptance COMPLETE; public release preparation

Accepted exact reconstructed Implementation 01 and 02 working tree from alpha.6 closeout `f1d94bfe325bd474ea0accb2c58ff259fd53e5cc`. Local Windows PowerShell 5.1 results reported by user: 264/264 tests across 35 files, ESLint, TypeScript/Vercel builds, 20/20 dedicated local TEST migrations, installed-package contribution, governance, table scoring, formula scoring and policy transition HTTP acceptance. Consolidated browser acceptance passed: Synthetic Alice received 18 points, historical Formula revision 2 and effort = 6 displayed after policy change. Final standalone installed CLI/read-only smoke passed with 8:3 votes and 2,000-cent basis yielding 1,455/545 cents; git diff --check passed. No further feature development or browser rerun required.

Alpha.7 retains the default 1/3/8 rubric, adds category-specific custom tables and project-wide bounded CEL formulas (pinned 8.0.0). Migrations 019–020 and optional restricted writer grants are additive. Scoring policy is independent of approval policy; historical credits and frozen collective terms are retained. No hosted migration, direct deployment, financial operation, LIVE lock change or BlindStats/RandomPlayables source changes performed. ESLint deprecation is a nonblocking warning deferred outside this release.

Release preparation: version metadata and documentation only beyond the accepted application changes. Public prerelease via GitHub tarball + SHA256SUMS.txt; private:true remains. Publication must be verified on the workstation and recorded in a documentation-only successor without moving the release tag or replacing assets. Upgrade adopting projects only in their owning chats with separately authorized dedicated database migration/role changes; BlindStats adoption remains deferred until its initial data collection and user profiles are complete. Stop feature development here; future changes should be driven by concrete adoption needs.

---

# 2026-12-10 — Alpha.7 Implementation 02 candidate (CEL formula scoring; pending local validation)

Continuation of exact baseline `f1d94bfe325bd474ea0accb2c58ff259fd53e5cc` plus the uncommitted Implementation 01 patch. User reported 235/235 tests in 34 files, ESLint, TypeScript/Vercel build, independent installed-package HTTP table scoring and governance/policy transition workflows, and 19/19 dedicated TEST migrations PASS. This is acceptance evidence for Implementation 01 only. No commits or release performed.

Implementation 02 adds exact registry dependency `@marcbachmann/cel-js` 8.0.0, verified against the user-supplied package metadata/tarball SHA-512. Additive migration 020 preserves 019 and freezes exact formula inputs and points. The bounded CEL subset is compiled across up to 4,096 total combinations (three award sizes and up to four named integer input ranges); this enables PostgreSQL-authoritative lookup and avoids trusting browser scores or creating a new expression evaluator. Trusted lead server compiles the lookup, PostgreSQL enforces shape/range and exact award terms. Formula mode is project-wide; category overrides belong to table mode. Operators attest inputs at approval/vote opening. Default/table modes, governance policies, historical awards, frozen votes and financial execution lock remain intact. See the updated governance integration guide for API and role upgrade details.

Container validation: exact CEL package integrity verified, strict TypeScript compile of core scoring/formula modules, direct CEL assertions (nested arithmetic, conditional, fractional rounding, division by zero, undeclared inputs, zero/out-of-range scores and 4,095-combination domain), syntax-only TypeScript and JavaScript checks. Full application lint/build, Vitest, PostgreSQL migration 020, installed-package HTTP formula workflow and manual browser acceptance are pending the user's local environment. The container has Node 22, not project-required Node 24, and lacks PostgreSQL and full repo dependencies. No claims of local end-to-end success for 02. Apply to exact 01 working tree; validate only dedicated local TEST database, review logs before committing. Keep version alpha.6 until release preparation. No hosted migration, Git push, Stripe/LIVE operation or change to BlindStats/RandomPlayables authorized.

# 2026-12-10 — Alpha.7 Implementation 01 reconstruction candidate (table scoring; NOT ACCEPTED)

Authoritative baseline `f1d94bfe325bd474ea0accb2c58ff259fd53e5cc` (alpha.6 release closeout); archive SHA-256 `7101ae1634d4ccf90cbd7ecc9c5a96c5730396212881dc616b06e7255ff109ee` matched. The earlier Work session stopped before a downloadable patch was available. This is a reconstruction, not a copy of its implementation or evidence. Migration 019 adds immutable scoring table revisions, a database-authoritative award guard, frozen collective points and revision, shared manual/GitHub award writer, lead settings, historical point display, optional restricted-writer grants and synthetic tests. Defaults remain 1/3/8; approval policies, existing financial code and LIVE execution lock are unchanged. No dependency changes; package version remains alpha.6 until actual alpha.7 feature completion and release preparation.

Validation in reconstruction container: pure scoring module compiled under strict TypeScript with noUncheckedIndexedAccess and direct assertions passed; modified example JavaScript parses. Full Vitest suite, PostgreSQL migration/regressions, complete TypeScript build, lint, installed package and browser acceptance have NOT been run in this environment (no repository dependencies, PostgreSQL or registry connectivity). Run on the dedicated local TEST database only. Do not commit, release or migrate Development/hosted infrastructure until results are reviewed. CEL expression support remains open; do not create a custom parser. Obtain the approved `@marcbachmann/cel-js` tarball and exact metadata via the workstation when network permits, then finish expression support against the verified table-scoring source. No financial or adopting-application operations authorized. See the scoring section of `docs/EMBEDDABLE_GOVERNANCE.md`.

---

# 2026-12-09 — Alpha.6 PUBLIC RELEASE VERIFIED; feature milestone CLOSED

Public GitHub prerelease: https://github.com/mightymetrika/openpayables/releases/tag/v0.2.0-alpha.6

- Accepted application source: `5f7fcc3020bbc0a60959e3c1ad417700b7eaf035`; published source and tag `v0.2.0-alpha.6`: `676ee4c89cc62ffa9f51cd70d8794f58dd8e15d8` (documentation-only successor). User-authorized release completed on Windows; public repository and mightymetrika identity verified; local and remote main and development synchronized at the release commit, working tree clean, returned to development. Alpha.5 tag preserved.
- Published asset `openpayables-0.2.0-alpha.6.tgz`: SHA-256 `870237e15768007d377eca8045cde2f1c532ad3b57533164c087c83ed57f1999`. Both the tarball and companion `SHA256SUMS.txt` were downloaded and verified before and after publication. No npm publication; private:true retained. Do not move release tags or replace assets for documentation-only closeout.
- Acceptance: 220/220 tests across 32 files, 18/18 local TEST migrations, lint and compilation, independent installed-package contribution, collective governance and policy transition HTTP acceptance, legacy CLI/read-only acceptance, and focused browser usability acceptance. No corrective source patches were required. Browser review ended after verified cancellation and recovery; automated tests cover ballots and final awards. Do not duplicate full automated workflows in manual browser checks.
- Governance: project leads can select and reverse all three approval policies without community authorization, thresholds or waiting periods. Flexible remains the compatibility default. Open votes survive transitions unless separately cancelled with an audit reason; historical terms, ballots and credits remain intact. Collective-required mode blocks new direct positive manual/GitHub awards; no automatic candidate conversion is included. The host authenticates project-lead and operator scopes. See the released governance guide for exact contracts.
- No direct hosted migration, permission provisioning, deployment command or financial operation was performed. LIVE execution lock unchanged. Local acceptance does not establish hosted migration status. Independently configured automatic deployment integrations are outside the publication script's control.

**Next action:** End this feature development cycle. Defer BlindStats adoption until both its initial data collection module and user profiles are implemented. In the BlindStats owning chat, use the verified alpha.6 tarball (superseding the earlier alpha.5 adoption handoff), current authoritative BlindStats source and released integration guides. Preserve existing read-only integration, host-authenticated project-specific identities and lead/operator scopes, separate server-only reader/writer roles, and existing financial and Stripe boundaries. Upgrade compatible writers together; provision migrations 016–018 and applicable restricted grants only in an explicitly verified and authorized dedicated Development database after checking existing migration inventory and effective privileges. No Production rollout or financial operation is authorized by this handoff. Further OpenPayables features should be driven by concrete adoption needs.

This final handoff is documentation only. Verify its commit, branch synchronization and unchanged release tags from workstation output before declaring repository closeout complete.

---

# 2026-12-09 — Alpha.6 release preparation authorized

Accepted application checkpoint `5f7fcc3020bbc0a60959e3c1ad417700b7eaf035` is synchronized on local/remote development; main remains `78f91fe486d1ced89ba0e944a405f9c5f47b3080`. All 23 accepted implementation files were verified before commit. The user explicitly authorized public GitHub prerelease `v0.2.0-alpha.6` with the established tarball/checksum distribution model. The release candidate ZIP checksum and embedded Git archive commit were independently verified. This preparation changes documentation only; the release tag will point to its successor commit. Publication is not claimed until the workstation verifies the release metadata, tag, assets and synchronized branches. Preserve alpha.5 tag `2806077c52fe9313ffaaa10605e1b8333c8c5cbe`, private:true, LIVE execution lock and hosted infrastructure. No npm registry publication, hosted migrations, direct deployments or financial operations authorized.

After publication, record the actual release commit and tarball SHA-256 in the repository handoff without moving the tag or replacing assets. BlindStats adoption of alpha.6 is deferred until initial data collection and user profiles are implemented, in its owning chat. Further OpenPayables development should be adoption-driven.

---

# 2026-12-09 — Alpha.6 Implementation 01 accepted: project governance policies and transitions

**Baseline:** user verified clean local/remote main and development at `78f91fe486d1ced89ba0e944a405f9c5f47b3080`; published alpha.5 tag remains `2806077c52fe9313ffaaa10605e1b8333c8c5cbe`. GitHub API, actual Git fetch and account mightymetrika verified from the workstation. The user approved this implementation. Project leads retain complete discretion over policy transitions without mandatory community votes, thresholds or waiting periods; the community may participate or fork. BlindStats adoption is deferred until initial data collection and user profiles are implemented, in the owning chat.

**Candidate:** migration 018 seeds flexible/revision zero for all projects, records policy updates and lead-authorized cancellation, preserves historical terms and ballots, releases cancelled submission reservations, and guards all positive credit inserts (including manual/GitHub). Existing open votes survive policy changes; explicit cancellation is separate, not retroactive; finalized awards unchanged. Negative corrections and advisory proposals remain available. Trusted host-server lead scope, browser settings component, reference app separate lead token, permission upgrade script and targeted tests. Manual/GitHub awards in collective-required mode are blocked, not automatically converted into submissions. See `docs/EMBEDDABLE_GOVERNANCE.md` for the exact API, role and isolation requirements. Version alpha.6 candidate; no dependency changes except package version metadata. No payments, financial rules, deployment or LIVE changes.

**Acceptance (Windows PowerShell 5.1, 2026-12-09):** 220/220 tests across 32 files; ESLint and TypeScript/Vercel build passed; all 18 local TEST migrations verified. Independent installed-package HTTP contribution, collective governance and policy transition workflows passed; legacy CLI/read-only smoke passed (8:3 voting, 2,000-cent basis, 1,455/545-cent allocation). Both database identities verified and administrator credential cleared. Focused browser acceptance confirmed lead-only policy controls, read-only operator settings, policy history, operator-only versus collective-required award actions, cancellation history with original proposal/tally/reason/actor/time preserved, and return to direct review after cancellation. No manual ballot or final award was required in this browser review; automated tests cover those paths. No corrective source patch required.

**Closeout:** feature development complete; commit accepted candidate and documentation on development only. Public alpha.5 and main remain unchanged pending explicit alpha.6 publication authorization. No new financial operations, hosted migration or direct deployment. Before adoption, upgrade all writers together to alpha.6, apply migrations and provision the separate optional policy grants only in the authorized dedicated database. BlindStats adoption remains deferred until initial data collection and user profiles are complete. Further features should be adoption-driven.

---

# 2026-12-08 — Alpha.5 PUBLIC RELEASE VERIFIED; milestone CLOSED

Public GitHub prerelease: https://github.com/mightymetrika/openpayables/releases/tag/v0.2.0-alpha.5

- Accepted application source: `46957af36eca75f3a9eb23afd1cb33cd14d10a27`; published source and tag `v0.2.0-alpha.5`: `2806077c52fe9313ffaaa10605e1b8333c8c5cbe` (documentation-only successor). User-authorized release completed on Windows; both local/remote main and development matched the published source, working tree clean, and author/committer verified as mightymetrika. Alpha.4 tag preserved.
- Published asset `openpayables-0.2.0-alpha.5.tgz`: SHA-256 `895cc00aae2683ca1bb4086fe2081746a06fd5142e0a767307a3047d0892cc00`. The companion `SHA256SUMS.txt` and tarball were downloaded and verified at draft and published stages. No npm publication; private:true retained. Release tag and assets must not be rewritten for subsequent documentation-only closeout.
- Acceptance: 212/212 tests in 32 files, all 17 migrations applied to dedicated local TEST, ESLint and TypeScript/Vercel compilation, installed-package contribution and collective governance HTTP smoke, legacy standalone CLI/read-only smoke (8:3 votes; 2,000-cent basis; 1,455/545-cent allocation), browser usability, and targeted tally-fix tests/build/visual check passed. Administrator test credential cleared. No new feature work required before genuine adoption.
- No direct hosted migration, permission provisioning, deployment command, npm publication, or financial operation was performed in this milestone. LIVE execution lock remains unchanged. Hosted environments must be assessed separately; local migration acceptance does not establish their migration status.

**Next action — BlindStats owning-chat adoption:** Pin the verified alpha.5 tarball; review the current authoritative BlindStats source and its existing read-only integration. Use the packaged `docs/EMBEDDABLE_CONTRIBUTIONS.md` and `docs/EMBEDDABLE_GOVERNANCE.md` as contracts. Add a bounded Development-only contribution/governance integration with host-authenticated project-specific scopes and explicit operator authorization, separate server-only contribution writer and existing reader credentials, and optional collective approval. Provision migrations 016/017 and restricted grants only on an explicitly verified and authorized dedicated Development database after preflight; verify effective privileges including PUBLIC/inherited grants. Preserve existing Production read-only/pilot restrictions, independent Stripe account boundaries, LIVE lock, and existing BlindStats UI and research functionality. Do not change BlindStats from the OpenPayables chat. Do not initiate Production rollout without separate authorization. Continue OpenPayables development only for concrete adoption needs or defects.

For future local validation: configure `OPENPAYABLES_TEST_DATABASE_URL` in each fresh PowerShell session to the ordinary local openpayables account on the dedicated loopback openpayables_test database; configure `OPENPAYABLES_TEST_ADMIN_DATABASE_URL` separately to local postgres only for role-grant tests, then clear it. Never store passwords in Git or handoff files. Preserve dual-GitHub-account routing and verify repository, commit identity and authenticated account separately.

---

# 2026-12-08 — Alpha.5 release preparation authorized

Accepted application checkpoint `46957af36eca75f3a9eb23afd1cb33cd14d10a27` on local and remote development; main remained `612d66a80a678d778ad5dd17bc2ed733d4c2f836`. Legacy independent installed CLI/read-only smoke passed: 17 migrations, synthetic 8:3 votes, 2,000-cent basis and 1,455/545-cent allocation. Working tree clean; mightymetrika author and committer verified. The release-candidate archive checksum was independently verified. User agreed to public GitHub prerelease v0.2.0-alpha.5, with existing tarball/checksum distribution model and main promotion. This preparation changes only documentation; tag the resulting documentation-only successor to the accepted application commit. Verify actual published tag, prerelease metadata, downloaded assets and main/development synchronization from workstation output before claiming publication. Preserve alpha.4 tag/assets, private:true, existing LIVE execution lock and hosted infrastructure. No npm publication, direct deployment, hosted migrations or financial operations authorized. Next after publication: BlindStats owning-chat integration handoff; no direct changes to BlindStats here.

---

# 2026-12-08 — Alpha.5 Implementation 02 + Fix1 feature acceptance complete

**Windows acceptance:** baseline `240a35bc4fbab9402b7defd3e58d444d619b0335`; 212/212 tests across 32 files, separate local TEST owner and administrator identities verified, administrator credential cleared, ESLint and TypeScript/Vercel builds passed. Installed independent package HTTP contribution and collective governance smoke passed (scope, eligibility, bypass rejection, concurrent finalization, dashboard); all 17 migrations applied to local TEST. Browser acceptance demonstrated Alice pending at zero points, collective proposal for eight credits, recipient exclusion, Bob's eight-weight Yes ballot, and operator closure with eight credits awarded. User reported workflow working and requested compact tally alignment. Fix1 changes only the React tally and associated assertions: 3/3 targeted component tests, ESLint, both builds, whitespace and installed browser bundle passed; final visual check confirmed aligned tally in a synthetic three-point award proposal. No additional browser pass or full integration rerun required for this presentation change. Stop the loopback example after acceptance; its ephemeral demonstration tokens are not deployment credentials.

**Closeout:** feature development complete; no new governance features planned for alpha.5. This documentation update also repairs the legacy installed-package smoke allowlist to admit the already packaged `EMBEDDABLE_GOVERNANCE.md` (previous required-file list already included it). Run that legacy installed-binary/read-interface/TEST allocation smoke once before committing the development closeout. Its result and Git checkpoint must be verified from the workstation; they are not claimed by this document. Preserve all previously accepted financial behavior and LIVE execution lock. Keep `main`, alpha.4 release/tag and hosted infrastructure unchanged until explicit release authorization. Release alpha.5 as a GitHub prerelease with tarball and SHA256SUMS.txt, not npm publication; update public-facing release instructions at release preparation. BlindStats integration is a separate owning-chat task; use alpha.5 host-server APIs with server-resolved project/identity scopes and separate writer/read-only roles; do not alter existing Production read-only pilot without approval.

---

# 2026-12-08 — Alpha.5 Implementation 02 candidate — embeddable governance

Baseline `240a35bc4fbab9402b7defd3e58d444d619b0335`: Implementation 01 closed, 203/203 tests, 31/31 files, installed-package and browser acceptance passed. Implementation 02 adds migration 017, optional governance host-server API and React panel, fixed 168-hour award votes with frozen positive weights excluding recipient, strict majority of all eligible weight, and atomic ledger/decision/closure. Legacy advisory and operator-managed awards remain supported. Existing payment functionality and LIVE lock unchanged; no hosted provisioning. See `docs/EMBEDDABLE_GOVERNANCE.md`. Candidate awaits local test, lint, build, installed-package and targeted browser acceptance. Do not release or modify `main` without explicit authorization.


---

# 2026-12-08 — Alpha.5 Implementation 01 + Fix1 CLOSED

Git closeout subsequently passed: `development` local/remote `240a35bc4fbab9402b7defd3e58d444d619b0335`, clean tree; `main` unchanged at `612d66a80a678d778ad5dd17bc2ed733d4c2f836`. Author and committer verified as mightymetrika. The following notes preserve the historical acceptance evidence.

**Baseline:** authoritative offline Git archive of clean `development` at `612d66a80a678d778ad5dd17bc2ed733d4c2f836`, SHA-256 `e859465a786ac087e1fe44f65ba51f6f04eecc49d318fba91ec1529f9e42e4a3`; cached origin/development and origin/main match. Remote not refreshed (cafe network limitation). Reverify remote synchronization before push/release; no credential, network or authentication changes.

**Candidate:** additive migration 016 (immutable evidence submissions and decisions, database-validated award link); original award insertion shared with new trusted server contribution service; browser DTOs, unstyled React form/review/dashboard components; optional React peer; local independently packed/installed example and HTTP smoke. Separate contribution-writer provisioning script; existing read-only login and accepted manual/GitHub/governance/payment contracts retained. Existing public alpha.4 remains unchanged; candidate package version alpha.5 is not published. Scope excludes collective voting, payment changes, BlindStats/RandomPlayables changes, and LIVE operations. See `docs/EMBEDDABLE_CONTRIBUTIONS.md`.

**Morning Windows acceptance evidence (2026-12-08):** 202/203 tests passed using ordinary local `openpayables` role (all 196 legacy tests passed). The remaining writer-grant test initially failed because the ordinary role cannot create roles. The targeted test passed using the local `postgres` administrator against `openpayables_test`; ordinary connection restored. ESLint, both TypeScript builds, installed-package browser bundle, local migrations and installed-package HTTP contribution smoke (scope, concurrent approval, dashboard) passed. No permanent privilege elevation. Working tree remained uncommitted, with 24 intended files at baseline HEAD.

**Implementation 01 Fix1 candidate:** test-harness-only change plus documentation. The role-grant test uses a separate explicit `OPENPAYABLES_TEST_ADMIN_DATABASE_URL` to the same local TEST database, verifies administrator identity and closes its pool; all normal fixtures and tests continue using `OPENPAYABLES_TEST_DATABASE_URL`. No application source, dependencies, grants or migrations changed. Afternoon Windows acceptance: all 203 tests across 31 files passed together with the two verified local credentials; ESLint and whitespace validation passed; administrator environment variable cleared. No application source changed in Fix1, so the morning build and independent installed-package HTTP acceptance remain applicable. Browser acceptance passed on the loopback reference application: Synthetic Alice submitted evidence `demo:input-validation-001`, saw a pending submission and zero points, the operator reviewed and approved a medium award (3 points) with an explicit reason, and the contributor dashboard showed the approved submission, +3 credit history and balance of 3. User accepted the presentation; no further UI changes required. TCP connectivity to GitHub port 443 succeeded at the library, but remote Git synchronization and the authenticated account have not yet been verified. Git closeout was subsequently completed as recorded above; reverify remote synchronization before future pushes and use command-scoped `mightymetrika` identity only. Preserve both GitHub account routings. No financial or hosted operations authorized; LIVE execution remains locked.

**Historical next action (completed):** close the accepted 24-file implementation on `development` only; leave `main`, public alpha.4 tag/release, hosted resources and LIVE execution lock unchanged. Implementation 02 begins from the verified new source checkpoint.

---

# 2026-12-04 — Public alpha.4 and first genuine adoption ACCEPTED; application MVP release cycle closed

**Accepted application source:** `c389493e86955b37a36fa5dce983f980107e6bf0` on `development` (17-file LIVE preparation patch over `5994aa3`). Windows PowerShell 5.1, Node 24: 196/196 tests across 29 files, ESLint, TypeScript/Vercel compilation, staged whitespace validation and independent installed-package smoke PASS. Smoke verified installed binaries, migrations, read-only integration, 8:3 votes and 2,000-cent basis / 1,455 and 545 cents; no external Stripe/GitHub or financial execution. The existing TEST adapter and LIVE execution lock were unchanged. Subsequent work through this closeout is documentation-only; no application version bump or new release artifact.

**Public release (Dec 3):** https://github.com/mightymetrika/openpayables/releases/tag/v0.2.0-alpha.4 — public GitHub prerelease `v0.2.0-alpha.4`, tag verified to exact application source above. Assets `openpayables-0.2.0-alpha.4.tgz` and `SHA256SUMS.txt`; pack inventory verified (15 migrations, compiled CLI/readiness/migrator, server/read exports, two documentation files, README/license); downloaded SHA-256 `d09de2a34e462933d41399d78563d51d89ff2baf32686f0b4341abb3e9ee7588` matched local artifact and checksum file. No npm publication; `private: true` retained. Remote main was unchanged during publication (`28a79a4` historical checkpoint); default-branch promotion is separately authorized and verified through Git, not assumed here. Do not recreate or retag alpha.4.

**LIVE infrastructure (Dec 3, provisioned but unconfigured):** Neon project `openpayables-live` / `delicate-pine-82934765`, organization `org-snowy-glitter-23003449`, AWS us-east-1, PostgreSQL 17.12, default branch `main` / `br-shy-silence-bcxd1wvc`, dedicated database `openpayables_live`, offline owner `openpayables_live_owner`. Applied and independently verified all 15 migrations. Actual client certificate/hostname-verified TLS and restricted login checks passed for `openpayables_live_operator` and `openpayables_live_webhook`. Both roles have no elevated flags or memberships and no schema/database CREATE, temporary table creation or unexpected modification grants. Webhook has SELECT on four pilot tables and INSERT only on transfer/payout observations, not approval/attempt; application hosted LIVE database guard passed. Operator has bounded project/contributor/membership/category/credit and pilot-table SELECT/INSERT permissions; Dec 4 added SELECT/INSERT on `github_sources` for adoption. Role URLs stored privately in Windows-user DPAPI encrypted files under `%LOCALAPPDATA%\OpenPayables\live-delicate-pine-82934765` (trim the encrypted text before `ConvertTo-SecureString`); never expose them in Git, chats or logs. No owner/operator credentials in Vercel.

**LIVE deployment (Dec 3):** Vercel team `blindstats`, project `openpayables-live` / `prj_cuamiH09IbOjmP3Md7UxraZvTQAH`, deployment `dpl_6TkDZJto538Xgw7UJR1dFGVG66q4` / https://openpayables-live-erwiautcb-blindstats.vercel.app, stable https://openpayables-live.vercel.app. Pinned CLI via `npx.cmd --yes vercel@65.14.0`, isolated committed Git archive of `c389493` outside repository, explicit scope, no application runtime secrets configured. Vercel project reports Node 26.x, functions iad1; build ready and all four LIVE/TEST routes GET 405 and unsigned POST 503. Local source repository unchanged. Actual configured LIVE runtime and signed LIVE delivery not accepted; no Stripe destinations registered for this deployment. Existing hosted TEST Neon/Vercel and Supabase read-only BlindStats pilot unchanged.

**Stripe (Dec 3):** independent read-only account/balance checks verified exact Mightymetrika LIVE payer `acct_1R72guAS9QZRyQE2`, US, transfers active, details submitted, charges/payouts enabled, no current/past-due requirements, no disabled reason, available USD zero; connected account list empty. Stripe assistant documented company-funded independent contributor payments supported in principle; no account-specific top-up approval established. Correct LIVE Dashboard profile and Payments balance amount-entry option for Connect transfers inspected without funding. Separate question about owner-recipient payments was not resolved by Stripe documentation/assistant. Appropriate recipient eligibility, business/tax treatment, actual top-up and separate authorization remain open. Do not manufacture a subscription/payment solely for LIVE testing or assume owner self-payment permitted. BlindStats billing account is separate; no automatic revenue transfers, shared credentials or changes to BlindStats/RandomPlayables. First LIVE payment deferred and not a release prerequisite.

**First genuine adoption (Dec 4):** project `blindstats`, created by `mightymetrika`, contributor `mightymetrika`, one membership, four default categories and public source `mightymetrika/blindstats` (GitHub repo ID `1352945655`; GitHub user ID `134214097`). Workstation registration and independent Neon verification passed. Use `mightymetrika`, not `mncube`, for this contributor; do not rewrite historical Git attribution. No verified OpenPayables Device Flow identity claim yet; manual operator-maintained attribution. First award explicitly authorized by user (`APPROVE 8`): development / large / +8 points, source `github-commit`, author, full evidence https://github.com/mightymetrika/blindstats/commit/6d54f711f8b1294f2deb8dd23d7d66196a9a4935 (persistent random assignment and governed allocation revelation). Credit event `9c5be20b-0865-4d17-b711-da5311fb6bcf`, approved by `mightymetrika` at `2026-12-04T23:24:30.937998Z`; reason explicitly discloses operator self-approval and manual commit-based recognition. Independent Neon query confirms exactly one credit event, balance 8, zero LIVE approvals, attempts, transfer or payout observations. No funded allocation, payment or obligation created; no real merged-PR ingestion or verified recipient demonstrated. Existing BlindStats repository and read-only integration untouched. Do not replay registration or award.

**Next:** finish documentation-only commit/push and, only with explicit approval, fast-forward OpenPayables main to the accepted documentation closeout; verify public release tag stays fixed. For future adoption, use real work, preserve attribution and record transparent review/credit decisions; do not award synthetic contributions in LIVE. Continue with the established CLI/API and expand only when genuine usage demands it. LIVE hosted runtime configuration and first controlled payment remain pending an eligible recipient, appropriate funding, separate approval and explicit execution authorization. Keep `LIVE_EXECUTION_RELEASED=false`. PowerShell first, Stripe Developer panel second, screenshots third; use connected read-only checks where practical. Explicit Stripe account/mode and project scopes; no global Git or Stripe authentication changes. For OpenPayables commits use intended `mightymetrika` Git author/committer with repository/command-scoped settings only. No modifications to BlindStats or RandomPlayables from this chat.

---

# 2026-12-03 — LIVE preparation / alpha.4 release candidate (historical; superseded by Dec 4 closeout)

**Baseline:** `5994aa3` on development; accepted hosted TEST remains closed. User authorized preparation only, not funding, payment, provisioning or publication. Preserve BlindStats, RandomPlayables, existing Supabase integration and TEST Vercel/Neon projects.

**Stripe evidence:** connected integration confirmed exact Mightymetrika LIVE account `acct_1R72guAS9QZRyQE2`, US, transfers active, charges/payouts enabled, details submitted, no currently/past due requirements, no disabled reason, available USD $0. Stripe Dashboard assistant confirmed company-funded independent contributor payments supported in principle, but could not verify account-specific top-up approval. User verified correct LIVE Connect profile, Express and Stripe-hosted onboarding, platform liability acknowledgement completed Nov 23, and Payments balance Add funds amount entry explicitly described as usable for Connect transfers. No restriction visible; no funds added. This is preliminary evidence, not formal approval or successful top-up. Actual eligibility, genuine recipient/contribution, funding and authorizations remain open. Use exact account-specific links; PowerShell first, Stripe Developer panel second, screenshots third. Do not change default CLI credentials.

**Candidate changes:** new hosted LIVE observation-only adapter with separate secrets/credentials, raw signed LIVE bytes, frozen approval/payer/recipient, durable attempt and existing provider reads; additive 015 migration permits dedicated webhook observation inserts, not attempts; LIVE execution guard refuses webhook login before preflight. Existing TEST adapter unchanged. Packaging checks extended for 012–015 and server/readiness exports; public install guide included. See `docs/HOSTED_LIVE_WEBHOOK.md`. `LIVE_EXECUTION_RELEASED=false` remains unchanged.

**Validation:** source-only patch, not deployed or accepted. Container Node 22 (project requires 24), npm dependency installation unavailable; workstation must run full check and independent package smoke using dedicated local TEST database. Verify real LIVE permissions and fail-closed deployment before execution. No new external infrastructure, account changes, funds, payment, commits to remote or publication performed. Keep alpha.4 candidate version pending remote release inventory check.

---

# 2026-12-03 — Hosted TEST signed webhook and duplicate reconciliation ACCEPTED

**Scope and baseline:** Hosted TEST reference acceptance complete. Deployed Git archive `8b5363e` (documentation-only Neon provisioning closeout over application source `10b2127`); 190/190 local tests in 28 files, lint and build previously accepted, and both Vercel builds passed. No new application code, dependencies, migrations, payment executions, funding, or LIVE activation. Main, published alpha.3, existing Supabase read-only integration, BlindStats and RandomPlayables unchanged. This is acceptance of the exact historical sandbox pilot, not a reusable LIVE deployment or authorization for real money movement.

**Deployment:** Vercel Pro team `blindstats`, separate project `openpayables-hosted-test` (`prj_rHIUp7HgObYn2XtfG4CJtkowVkYG`); stable URL https://openpayables-hosted-test.vercel.app; configured deployment `dpl_7kmRLur92RHrX4VF61j52hagB6Pa` / https://openpayables-hosted-test-ki22302u7-blindstats.vercel.app; iad1. Deployment from isolated committed archive, no Git integration. The project uses its own Production environment for TEST-only operation, not Stripe LIVE. Initial unconfigured GET 405 / POST 503 on both routes; configured GET 405 / unsigned POST 400 on both routes. Node 26.x selected by Vercel (local Node 24.19.0); broad engines range and nonblocking npm/CLI warnings remain; no dependency or runtime pinning changes in this closeout.

**Stripe and database configuration:** Exact OpenPayables Development sandbox `acct_1Ucqb8PGvHvd36JR`, recipient `acct_1Ucr1LA9lZlrd52M`; dedicated `rk_test_` credential with Accounts and Transfers read, Balance read in both scopes (including balance transactions), Payouts read in connected accounts only; no write access. Verified original paid trace through read API. Separate TEST snapshot destinations `/api/stripe-sandbox-platform` (`we_1Uie38PGvHvd36JRb2IJICRw`, transfer.created/updated/reversed/canceled) and `/api/stripe-sandbox-connected` (`we_1UieIePGvHvd36JRhQbZpnHS`, payout.created/updated/paid/failed/canceled/reconciliation_completed), API `2026-11-18.endive`, independent signing secrets. Exactly ten Vercel variables in the dedicated project (four secrets, six config values). Full-access TEST key used locally only for destination registration/redelivery, not deployed. Restricted Neon password rotated privately; actual TLS login and application guard passed. Database `openpayables_test`, login `openpayables_test_webhook`, 14 migrations; original import role disabled. Do not rerun setup or reset the ledger; use targeted credential rotation only if necessary.

**Genuine delivery and repeat evidence:** Stripe CLI 1.55.14 accepted both historical event resends to newly registered destinations, and accepted both repeat resends. Vercel runtime logs (Pacific, Dec 3): `SIGNED TEST platform evt_1UfSLGPGvHvd36JRfP4HtrV8: reconciled` at 10:07:59.904 and 10:42:13.723; `SIGNED TEST connected evt_1UfUDUA9lZlrd52M3kxz8NWN: reconciled` at 10:08:00.503 and 10:42:14.767. These are actual signed Stripe events, not generated fixtures. Source returns 200 after successful reconciliation; runtime log output does not independently show the HTTP response status or Stripe delivery receipt. Functional reconciliation and duplicate handling accepted from logs plus independent persisted ledger evidence, not a claim of separately observed provider HTTP ACKs. Negative cases beyond hosted GET/unconfigured/unsigned checks rely on the previously accepted local adapter tests (wrong scope/mode/signature, oversized payload, retryable processing error); no hosted DB outage deliberately induced.

**Independent Neon post-repeat verification:** Exactly one approval, one attempt, one transfer observation and one payout observation. Approval `f51fe796-ab32-46bf-8ffa-bbe286aeaeec`; original attempt `2026-11-24 22:37:38.262466+00`, actor `openpayables`, idempotency key `openpayables-pilot-f51fe796-ab32-46bf-8ffa-bbe286aeaeec`, execution reference `SANDBOX_EXECUTION_ONLY`; original unreversed transfer `tr_1UfSLFPGvHvd36JRCLcxdThZ`, observation `2026-11-24 22:37:39.301495+00`, actor `openpayables`. Single exact paid payout `po_1UfU8dA9lZlrd52M6JtVAaAc`, destination payment `py_1UfSLFA9lZlrd52M4lv4mJLt`, balance transaction `txn_1UfSLGA9lZlrd52MJ5HNxBf1`, net and payout 500 cents each, status paid, observer `openpayables_test_webhook`, timestamp `2026-12-03 18:08:00.4837+00` (initial query returned milliseconds `18:08:00.483Z`). Repeat delivery did not add a record or replace the original observation at the previously observed precision. This supports `stripe_reported_paid`, not independent verification of bank receipt (`bankPayoutVerified=false`). No new money movement.

**Account isolation:** Shared Stripe CLI displayed the BlindStats sandbox banner (`acct_1UiRw5DhKReV3uLf`) even with a temporarily supplied OpenPayables TEST key. Explicit GET `/v1/account` and `/v1/balance` verified the OpenPayables sandbox and TEST mode; exact original event IDs and destination IDs and hosted ledger demonstrate correct OpenPayables delivery. Do not trust the CLI default profile/banner. Use project-specific credentials, explicit account/mode checks and exact resources; restore process environment, avoid persistent global changes. BlindStats Billing has its own Stripe account/sandbox under Mightymetrika LLC, separate from OpenPayables Connect; no cross-account automatic funding or shared application secrets.

**Next:** After documentation-only commit/push, hosted sandbox milestone is closed. Do not repeat provisioning, regenerate events through new transfers, publish alpha.4, or enable LIVE automatically. Any next release or LIVE pilot is a separate bounded decision with explicit authorization and remaining LIVE safeguards. Preserve the dedicated TEST reference and operator-owned architecture; `docs/HOSTED_SANDBOX_WEBHOOK.md` records the accepted reference and limitations.

---

# 2026-12-02 — Hosted TEST database and historical import ACCEPTED (HTTPS deployment OPEN)

**Accepted source:** `10b2127` on clean synchronized development, 190/190 tests in 28 files, lint and build passed on November 26. No source changes or migrations since that checkpoint. The following is infrastructure acceptance only, not LIVE or signed HTTPS acceptance.

**Neon:** Dedicated operator-owned Free TEST project `openpayables-hosted-test` (`blue-frost-92220313`, organization `org-snowy-glitter-23003449`, AWS us-east-1, PostgreSQL 17.12, branch `production` / `br-dark-dew-bbt1oibg`, direct endpoint `ep-shiny-meadow-bb5kswoj.c-15.us-east-1.aws.neon.tech`). CLI 9.12.0 authenticated; ChatGPT Neon integration and skills accessible. Existing default `neondb` retained. Dedicated `openpayables_test` created and owned by `neondb_owner` for offline administration. Applied exact existing 001–014 migrations; independent Neon query confirmed all 14. Client TLS 1.3, certificate and hostname verified; `pg_stat_ssl` at the backend is not the client TLS test. No administrator credential in Vercel or Git. No new local agent configuration needed.

**Restricted runtime:** SQL-created `openpayables_test_webhook`, successful actual login, TLS 1.3, application hosted database guard PASS. Independent inspection confirmed no elevated flags or role memberships, SELECT only on the four pilot tables, INSERT only on transfer/payout observation tables, no other application-table privileges. No approval or attempt writes. Operator retains the generated URL privately in the active PowerShell process (`OPENPAYABLES_HOSTED_SANDBOX_DATABASE_URL`, no URL query options); if lost, reset only this restricted login securely. Do not recreate or rerun provisioning.

**Historical import:** Operator reported `ORIGINAL LOCAL SANDBOX EVIDENCE VERIFIED (READ ONLY)`, `SELECTIVE HISTORICAL COPY VERIFIED AND COMMITTED`, `TEMPORARY IMPORT LOGIN DISABLED; EXPLICIT GRANTS REVOKED`, and `HOSTED SANDBOX HISTORICAL IMPORT ACCEPTED`. Imported exact original synthetic prerequisite rows, approval `f51fe796-ab32-46bf-8ffa-bbe286aeaeec`, one attempt at `2026-11-24T22:37:38.262466+00:00` by `openpayables` with original idempotency key and execution reference `SANDBOX_EXECUTION_ONLY`, one unreversed transfer `tr_1UfSLFPGvHvd36JRCLcxdThZ` observed `2026-11-24T22:37:39.301495+00:00` by `openpayables`. Independent Neon queries confirmed exactly one attempt and one transfer observation, zero payout observations, disabled import role `openpayables` and zero residual explicit application-table grants, 14 migrations. Hosted status `transfer_observed`, `payout_not_traced`, no traces, `bankPayoutVerified=false`; local original ledger remains paid. Hosted ledger is a selective acceptance copy, not an independent payment execution. No new transfer, payout, approval or funding. Existing hosted alpha.3 Supabase, BlindStats, RandomPlayables, main and published release untouched.

**Next:** Dedicated TEST-only Vercel project, deploy accepted source, verify fail-closed behavior before supplying credentials, restrict TEST Stripe key to required reads and separately configure genuine platform/connected endpoint secrets. Exact connected event `evt_1UfUDUA9lZlrd52M3kxz8NWN`, recipient `acct_1Ucr1LA9lZlrd52M`, payout `po_1UfU8dA9lZlrd52M6JtVAaAc`; check historical redelivery support, actual signature/HTTP/log evidence and one exact paid trace after duplicate delivery. No new payment to generate events. LIVE execution and actual connected HTTPS acceptance remain OPEN. See `docs/HOSTED_SANDBOX_WEBHOOK.md`. Record the documentation-only commit when synchronized.

---

# 2026-11-26 — Hosted TEST webhook adapter local validation (deployment still OPEN)

**Verified local checks:** Candidate applied on `13f4c4f` (recovered connected payout events documentation; source baseline `bad6c19`). Operator output reports 28/28 test files, 190/190 tests (including all nine new adapter tests), ESLint, package TypeScript build and Vercel route type checking passed. Exact 14-file staged scope and whitespace check passed. Node 24-or-newer prerequisite passed. Existing 14 migrations and runtime dependencies unchanged. No hosted resources or money movement.

**Commit gate:** The first validation run deferred the local sandbox ledger recheck because the TEST key was not loaded. Apply this handoff update and commit the candidate only after the supplied status-only acceptance block confirms the exact original approval, durable attempt, unreversed transfer and one paid payout trace, with `stripe_reported_paid` and `bankPayoutVerified=false`. No new approval, transfer, payout or ledger reset. Record the resulting clean synchronized development commit when reported.

**Next:** Provision an isolated hosted TEST PostgreSQL database and least-privilege webhook login; review and implement selective historical pilot import (no new execution), then create a dedicated TEST Vercel reference deployment and attempt genuine Stripe-signed connected event delivery and duplicate acceptance. Existing alpha.3 hosted development, published package, main, BlindStats and RandomPlayables untouched. LIVE execution locked; no hosted acceptance or provider delivery claimed. See `docs/HOSTED_SANDBOX_WEBHOOK.md`.

---

# 2026-11-26 — TEST webhook reference deployment candidate (LOCAL VALIDATION PENDING)

**Baseline:** `bad6c19` financial closeout plus the recovered connected-event handoff below (included in this patch if the earlier handoff-only patch was not yet applied). Existing source `091f799`, prior 181/181 tests and 14 migrations. Architecture decision: keep OpenPayables hosting-independent; support integrated application routes, standalone serverless/hosted reference and on-demand CLI. Do not purchase a VPS merely to receive webhooks. RandomPayables used the integrated Next.js/Vercel pattern; do not copy its payment semantics.

**Candidate:** shared TEST signature/dispatch handler used by local CLI and standard Web Request/Response adapter; server-only package export `openpayables/server`; Vercel TEST-only platform and connected functions, separate secrets and restricted TEST key, exact pilot identity, bounded TLS-verifying PostgreSQL connections and hosted database privilege guard. Existing LIVE entry points and guards unchanged. No schema migration, new runtime dependencies, payment execution route, hosted resource, or money movement. `docs/HOSTED_SANDBOX_WEBHOOK.md` documents the reference and acceptance. Direct Node 22 transport smoke passed with synthetic signed fixtures (not provider delivery); full dependency-based checks unavailable in the authoring environment. Candidate requires local `npm run check` on Node 24 and deployment verification; no hosted acceptance claimed. Prior alpha.3, main, BlindStats and RandomPlayables unchanged.

**Next:** After local validation and clean synchronized commit, provision an isolated hosted PostgreSQL database named `openpayables_test` with dedicated non-admin login `openpayables_test_webhook` and limited append-only observation grants. Implement reviewed selective import of the original synthetic approval/attempt/transfer with exact historical identity; never reset the existing local ledger or create a new payment. Configure a separate TEST Vercel project with restricted TEST Stripe read key and endpoint-specific secrets. Check real Stripe event redelivery availability, verify actual signed connected `payout.paid` event `evt_1UfUDUA9lZlrd52M3kxz8NWN` and exact payout trace, then duplicate-delivery safety. LIVE locked; actual signed connected delivery and remaining pre-LIVE gates still outstanding.

---

# 2026-11-26 — Genuine connected-account sandbox payout events recovered (delivery still OPEN)

**Accepted starting checkpoint:** `bad6c19`, clean synchronized development. Source `091f799`; 181/181 tests, lint/build, 14 local migrations previously passed. Sandbox financial lifecycle and offline payout recovery accepted; LIVE execution locked. No changes to source, schema, hosted databases, published alpha.3, main or BlindStats.

**Read-only Stripe evidence:** Exact OpenPayables Development TEST payer `acct_1Ucqb8PGvHvd36JR` verified via account and balance GETs. Platform-scoped event queries returned no matches; recipient-scoped (`Stripe-Account: acct_1Ucr1LA9lZlrd52M`) event queries returned exactly one each for the original payout `po_1UfU8dA9lZlrd52M6JtVAaAc`. All four events had the exact connected-account ID, `livemode=false`, API version `2026-10-28.endive`, and reconciliation status `completed`:

- `payout.created`: `evt_1UfU8eA9lZlrd52MH9gm0rqd`, in_transit.
- `payout.reconciliation_completed`: `evt_1UfU8eA9lZlrd52MqCy9wjGe`, in_transit.
- `payout.updated`: `evt_1UfUDUA9lZlrd52M7yU3gzxe`, paid.
- `payout.paid`: `evt_1UfUDUA9lZlrd52M3kxz8NWN`, paid (preferred redelivery candidate).

**Next action:** Provision an operator-owned isolated TEST HTTPS runtime before any LIVE deployment. Hosting vendor, budget and hostname not yet approved; a small Linux VPS with private PostgreSQL, non-root service, restricted TEST read credentials and TLS reverse proxy is a candidate. Do not expose the existing loopback-only sandbox runner; prepare a bounded dedicated hosted reconciliation listener with no payment execution route, distinct registered endpoint signing secret, restricted DB privileges, and verified synthetic acceptance ledger (preserve exact approval, attempt, transfer and payout evidence). Do not copy unrelated database contents or credentials. Confirm Stripe permits historical connected-account event redelivery to the newly registered TEST endpoint before attempting; manual redelivery is not guaranteed for a newly created destination. Verify exact provider-signed event, HTTP 2xx and unchanged single paid payout trace/attempt; test duplicate delivery and wrong-scope/mode/signature rejection. Historical Events API retrieval alone is not signed delivery. No new transfer or payout, no real funds, no LIVE credentials or execution unlock. Keep deployment work in OpenPayables only. Update handoff after accepted infrastructure steps.

---

# 2026-11-25 — Sandbox financial lifecycle ACCEPTED; connected delivery gate remains OPEN

**Baseline:** `d339e5f` (local and origin/development synchronized, clean tree), source `091f799`, development package `0.2.0-alpha.4`. Previously validated 181/181 tests in 27 files, ESLint and TypeScript build; 14 local migrations. No source or schema change in this closeout. Published alpha.3, main, hosted databases and BlindStats remain unchanged.

**Actual Stripe TEST financial acceptance:** On November 24 the frozen 500-cent approval `f51fe796-ab32-46bf-8ffa-bbe286aeaeec` (payer `acct_1Ucqb8PGvHvd36JR`, recipient `acct_1Ucr1LA9lZlrd52M`, top-up `tu_1UcuKEPGvHvd36JRmBSy8HJf`) produced exactly one durable attempt at `2026-11-24T14:37:38.262466-08:00` and transfer `tr_1UfSLFPGvHvd36JRCLcxdThZ` observed at `2026-11-24T14:37:39.301495-08:00`, zero reversed cents. Signed platform `transfer.created` event `evt_1UfSLGPGvHvd36JRfP4HtrV8` was forwarded and reconciled with HTTP 200. On November 25 the original environment and ledger were restored after both local listeners had been stopped overnight. Actual TEST GETs identified automatic standard USD bank payout `po_1UfU8dA9lZlrd52M6JtVAaAc`, status `paid`, reconciliation `completed`, livemode false, amount 500 cents. Its payout-only balance-transaction list uniquely matched destination payment `py_1UfSLFA9lZlrd52M4lv4mJLt`, balance transaction `txn_1UfSLGA9lZlrd52MJ5HNxBf1`, amount/net 500, fee 0, available, type payment. The earlier $8 payout was excluded. No new Stripe transfer or payout was initiated.

**Application recovery accepted:** `node --import tsx src/cli/sandbox-pilot.ts payout po_1UfU8dA9lZlrd52M6JtVAaAc` succeeded against the actual sandbox API and persisted the unique exact trace. A separate `status` read showed unchanged original attempt, transfer and reversal state; exactly one trace with the above IDs, `netCents=500`, `payoutCents=500`, `status=paid`, `state=transfer_observed`, `payoutState=stripe_reported_paid`, `bankPayoutVerified=false`. All operator assertions passed (`SANDBOX PAYOUT RECONCILIATION ACCEPTED`). Provider-reported simulated paid status is not independent confirmation of bank receipt. Preserve the local TEST ledger; do not execute, prepare, reset, or manually create another payout.

**Acceptance scope / outstanding release gate:** The documented sandbox runner procedure allows signed payout delivery OR explicit `payout po_ID` reconciliation. Financial lifecycle and offline recovery are accepted. The prior handoff set an additional actual signed connected-account delivery criterion. This is NOT demonstrated: local listeners were offline at payout time. Existing signed-event routing tests and actual signed platform delivery do not prove actual connected delivery. Carry this criterion forward as an explicit pre-LIVE release blocker, not a pass or waiver. Prefer re-delivery of the existing genuine sandbox event to a dedicated TEST HTTPS connected-event endpoint once provisioned, if Stripe supports redelivery for that event and endpoint. Check event availability and endpoint scope before doing so; never expose the loopback-only sandbox runner publicly or generate another payment just for this evidence. A GET of the event, synthetic signature or fabricated event is not actual provider-signed delivery. If redelivery is unavailable, keep the gate open and establish a safe TEST-only alternative. Capture exact event ID, recipient/payout identity, successful signature verification, HTTP response and unchanged one-trace ledger. See `docs/FIRST_PAYOUT_SANDBOX_ACCEPTANCE.md`.

**Next work:** Dedicated operator-owned deployment and TEST HTTPS delivery validation, isolated LIVE database/login and separately scoped credentials/secrets, real recipient identity/consent and compliance, verified funding and explicit release/one-payment authorization. LIVE execution CLI remains locked; no LIVE transfer authorized. Do not migrate hosted alpha.3 development or change BlindStats in this repo. Preserve `main` and published release until separately authorized. Record the documentation-only closeout commit on development when applied. No new code required for the accepted financial lifecycle.

---

# 2026-11-24 — Recipient TEST balance verified (NEXT: AUTOMATIC PAYOUT TRACE; NO NEW TRANSFER)

**Accepted checkpoint:** `9b45e6f` on clean synchronized `development` records successful sandbox transfer and signed platform webhook acceptance. Source remains `091f799` (181/181 tests in 27 files, lint/build passed); subsequent commits are documentation-only. Published alpha.3, hosted databases, LIVE gate and BlindStats unchanged.

**Additional actual Stripe GET evidence, November 24:** Exact unreversed 500-cent USD transfer `tr_1UfSLFPGvHvd36JRCLcxdThZ` verified in TEST under payer `acct_1Ucqb8PGvHvd36JR`; destination payment `py_1UfSLFA9lZlrd52M4lv4mJLt` on recipient `acct_1Ucr1LA9lZlrd52M`. Its balance transaction `txn_1UfSLGA9lZlrd52MJ5HNxBf1` is type `payment`, gross/net 500 cents USD, status `available`, available_on 2026-11-24 22:37:38 UTC (14:37:38 PST). Recipient balance GET: USD 500 cents available, 0 pending, livemode false. Recipient payouts enabled, daily automatic schedule, configured delay_days=2; the exact payment is already available despite that setting. Earlier payout inspection returned only historical $8 payout `po_1UcwfcA9lZlrd52MfOcyWloA`, with zero matches for the new destination payment. Latest ledger state `transfer_observed`, `payout_not_traced`, empty traces, `bankPayoutVerified: false`. No new payout ID or connected-account event has yet been demonstrated. No exact payout processing time can be inferred.

**Safe pause/resume:** No code change or further transfer is indicated. Do not run prepare/execute again, reset the TEST ledger, create a manual payout or change payout schedule. Preserve local `openpayables_test` and existing approval `f51fe796-ab32-46bf-8ffa-bbe286aeaeec`. Leave both TEST webhook windows running if practical; if stopped, restore the verified TEST credential/configuration and matching signing secret using the historical listener setup below, without re-executing. Inspect new forwarding/server logs and run `node --import tsx src/cli/sandbox-pilot.ts status` in the original repo session. If payout is not traced, list payouts under the exact recipient using TEST-scoped GETs and inspect completed automatic standard USD bank payouts using payout-only balance-transaction queries, matching the exact destination-payment source. For a unique matched payout, use `node --import tsx src/cli/sandbox-pilot.ts payout po_ID` with its actual ID, then inspect status. If signed connected delivery was missed, read-only payout reconciliation can recover ledger evidence but cannot by itself demonstrate signed connected webhook acceptance. Record the actual signed connected event and its successful processing separately. Close sandbox acceptance only once the exact new payout membership, provider paid status and signed connected-account acceptance are verified. No LIVE execution or real funds authorized.

---

# 2026-11-24 — Actual sandbox transfer and signed platform webhook accepted (NEXT: AUTOMATIC PAYOUT TRACE)

**Accepted source and documentation:** `091f799` contains the verified indexed Accounts v2 compatibility fix (181/181 tests, 27 files, lint/build passed). Documentation-only checkpoint `0e226db` was committed and pushed on clean synchronized `development`. No schema or hosted database changes, no BlindStats changes, no LIVE transfer authorization. Development version `0.2.0-alpha.4`; published alpha.3 unchanged.

**Actual TEST execution, 14:37 Pacific:** The existing 500 USD cent `pilot_test` approval `f51fe796-ab32-46bf-8ffa-bbe286aeaeec` was executed once through the corrected guarded lifecycle on local `openpayables_test`. Payer `acct_1Ucqb8PGvHvd36JR`, recipient `acct_1Ucr1LA9lZlrd52M`, top-up `tu_1UcuKEPGvHvd36JRmBSy8HJf`. Durable attempt recorded at `2026-11-24T14:37:38.262466-08:00`, idempotency key `openpayables-pilot-f51fe796-ab32-46bf-8ffa-bbe286aeaeec`, execution reference `SANDBOX_EXECUTION_ONLY`. Observed Stripe transfer `tr_1UfSLFPGvHvd36JRCLcxdThZ` at `2026-11-24T14:37:39.301495-08:00`, zero reversed cents. Ledger state `transfer_observed`. Signed platform `transfer.created` event `evt_1UfSLGPGvHvd36JRfP4HtrV8` forwarded by actual Stripe CLI at 14:37:39; HTTP 200 at 14:37:40; OpenPayables logged `SIGNED TEST platform evt_1UfSLGPGvHvd36JRfP4HtrV8: reconciled`. This demonstrates actual transfer execution, durable observation and signed platform delivery/processing; connected payout delivery remains unverified. No real money moved.

**Latest observed payout status:** `payout_not_traced`, empty traces, `bankPayoutVerified: false`. Do not reset or execute this approval again. Leave the existing sandbox webhook server and Stripe forwarding listener running during payout acceptance. Their setup is described in the prior checkpoint below (historical, not current execution instructions). From the original session inspect `node --import tsx src/cli/sandbox-pilot.ts status`; verify the exact transfer and sandbox identity. Use GET `/v1/transfers/tr_1UfSLFPGvHvd36JRCLcxdThZ` for its destination-payment ID; list connected-account payouts and, for completed automatic standard USD bank payouts, GET `/v1/balance_transactions?payout=po_ID&limit=100` under the exact recipient account. Match the exact destination-payment source, never amount alone. If a unique exact membership is found, run `node --import tsx src/cli/sandbox-pilot.ts payout po_ID` and inspect `status`; the runner independently validates and records the trace. No manual payout, new transfer, new approval or ledger reset. If the automatic payout is not yet available, preserve this checkpoint and resume read-only inspection later. Earlier $8 payout is separate evidence, not this transfer's payout. Record actual signed connected events and exact payout evidence before closing acceptance. Stripe paid status is not independent bank receipt.

**Remaining gates:** automatic payout membership and connected signed webhook acceptance, dedicated LIVE deployment/HTTPS and credentials, operator compliance/funding and recipient identity/consent, explicit release and execution authorization, independently confirmed actual bank receipt. LIVE execution stays locked. No secrets in handoff, logs or repository. Keep all changes inside OpenPayables.

---

# 2026-11-24 — Accounts v2 compatibility accepted (NEXT: EXECUTE EXISTING SANDBOX APPROVAL)

**Accepted source checkpoint:** `091f799` on `development`, pushed and synchronized with `origin/development`, clean working tree. Shared TEST/LIVE transfer provider now uses `include%5B0%5D=configuration.recipient`. Actual Stripe sandbox GET succeeded with recipient transfers capability `active`; Windows acceptance confirmed 181/181 tests in 27 files, ESLint, TypeScript build, exact five-file staged scope and Git whitespace checks. No schema change. Development version remains `0.2.0-alpha.4`; published alpha.3, hosted databases and BlindStats unchanged.

**Preserved approval:** `f51fe796-ab32-46bf-8ffa-bbe286aeaeec`, mode `pilot_test`, 500 USD cents, dedicated local loopback `openpayables_test`. Payer `acct_1Ucqb8PGvHvd36JR`, recipient `acct_1Ucr1LA9lZlrd52M`, existing TEST top-up `tu_1UcuKEPGvHvd36JRmBSy8HJf`. The first execution stopped before durable attempt creation on the malformed Accounts v2 GET (HTTP 400, `invalid_fields`); diagnostic confirmed `approved_not_attempted`, null attempt and observation, no payout trace. Corrected GET and full Windows checks passed; the post-check confirmed the same approval remained unattempted. No transfer has been demonstrated for this approval. Do not recreate approval, reset the ledger or retry an uncertain POST.

**Operational setup:** Stripe CLI v1.55.14 installed at `$HOME\Tools\stripe` via official GitHub release; TEST authentication verified through account and balance GETs. CLI uses process-scoped `STRIPE_API_KEY` from the TEST credential, not LIVE. `stripe listen --print-secret` obtained the signing secret, stored in process-scoped `OPENPAYABLES_SANDBOX_WEBHOOK_SECRET`; do not log either secret. Forwarding requires explicit `--events` (transfer.created, transfer.updated, transfer.reversed, payout.created, payout.updated, payout.paid, payout.failed, payout.canceled, payout.reconciliation_completed). In PowerShell 5.1 use `ErrorActionPreference = "Continue"` in the native CLI stderr-merging listener block and redact signing secrets. Stripe CLI reported Ready and signing-secret match; snapshot API version `2026-10-28.endive`, direct provider API `2026-11-18.endive`. Local OpenPayables server restarted successfully on corrected source at `127.0.0.1:8789`; routes `/stripe/sandbox/platform` and `/stripe/sandbox/connected`. Actual signed event processing still unverified. Keep forwarding and server running and recheck readiness before executing.

**Next action:** From original OpenPayables PowerShell session, verify source checkpoint (or documentation-only descendant), clean tree, local TEST database, TEST credential, listener readiness and exact frozen approval with null attempt. Run `node --import tsx src/cli/sandbox-pilot.ts execute f51fe796-ab32-46bf-8ffa-bbe286aeaeec YES_EXECUTE_ONE_TEST_TRANSFER` once. On any failure, inspect `status` first; do not resend if attempt exists or outcome is uncertain. Record actual transfer ID, signed event IDs/HTTP delivery and ledger observations. Reconcile exact automatic payout via connected signed events or `payout po_ID`; distinguish provider-reported paid status from independent bank receipt. Earlier $8 TEST payout established API compatibility, not this new $5 payment's lifecycle. LIVE execution remains locked; no real money movement, LIVE deployment, funding or recipient authorization yet. Keep all work in OpenPayables and update this handoff with observed outcomes before closing the milestone.

---

# 2026-11-24 — Operational sandbox pilot runner (WINDOWS ACCEPTED; COMMITTED 8f07d36)

**Accepted baseline:** `5579736` on clean synchronized `development`, 176/176 tests in 26 files; lint/build and exact staged scope passed. Actual Stripe sandbox automatic $8 transfer-to-payout membership verified; combined `payout` + `source` API filter incompatibility corrected. Published alpha.3 and BlindStats unchanged.

**Candidate:** Add explicit TEST-only provider entry points sharing the pilot HTTP evidence parsers and durable approval/attempt/payout ledgers; the known sandbox payer capability exception is accepted only in `pilot_test`. Sandbox runner requires local loopback `openpayables_test`, a TEST credential, explicit payer/recipient/receipt IDs, one synthetic contributor and fixed 500-cent approval. Separate exact UUID/confirmation required for one simulated transfer; read-only reconciliation only after an attempt. The loopback sandbox webhook listener uses the shared signature parser and reconciliation routing with a TEST-only mode check. LIVE key, account, eligibility and database requirements remain; LIVE execution CLI stays locked. No schema change or hosted deployment. Five new unit tests expected (181/181 in 27 files after Windows acceptance). See `docs/FIRST_PAYOUT_SANDBOX_ACCEPTANCE.md`.

**Next:** validate patch; prepare the frozen sandbox approval with existing $5 succeeded receipt; verify Stripe CLI sandbox listener and signing secret; execute once and inspect actual signed delivery, transfer and subsequent automatic payout trace. Do not retry an uncertain transfer, manufacture evidence or weaken LIVE guards. No real money moved. No code work in BlindStats.

---

# 2026-11-24 — Sandbox payout API compatibility correction (WINDOWS ACCEPTED; COMMITTED 5579736)

**Accepted baseline:** `68e67e1`, clean synchronized `development`; 175/175 tests in 26 files, lint/build and staged-scope checks passed. Version `0.2.0-alpha.4` remains unpublished; alpha.3 release unchanged.

**Actual sandbox evidence:** The exact OpenPayables Development TEST payer and prior 800-cent unreversed transfer were verified. Its recipient had a standard automatic USD bank payout marked paid with completed reconciliation. Stripe rejected the combined `payout` + `source` filter with HTTP 400. A payout-only balance-transaction query returned the negative payout debit and exactly one 800-cent destination-payment transaction (zero fee, available), no additional pages. Exact membership was established by ID, not amount. This is genuine sandbox API evidence, not a real bank payment or full acceptance of the new provider/ledger path.

**Candidate:** Correct `live-payout.ts` to query by payout only and filter exact source locally; test mixed transactions, same-amount unrelated sources, malformed matching rows, duplicate matches and incomplete pages. Retain strict LIVE credential/mode/account checks and the one-page fail-closed pilot limit. No schema change, no transfer execution unlock, no hosted migration or LIVE request. Expected 176 tests in 26 files. Next: accept and commit this focused fix, then run remaining end-to-end sandbox execution and signed webhook acceptance. Do not repeat the already verified manual GET inspection unnecessarily. Keep BlindStats out of scope.

**Windows acceptance:** 176/176 tests in 26 files, lint/build, 4-file scope and whitespace checks passed. Committed/pushed `5579736`; clean synchronized development.

---

# 2026-11-24 — First-payout signed webhook and payout trace (WINDOWS ACCEPTED; COMMITTED 68e67e1)

**Accepted baseline:** `06e4672` on clean synchronized `development`, 167/167 tests in 25 files, lint/build and staged-scope/whitespace checks passed. Version `0.2.0-alpha.4`; published alpha.3 TEST-only preview and BlindStats remain unchanged. Mightymetrika Connect approval and Payments-balance funding option established; actual top-up, recipient and payment not demonstrated.

**Candidate:** Migration 014 records immutable standard automatic bank-payout evidence, using the frozen payer/recipient, transfer destination payment and exact Stripe balance-transaction membership. Provider GET-only reads distinguish gross transfer, recipient net and aggregate payout total. Paid is provider-reported status, not independent proof of bank receipt. Failures and reversals are sticky; a second matched payout requires incident review. Separate signed LIVE platform/connected snapshot webhook endpoints route to authoritative GET-only reconciliation; bounded raw body, separate secrets, timestamp checks, exact account scope and idempotent append-only observations. Dedicated loopback listener; HTTPS ingress, permission configuration and actual webhook delivery are operational acceptance tasks. No LIVE CLI unlock, no hosted database migration, no Stripe requests or actual money movement. See `docs/FIRST_PAYOUT_PAYOUT_RECONCILIATION.md`.

**Windows acceptance:** 175/175 tests in 26 files, lint/build, exact 19-file scope and whitespace checks passed. Committed and pushed `68e67e1` on `development`, synchronized and clean. No real payments. Operational sandbox inspection subsequently identified the combined-filter incompatibility; see latest entry. Remaining requirements include signed event delivery/retries, full sandbox execution, and dedicated LIVE DB/login/HTTPS deployment. Confirm business/legal/tax approvals and recipient identity/consent; independently confirm bank receipt before closing the real pilot. Keep real transfer gate locked until the acceptance/release review. No extra dashboards or BlindStats changes.

---

# 2026-11-24 — First-payout transfer and reconciliation (WINDOWS ACCEPTED; COMMITTED 06e4672)

**Accepted baseline:** `fc646ef` on `development`, clean and synchronized. Package development version `0.2.0-alpha.4`; published `v0.2.0-alpha.3` remains unchanged. 157/157 tests (23 files), ESLint, TypeScript build, exact staged scope and whitespace passed on Windows. Mightymetrika LIVE Connect onboarding and Payments-balance top-up option established; actual funding and real recipient not yet verified. No LIVE money movement.

**Candidate:** Migration 013 adds a single immutable attempt per pilot approval, deterministic Stripe idempotency key, separately attested execution reference, and append-only transfer/reversal observations. The trusted internal execution path rechecks the frozen payer, recipient, USD amount, receipt and balance; requires current v2 recipient transfer capability and a fresh one-use preflight. It inserts and commits the attempt before the one POST. An ambiguous outcome, response mismatch or persistence failure never authorizes a resend. Read-only reconciliation requires exact transfer ID, payer, metadata, transfer group, amount/currency/destination and LIVE mode. Recorded reversals are not erased by stale observations. Provider-mode and DB guards separate synthetic TEST from LIVE. The CLI's LIVE execution release gate is hard-disabled; do not configure write keys or bypass the gate. See `docs/FIRST_PAYOUT_TRANSFER.md`.

**Windows acceptance:** 167/167 tests in 25 files, ESLint, TypeScript build, exact 15-file staged scope and Git whitespace checks passed. Committed and pushed `06e4672` on `development`, synchronized and clean. No real payment or hosted migration. See newest entry for next actions.

---

# 2026-11-24 — First-payout isolated funding and approval (WINDOWS ACCEPTED; COMMITTED fc646ef)

**Accepted baseline:** `18ddcff` on `development`, synchronized with origin and clean at the 2026-11-23 close. `0.2.0-alpha.4` development version; published prerelease remains `v0.2.0-alpha.3`. User-verified `npm run check`: **151/151 tests in 22 files**, ESLint and TypeScript build passed, staged scope and Git whitespace checks passed. The nine-file readiness patch was committed and pushed. No LIVE Stripe request or money movement was performed. Mightymetrika's Connect onboarding and Payments balance funding option were established in the Dashboard; actual funding remains unverified.

**Current candidate:** Add migration 012 and an isolated, append-only first-payout approval ledger with a separate CLI; use provider-read funding evidence, immutable receipt/recipient/amount/credit snapshot, authenticated dedicated DB login, one approval per payer and a conservative 2,500-cent cap. Exactly one positive-credit contributor is required; do not manufacture or suppress credits. Existing TEST tables and transfer code are unchanged. No LIVE DB provision, key creation, contributor account creation, top-up, transfer, or webhook work has been performed. See `docs/FIRST_PAYOUT_APPROVAL.md`.

**Windows acceptance:** User verified 157/157 tests in 23 files, ESLint, TypeScript build, exact 14-file staged scope and whitespace checks. Committed and pushed `fc646ef` on `development`; local HEAD equals origin/development and working tree clean. No LIVE money moved. This checkpoint is closed; see the newest entry for next steps.

---

# 2026-11-23 — First-payout LIVE readiness checkpoint (WINDOWS ACCEPTED; COMMITTED 18ddcff)

This checkpoint starts from the user-verified clean `development` commit `0e4b150` and published, **unchanged** `v0.2.0-alpha.3` GitHub prerelease. Mightymetrika LLC's LIVE Stripe account is active, Connect platform onboarding and identity verification have been completed, an email says it can create LIVE connected accounts and charges, and the Dashboard shows the Payments balance top-up option; **this is not proof that a real payout is authorized or funded**. We have not moved LIVE money or created a LIVE contributor. BlindStats has implemented the hosted READ-ONLY OpenPayables alpha.3 integration and is out of scope here.

**Candidate scope:** Add `StripeLiveReadiness`, a strictly GET-only Stripe LIVE inspector; a separate `openpayables-live-readiness` CLI and `npm run live:readiness`; a short operator procedure; unit tests for wrong key/platform, LIVE response, recipient and top-up evidence, and GET-only behavior. The candidate version is `0.2.0-alpha.4` **validated and committed; not published**. The TEST finance engine remains unchanged and rejects LIVE keys. No SQL migration, Stripe write endpoint, LIVE funding ledger, transfer, payment reconciliation, new connected account, or bank payout is introduced. This is a narrow prerequisite, **not** the First-Payout Pilot complete. See `docs/FIRST_PAYOUT_LIVE_READINESS.md`.

**Historical acceptance:** Windows validated all 151 tests, ESLint, build and staged scope, then committed/pushed `18ddcff`. No further acceptance of this previous patch is required. See the newest checkpoint above for the next action.

---

# OpenPayables — Project Handoff

## Optional Supabase PostgreSQL hosting (HOSTED TEST ACCEPTED 2026-11-22; NEXT: DEVELOPMENT GIT CHECKPOINT)

**Source:** Published `v0.2.0-alpha.2` / clean development baseline `6c8f864`. At the 2026-11-22 hosted acceptance checkpoint, the additive `0.2.0-alpha.3` candidate was applied locally but **not yet committed/pushed, tagged, or released**. Subsequent Git status must be checked from Git itself. Keep public alpha.2, `main`, BlindStats code/Supabase, and Stripe LIVE untouched. The owner controls this dedicated database; unrelated adopting operators must deploy their own PostgreSQL and Stripe accounts.

**Implemented scope:** Generic PostgreSQL package and unchanged 11 migration files; unchanged `openpayables/read`; optional `OPENPAYABLES_POOL_MAX` (1–20, default 5, serverless 1), four connection-config unit tests, corrected application-read integration-test skip guard, TLS/role deployment guide, `sql/deployment/supabase_roles.sql` and `scripts/supabase-hosted-smoke.mjs`. No new Supabase Auth, central API, financial business logic, Stripe calls or hosted multi-tenant layer.

**Windows LOCAL acceptance (user-verified):** `npm run check` with the dedicated local test database passed **139/139 tests in 21 files** (unit plus real PostgreSQL), ESLint and TypeScript build. `git diff --check` returned exit 0; CRLF notices are informational. Baseline remained `6c8f864` on `development` and candidate files were not committed.

**Supabase HOSTED acceptance (user-verified 2026-11-22):** User created dedicated `openpayables-mightymetrika-dev` Supabase development project (ref `aadqozgamybbksrvoivu`), separate from BlindStats. TLS `verify-full` session-pooler `psql` and Node preflight passed against hosted `postgres` database. Existing OpenPayables migrator successfully applied all **11** migrations (versions `001_checkpoint_a` to `011_checkpoint_c13`), confirmed through migration ledger. `sql/deployment/supabase_roles.sql` successfully committed; distinct passwords entered privately. `openpayables_operator` and `openpayables_app_ro` both authenticated through the pooler with SSL and passed operator-write/reader-only permissions; admin credentials are not used by the app.

**HOSTED synthetic TEST smoke ACCEPTED:** `node scripts/supabase-hosted-smoke.mjs` printed `SUPABASE HOSTED TEST ACCEPTANCE PASS (synthetic project=supabase-smoke-4496fd4f)` and the final acceptance marker. Operator used session pooler port 5432; reader used **transaction pooler port 6543**, confirming serverless-mode compatibility for this test. The synthetic test created two contributors (Alice 8, Bob 3 credits), a governance vote and $8/$3 **held** TEST allocations, then read them through the released reader. Project isolation/unknown-contributor rejection tested. Immutable synthetic TEST records remain in the hosted project; **do not rerun smoke gratuitously**. No Stripe API call, payout, LIVE payment, or BlindStats source/database change.

**CLOSEOUT path recorded at hosted acceptance:** (1) Apply the documentation-only hosted acceptance closeout, stage **exactly ten** intended OpenPayables paths, verify staged paths/whitespace, then commit and push `development` only; confirm clean synchronized branch. (2) Check `npm pack` output and installable package behavior before a separately approved `v0.2.0-alpha.3` GitHub TEST prerelease. (3) Hand BlindStats chat the pinned release, **reader-only** transaction-pooler/TLS configuration, `OPENPAYABLES_POOL_MAX=1`, and synthetic project/contributor mapping. BlindStats alone may change its env/Preview; retain `VERCEL_ENV=production` denial until explicitly reviewed. No `main`, Vercel Production, unrelated operators, or LIVE Stripe activation.

## Read-only host application integration (WINDOWS ACCEPTED — GIT COMMIT PENDING)

**Baseline:** Published GitHub prerelease `v0.2.0-alpha.1` points to `development` commit `95da1eb`, with `main` unchanged at `28a79a4`. This accepted **local** candidate targets package version `0.2.0-alpha.2` and adds the `openpayables/read` server-side package export, three PostgreSQL tests, an independent installed-package smoke check, and an application integration contract. No migrations, payment logic, Stripe/GitHub App behavior, web service, or BlindStats files were changed.

**Windows acceptance (2026-11-20, Pacific):** With `OPENPAYABLES_TEST_DATABASE_URL` set, `npm run check` passed **135/135 tests** (92 unit plus 43 PostgreSQL integration), ESLint and TypeScript build. The separately invoked `npm run test:integration` passed **43/43 PostgreSQL tests**, which are included in the combined 135 and must not be double-counted. `scripts/technical-preview-smoke.ps1` built and installed the package in an independent directory and printed `Installed read-only app integration PASS` and `Technical preview package smoke PASS`, including synthetic 8:3 governance and a 2,000-cent TEST revenue-pool basis with 1,455/545-cent allocation. `git diff --check` passed; LF-to-CRLF warnings were informational. No external GitHub, Stripe, bank-payout, LIVE-money, or BlindStats operations occurred. The working directory contains precisely the seven intended modified/new application-integration files, pending staging and commit; no git push was performed as of this report.

**Security and scope:** A host application must authenticate the user, explicitly authorize their OpenPayables project, and resolve any contributor identity server-side. BlindStats Study membership and Supabase capabilities are **not** OpenPayables compensation permissions. The reader exposes project overview and pending GitHub queue to authorized managers and credits/voting/TEST distributions only to mapped contributors. It performs SELECT-only reads and cannot approve, vote, move funds, call GitHub/Stripe, or access LIVE credentials. Keep PostgreSQL credentials server-only and isolate each operator's database and Stripe account.

**Next limited actions:** Stage and commit exactly seven OpenPayables files on `development`; push only after staged-file validation. Then prepare a separately versioned `v0.2.0-alpha.2` TEST-only GitHub prerelease. The existing public `v0.2.0-alpha.1` and `main` must remain unchanged. **BlindStats integration belongs exclusively to its separate development chat**: provide the integration contract and fresh BlindStats `development` source when its active multivariable work is ready; no BlindStats file modifications in this chat. Continue Stripe eligibility in parallel, but do not add payment or accounting work merely for another checkpoint.

## Self-hosted technical preview packaging (WINDOWS ACCEPTED)

**Source baseline:** `development` at `bfe29e4` (C13 accepted/pushed; `main` unchanged at `28a79a4`). This packaging increment adds `openpayables` and `openpayables-migrate` npm tarball binaries, allowlisted compiled JS/SQL packaging, documentation, and a PowerShell smoke test that installs into an independent temporary consumer directory using **only** the dedicated `openpayables_test` database. The smoke creates synthetic contribution, vote and TEST-funding records; it does not create GitHub PRs, contact Stripe, pay anyone, or enable LIVE keys.

**Windows acceptance, 2026-11-19 (US Pacific):** `npm run check` passed **92/92 unit tests**, ESLint and TypeScript build; `npm run test:integration` passed **40/40 PostgreSQL tests** (132/132 combined). The independent installed-tarball smoke test passed: the compiled CLI and migrator ran outside the source checkout, applied migrations to the test database, verified an 8:3 voting flow, and checked a 2,000-cent operator-attested revenue-pool allocation of **1,455/545 cents**. `git diff --check` passed; LF-to-CRLF warnings were informational. No external GitHub, Stripe, bank-payout or LIVE operations occurred. The technical preview is **validated for local packaging**, not yet published as a GitHub prerelease or npm package.

**Release boundary:** This packaging increment is accepted for commit on `development`; check Git history for its eventual commit ID. A separate deliberate GitHub prerelease can attach the versioned tarball with clear TEST-only limitations. Do not merge `main` or publish to npm by default. See `docs/TECHNICAL_PREVIEW_RELEASE.md`. The smoke is not an external real merged-PR end-to-end test or proof of LIVE payment eligibility.

**Fixed release path:** (1) ship self-hosted TEST technical preview; (2) observe genuine operator usability friction and adopt minimal interfaces if warranted; (3) pursue separately approved Stripe LIVE pilot with operator-owned money and clear legal/tax obligations. No more accounting checkpoints without evidence of a correctness blocker.

## Checkpoint C13 — operator revenue-pool basis (WINDOWS VALIDATED)

**Scope:** One immutable, operator-attested revenue-pool calculation feeding the existing draft/approval workflow. `distribution create-revenue` records gross receipts, fees, costs, reserves, the contributor share in basis points, a policy reference and a receipt-ledger reference. Integer-cent arithmetic uses floor rounding. `distribution show` exposes the basis. Existing prefunded `distribution create`, verified/attested TEST funding separation, approval locks, Stripe guards, and governance remain unchanged. No revenue import, real-money payments, web UI, or GitHub changes. See `docs/REVENUE_POOL_BASIS_v0.1.md`.

**Windows acceptance, 2026-11-19 (US Pacific):** `npm run db:migrate` succeeded against the dedicated OpenPayables development database. `npm run check` passed **92/92 unit tests**, ESLint, and TypeScript build. `npm run test:integration` passed **40/40 dedicated PostgreSQL tests** (132/132 combined). `git diff --check` passed. The two new C13 PostgreSQL tests exercise a fresh isolated project, draft creation and readback, insufficient-funding rejection, TEST-attested funding and approval, immutable basis, duplicate-label rejection, and project isolation. No real Stripe transfer, live payment, bank payout, or manual positive GitHub PR approval was performed. A separate real-project CLI smoke test for `create-revenue` was not performed; the command path and finance behavior were covered by the automated checks.

**Git baseline:** C13 patch applied to `development` at `e7dcd7f208402e8d3ef8c984dc060d082f11bf29` (GitHub v0.1 documentation closeout). Earlier C12 implementation was committed as `5a94518`; `main` remains intentionally unchanged at `28a79a4`. Refer to Git history for the final C13 commit ID. The C7–C12 GitHub integration milestone remains closed, with positive real merged-PR acceptance still outstanding.

**Current focus toward MVP release:** Treat C13's revenue basis as sufficient for the current TEST-mode release; no speculative C14 accounting subsystem. Return to Stripe operator-owned eligibility and the practical installation/management experience for independent operators and contributors. Prioritize the minimum usable operator/contributor interface or API integration surface, deployment instructions, and a release acceptance pass. Keep LIVE payments disabled until separately authorized and compliant. Do not change BlindStats or RandomPlayables, and do not make OpenPayables a pooled payment intermediary. A real merged-PR acceptance test may be done when legitimate evidence is available, but must not block unrelated MVP progress or be manufactured merely for test coverage.

## Historical checkpoints

## Checkpoint C12 — contributor enrollment, review queue and read-only dollar preview (WINDOWS ACCEPTED; COMMITTED `5a94518`)

- `github enroll PROJECT GITHUB_USER_ID CONTRIBUTOR_ID DISPLAY_NAME`: a trusted operator creates or reuses an existing contributor, joins the project and links an immutable GitHub numeric ID **in one PostgreSQL transaction**. Requires existing discovered evidence for that project/user. Identical repeats succeed without duplicate records; conflicting display names or identity reassignments roll back all writes. This is **operator attestation**, NOT authenticated GitHub account ownership.
- `github review pending PROJECT [OFFSET]`: read-only, project-scoped, paginated (50 items/page) queue of **unapproved** PR-author/reviewer candidates, including source URL, stable GitHub user ID, contributor link and C10 verification status. Approved candidates disappear from the pending queue; original evidence and approval audit records are retained.
- `distribution preview PROJECT USD_CENTS`: read-only hypothetical allocation of a specified cents amount using existing lifetime credits and the validated largest-remainder method. Returns integer-cent conservation and readable USD amounts; **does not** assert verified funds, reserve money, consume credits, create obligations, or initiate Stripe activity. An approved distribution uses its own locked snapshot, which may differ from the preview if credits change.
- Existing `github identity verify` and `github approve` remain the actual user-control and human-approval steps. **Current C8 approval accepts operator-attested links without requiring C10 verification**; the queue makes this distinction visible, but C12 does not silently change the accepted approval policy.
- No new migration, GitHub API permissions, GitHub App change, Stripe calls, web UI, or live payment path. Eight complete changed files include focused unit/integration tests and `docs/CONTRIBUTOR_REVIEW_WORKFLOW_v0.1.md`.

### C12 acceptance evidence — 2026-11-19 (US Pacific)

- **Windows database:** `npm run db:migrate` succeeded against the dedicated local `openpayables` development database; C12 required no new migration.
- **Unit checks:** `npm run check` passed **88/88 unit tests**, ESLint, and the TypeScript build. The 38 database tests skipped by this command were run separately.
- **PostgreSQL integration:** `npm run test:integration` passed **38/38 tests** in the dedicated `openpayables_test` database. Total: **126 passing tests** across both suites. These include positive synthetic-evidence enrollment, immutable identity-link/conflict protection, queue filtering, project isolation, and read-only dollar-preview behavior.
- **Git validation:** `git diff --check` and `git diff --cached --check` passed; exactly **eight C12 files** were staged. LF-to-CRLF messages are informational on this Windows Git configuration.
- **Real local-project check:** `github review pending openpayables-c11-0ecc34cd` returned `pending: []`, `hasMore: false`, `nextOffset: null`, exit code 0. This validates the real empty-queue read, **not** a positive real-world merged-PR candidate or approval. No fake pull request was created.
- **Financial boundary:** The real review check did not enroll or verify a contributor, award credits, attest funds, create obligations, call Stripe, or enable live payments. The hypothetical 8:3 credits → $8/$3 preview is covered by test fixtures, not a funded real-project distribution.

**C12 Git checkpoint:** All eight accepted C12 files committed as `5a94518` (`feat: simplify contributor enrollment and review workflow`) and pushed to `origin/development`. Local/remote matched; working tree clean. `main` remains at `28a79a4`. **GitHub v0.1 closeout:** See `docs/GITHUB_INTEGRATION_CLOSEOUT_v0.1.md` for the complete acceptance boundary, real-evidence follow-up, and next-chat workflow. No further infrastructure build is needed solely to close C12. Stripe eligibility review remains separate; LIVE payments remain disabled.

## Checkpoint C11 — simpler project operator onboarding (WINDOWS + REAL GITHUB ACCEPTED; COMMITTED `239962f`)

- New CLI commands `project setup PROJECT_ID NAME owner/repo` and `project setup-status PROJECT_ID` connect existing C7–C10 functions in a practical local operator workflow.
- **Before DB writes**, verify that the requested public repository exists and that the configured GitHub App has the correct scoped installation and pull-request read access. No public fallback after binding.
- **One PostgreSQL transaction** creates the project, four default contribution categories, immutable GitHub source registration and immutable per-project App installation binding; a failure rolls all steps back. Identical repeated setup is idempotent, but conflicts or attempts to adopt a different/partial project fail closed.
- Read-only status displays project GitHub-source/binding metadata and counts for project contributors, candidates, candidate approvals, linked identities and verified identities; it reports **local persisted configuration only**, not currently verified GitHub access or financial readiness.
- New `src/operator/setup.ts`, unit + PostgreSQL integration tests, and `docs/OPERATOR_SETUP_v0.1.md`. No SQL migration or changes to credits, votes, Stripe transfers, LIVE payments or other project databases.
### C11 acceptance evidence — 2026-11-19 (US Pacific)

- **Windows validation:** `npm run db:migrate` succeeded on the dedicated OpenPayables development database; `npm run check` passed **84/84 unit tests**, ESLint, and TypeScript build; `npm run test:integration` passed **33/33 PostgreSQL integration tests** in the separate `openpayables_test` database. Total: **117 passing tests** across the two suites.
- **Git validation:** `git diff --check` and `git diff --cached --check` succeeded, and the **eight intended C11 files** were staged. LF-to-CRLF messages were informational.
- **Real new-project setup:** `project setup openpayables-c11-0ecc34cd "C11 operator setup acceptance" mightymetrika/openpayables` created an isolated local project (`createdNow: true`) with **GitHub repository ID `1460710596`**, App ID `5825297`, and installation ID `183507524`.
- **Idempotency:** Repeating the identical setup returned `createdNow: false` with the same IDs. `project setup-status` confirmed the registered repository/installation and reported **zero contributors, candidates, approvals, linked identities and verified identities**.
- **Real GitHub synchronization:** `github sync` for the new project, since `2026-11-01`, returned `authMode: github_app_installation`, expected installation ID, and **zero discovered/new candidates, zero awarded credits, and zero created payment obligations**. This validates authenticated empty-case discovery, not a positive real-world PR import.
- **Boundaries:** No dummy PR, simulated funding entry, Stripe API call, transfer, bank payout or LIVE payment was needed for C11 acceptance. Existing C7/C9 projects were left alone. The CLI remains a trusted local operator workflow, **not** a hosted multi-tenant onboarding service.

**C11 Git checkpoint:** The eight accepted C11 files were committed as `239962f` (`feat: simplify GitHub App operator project setup`) and pushed to `origin/development`; branch and remote matched, the working tree was clean, and `main` remained at `28a79a4`. C12 builds on this baseline.

## Checkpoint C10 — contributor-controlled GitHub identity verification (WINDOWS + REAL DEVICE AUTH ACCEPTED; COMMITTED `b481ed4`)

- GitHub App **Device Flow** generates a short-lived user access token used once to query authenticated `GET /user`. The user enters the short code at GitHub; no user OAuth token or refresh token is stored. The App ID and public Client ID are distinct. A signed `GET /app` verifies their correspondence before any device authorization.
- `github identity whoami` performs a no-database-write device-flow smoke check, useful because the actual C7 project has no merged PR candidates.
- `github identity verify PROJECT CONTRIBUTOR` requires the authenticated GitHub numeric ID to **match** the existing immutable C8 operator-attested identity link and requires this App to be bound to the project. It creates a unique, immutable PostgreSQL verification record; `github identity show` and the candidate queue show this separate verification evidence.
- Existing C8 credit approvals remain operator-controlled and cannot be silently reassigned. C10 adds evidence of account control at a point in time; it does not prove legal identity or authorize live payments. No changes to Stripe, BlindStats or RandomPlayables.
- New migration `010_checkpoint_c10.sql`, adapter `src/github/device-flow.ts`, CLI support, unit/integration tests, and `docs/GITHUB_IDENTITY_VERIFICATION_v0.1.md`.
### C10 acceptance evidence — 2026-11-19 (US Pacific)

- **GitHub App settings:** Device Flow enabled for the existing Mightymetrika OpenPayables App (`5825297`); OAuth-on-installation remains off. No expanded repository permissions, callbacks or webhooks were required.
- **Windows migration:** `npm run db:migrate` completed successfully against the dedicated OpenPayables development PostgreSQL database.
- **Windows tests:** `npm run check` passed **80/80 unit tests**, ESLint and TypeScript build. The 28 database tests skipped by that command were run separately: `npm run test:integration` passed **28/28 PostgreSQL integration tests** against the dedicated `openpayables_test` database.
- **Git checks:** `git diff --check` and `git diff --cached --check` passed; 14 intended C10 implementation files staged. Windows LF/CRLF warnings were informational.
- **Real GitHub authentication:** `github identity whoami` completed the GitHub App Device Flow. GitHub's authenticated `/user` returned `githubLogin=mightymetrika` and stable `githubUserId=134214097`, with `verifiedBy=github_app_device_flow` and **`stored=false`**. No temporary device code, OAuth token, or private key is recorded in this handoff.
- **Scope of evidence:** The real `whoami` flow confirms GitHub account control, **not** a persisted project contributor verification; `whoami` makes no identity-record write. The exact C8-link-to-C10-verification positive path and adverse cases passed in the PostgreSQL integration suite using test data. The public C7 scan has no qualifying merged PRs and no real project-linked verification was performed. No test PR was created just to satisfy acceptance.
- **No financial side effects:** No credits, monetary obligations, Stripe funds, transfers or bank payouts were created or modified during the real `whoami` test. Stripe live approval remains pending; live payment keys are still disabled.

**C10 Git checkpoint:** All 14 C10 files were committed as `b481ed4` (`feat: verify contributor GitHub identity through Device Flow`) and pushed to `origin/development`. Local/remote matched, working tree clean and `main` stayed `28a79a4`. The next active slice is C11 operator setup.

## Checkpoint A — validated

Validated on Windows 11, Node 24.19.0, PostgreSQL 17 using PowerShell 5.1:
- 1/3/8 contribution-credit awards, immutable history and reversal support, 8:3 balances.
- Advisory governance: frozen weighted voting snapshots, demonstrated 8:3 vote.
- Nine original unit tests and three PostgreSQL integration tests passed; lint, build, migration and local demo passed.
- Checkpoint A main baseline: `38a28a0`.

## Checkpoint B — implemented and validated

- `src/core/allocation.ts`: deterministic integer-cent largest-remainder allocation.
- `sql/002_checkpoint_b.sql`: operator-attested TEST funding, approved periods, frozen credit/amount snapshots, held obligations, immutable payment history, attempts and provider events.
- `src/storage/postgres/finance.ts`: reserved-pool controls, preparation, single attempt, reconciliation, Stripe event deduplication.
- `src/payments/provider.ts`: provider interface; `src/payments/stripe/test-client.ts`: TEST-only Stripe Connect REST adapter and Express onboarding.
- `src/server/webhook.ts`: locally bound signed Stripe TEST webhook listener.
- `src/cli/index.ts`: funding, distribution, payment and test Stripe commands; preserves Checkpoint A commands.
- `scripts/checkpoint-b-demo.ps1`: no-Stripe 8:3 credits -> $8/$3 TEST money-ledger demonstration.
- Implementation committed and pushed on `development` as `58ab02a`.

### Acceptance evidence — 2026-11-17

- Isolated Stripe sandbox **OpenPayables Development**; API account was verified before test operations; `livemode = false`.
- Synthetic contributor Alice's Stripe Connect Express account passed `details_submitted`, `payouts_enabled` and `charges_enabled` checks.
- $20.00 **simulated** Stripe top-up succeeded and appeared in the sandbox available balance. Separate OpenPayables operator-attested TEST ledger funding was $11.00 allocated using an 8:3 snapshot.
- Existing Alice $8.00 obligation: `held` -> `ready` -> `submitting` -> `transferred` through the OpenPayables CLI. Stripe independently verified a USD transfer of 800 cents to the intended connected account, `livemode = false`, `reversed = false`.
- Reconciliation reported the same transfer ID, `tr_1UcrZJPGvHvd36JRzD9t2R8z`, and a complete audit trail. A direct DB query confirmed **exactly one** payment attempt for Alice; Bob's $3.00 obligation remained **held** with zero payment attempts.
- `npm run test:integration`: **6/6 passed** (3 PostgreSQL core + 3 finance tests) against separate `openpayables_test` database.
- `npm run check`: **15/15 unit tests passed**, ESLint passed, TypeScript build passed. The six DB integration tests skipped in this command were separately run and passed.
- `git branch --show-current`: `development`; `git status --short`: empty.

**Financial boundary:** `fund add` is operator-attested **test funding**, not validation of externally received cash. `transferred` confirms a Stripe Connect transfer into the connected Stripe account, **not** a bank payout. No live keys accepted; no production settlement or legal/tax approval implied. Unknown payment outcomes must not be automatically resent.

## Checkpoint C1 — TEST-mode liquidity preflight (VALIDATED, COMMITTED)

- The `payment send` path first queries the authenticated Stripe TEST platform's **available USD balance**, before creating an immutable payment attempt. Insufficient funds or a failed balance query leave an already `ready` obligation untouched and create zero attempts.
- `stripe balance` is an explicit read-only operator CLI command, returning USD available cents (no key output).
- The Stripe TEST adapter rejects any balance payload that does not positively report `livemode=false`, and checks balance amounts are safe integers.
- The `payment send` preflight is deliberately **not an atomic provider balance reservation**. Concurrent transfers and external Stripe activity may still change availability; a subsequent ambiguous transfer error remains `unknown` and cannot be blindly retried.
- **Crucial financial boundary:** The Stripe platform balance aggregates funds; its availability does not prove that a given project received or owns revenue, nor that funds are free from other commitments. `fund add` remains operator-attested TEST funding. This step does not enable live payments or bank-payout tracking.
- New unit tests exercise available-versus-pending balances, test-mode rejection and malformed balances. An expanded PostgreSQL finance integration test asserts zero payment attempts when balance is insufficient.
- On Windows PowerShell 5.1, `npm run check`: **18 unit tests**, clean ESLint and build; `npm run test:integration`: **6 PostgreSQL tests**. C1 committed and pushed to `development` as `23a24ce`; working tree clean. `main` deliberately remains at `28a79a4`.

## Checkpoint C2 — Stripe TEST top-up source attribution (VALIDATED, COMMITTED)

- New migration `sql/003_checkpoint_c2.sql`: each TEST funding event identifies either an existing operator attestation or a provider-verified TEST receipt. Stripe account + top-up ID can be attributed to only **one** project. Historical attestations remain intact.
- `fund import-topup <project-id> <tu_...>` reads a previously created Stripe TEST top-up and validates ID, `livemode=false`, `status=succeeded`, USD, positive integer cents, Stripe balance transaction and authenticated platform account ID. This command **does not create top-ups or move money**.
- One project cannot mix operator-attested TEST funds with provider-verified top-ups, nor mix Stripe test platforms. Project locks serialize funding additions, imports and distribution approvals; existing reservation rules still apply.
- `fund status` reports attested and verified TEST amounts independently; `payment send` from a verified-funded project also checks that its Stripe account identity matches the project's receipt source before reserving an attempt. Existing Stripe TEST balance preflight still runs.
- Unit and integration test cases cover valid/invalid evidence, duplicate receipt rejection across projects, no mixed funding, reserved-pool limits and wrong-platform payment rejection.

### Acceptance evidence — 2026-11-17

- C2 migration succeeded in the dedicated development PostgreSQL database; `npm run test:integration` passed **7/7** tests against a separate test database. `npm run check` passed **27/27 unit tests**, ESLint and the TypeScript build after a one-line `rowCount` nullability correction. `git diff --check` passed.
- The isolated Stripe TEST platform returned a **succeeded $5.00 top-up** (`tu_1UcuKEPGvHvd36JRmBSy8HJf`) with USD balance transaction `txn_1UcuLDPGvHvd36JRV9ucVdpS`; `livemode = false`.
- `fund import-topup` attributed that receipt to the newly created project `openpayables-c2-verified-0c89cbaf`. `fund status` confirmed **0 attested, 500 verified TEST, 0 reserved, 500 remaining cents**.
- A second project (`openpayables-c2-duplicate-a525d7ae`) tried importing the **same** top-up. The CLI rejected it with `Stripe TEST top-up already attributed; duplicate funding refused` and a nonzero exit code. The first project retained 500 verified cents and the second remained at zero.
- The acceptance tests did **not** create any Stripe transfers or live payments and did not rerun Alice's completed Checkpoint B transfer.

**Limitations:** A provider-confirmed top-up shows a test funding event, **not** the app's actual subscription revenue, funds beneficially owned by the named OpenPayables project, or cash free of other platform liabilities. A top-up could be reversed or used elsewhere later. Later work must recheck/reconcile evidence and reservations across projects and assess provider/legal/tax requirements. Stripe LIVE keys and bank-payout features remain disabled.

## Checkpoint C3 — receipt-reversal holds and shared-platform commitments (VALIDATED, COMMITTED)

- Forward migration `sql/004_checkpoint_c3.sql` creates an **immutable funding receipt alert** per imported receipt. An observed reversal, status/amount/currency/transaction change, or platform mismatch creates a lasting alert. No existing original receipt or frozen distribution is silently rewritten. There is **no automatic alert clearing**: resolving a shortfall requires a separately reviewed corrective procedure.
- `fund recheck <project-id>` makes read-only Stripe TEST API calls for **every imported receipt assigned to that same Stripe TEST platform**. It returns receipt counts and persistent alert counts, without creating money or transfers. Network/API failure stops inspection rather than presuming a reversal.
- For verified-receipt projects, `distribution approve` now **rechecks Stripe receipts automatically**, excludes alerted receipts from usable funding, and considers **all approved allocation commitments across projects on the same platform**, serialized with an advisory lock. Existing attested-test projects retain their prior behavior.
- Verified-project `payment send` also rechecks platform receipts, confirms the platform funding ledger is solvent, and compares available USD balance against **all unpaid/uncertain obligations** for the same platform, not just one requested transfer. The preflight and external transfer are serialized for verified projects using a PostgreSQL advisory session lock. No failed preflight reserves a payment attempt.
- `fund status` adds `blockedVerifiedCents`; `remainingCents` can become **negative** after a funding reversal because existing obligations remain intact. A negative balance is a financial exception, not permission to remove or reallocate obligations.
- The automatic checks are scoped to OpenPayables **verified TEST** projects sharing the same Stripe account and database. Other platform activity and legacy **operator-attested** TEST projects cannot be fully attributed. The checks do **not** constitute a reservation at Stripe, prove project ownership, or track bank settlement. No live payment key/path exists.
### Acceptance evidence — 2026-11-17

- Development database forward migration completed successfully. The initial C3 validation detected two failing PostgreSQL integration tests caused by reused fake Stripe platform IDs in persistent test data; unique fake platform IDs corrected the test isolation. A separate `no-unsafe-finally` ESLint issue was corrected in transfer lock cleanup. The final corrected C3 code passed **8/8 PostgreSQL integration tests**, **29/29 unit tests**, ESLint and the TypeScript build; `git diff --check` passed (Windows LF/CRLF informational warnings only).
- With the Stripe TEST key, `fund recheck openpayables-c2-verified-0c89cbaf` returned platform `acct_1Ucqb8PGvHvd36JR`, `checked = 1`, `newlyObservedProblems = 0`, and `blockedReceipts = 0`.
- `fund status` for that project returned `attestedCents = 0`, `verifiedTestCents = 500`, `blockedVerifiedCents = 0`, `reservedCents = 0`, and `remainingCents = 500`.
- No new top-up or Stripe transfer was created during this C3 acceptance. The reversal/overcommit behavior was verified by automated tests using fake provider observations, **not** by intentionally reversing a real Stripe sandbox receipt.
- C3 committed and pushed to `development` as **`f263f46`**, working tree clean. `main` remains at `28a79a4`.


## Checkpoint C4 — operator-owned Stripe boundaries (VALIDATED AND PUSHED)

- **Product decision:** each independent project operator uses its *own* eligible Stripe account, funds and contributor relationships. Mightymetrika's account only pays its own project contributors; OpenPayables is the reusable software, not a central funds processor. OpenPayables itself is intended to be a free open-source utility. Adopting projects may generate their own subscription or other revenue and allocate their own funds to contributor compensation. Contributor recipients may use Stripe-hosted onboarding under the operator's Connect account.
- `sql/005_checkpoint_c4.sql` records immutable TEST-mode project/account bindings (no credentials). Existing verified-top-up projects are backfilled; a new imported verified receipt automatically binds its source platform.
- `stripe platform bind <project-id>` uses the operator's current `sk_test_` credentials to verify the owning Stripe platform's `/v1/account` ID. `stripe platform show` displays non-secret binding metadata. An existing binding cannot be reassigned silently.
- `payment prepare`, `payment send`, and `payment reconcile` require matching authenticated Stripe account credentials. Recipient account creation requires a prior project binding. Legacy attested-only projects require an explicit binding; unbound projects with earlier payment attempts require manual historical source verification before enabling further operations.
- C4 is **local, single-operator security hardening**, not a multi-tenant access system. The self-reported `OPENPAYABLES_OPERATOR_ID` does not authenticate an operator. A hosted version will require per-tenant authentication, approved OAuth/Stripe App or restricted-key connection flows, account-scoped webhooks, and separate funding/audits.
- Stripe docs reviewed: https://support.stripe.com/questions/plugin-user-migration-guide and https://support.stripe.com/questions/security-permissions-and-access-levels-when-connecting-your-stripe-account-to-a-third-party-platform . These do **not** constitute approval of this specific payments model.
- Documentation: `docs/OPERATOR_STRIPE_OWNERSHIP_v0.1.md` and `docs/LIVE_PAYMENT_READINESS_v0.1.md`. **No Stripe LIVE key or transfer path added.**

### C4 acceptance evidence — 2026-11-17 (Windows/PostgreSQL 17)

- `sql/005_checkpoint_c4.sql` applied successfully to the dedicated development database.
- `npm run test:integration` passed **9/9** tests on the separate `openpayables_test` database; after correcting only an expected-error regex, the account-mismatch tests reject mismatched TEST credentials **before** a transfer attempt.
- `npm run check` passed **29/29 unit tests**, ESLint and the TypeScript build; `git diff --check` passed. Line-ending warnings were informational.
- `stripe platform show openpayables-c2-verified-0c89cbaf` returned the existing platform `acct_1Ucqb8PGvHvd36JR`, `mode=test`, `bound_by=c4-verified-receipt-backfill`. This was a read-only local binding lookup, **not** a real payment or independent Stripe API acceptance test.
- No additional Stripe top-up, transfer, live account connection, or live payment was performed. C4 was committed and pushed to `development` as `15cb19c`; `git status --short` was empty. `main` remains at `28a79a4`.

## Checkpoint C4 post-commit cleanup and Stripe inquiry — completed

- The C4 accepted code was committed at `15cb19c`. Three Markdown whitespace lines and stale acceptance metadata were corrected, and the documentation-only follow-up was pushed as **`d03c455`**; the development working tree was clean, with `main` unchanged at `28a79a4`.
- Stripe support received the written **operator-owned model** eligibility inquiry on 2026-11-17. A human Connect review was requested. No answer, written approval, or case number has yet been received. LIVE remains disabled.

## Checkpoint C5 — TEST connected-account bank payouts (VALIDATED, COMMITTED)

- `sql/006_checkpoint_c5.sql` adds project/contributor-scoped **latest connected-bank-payout snapshots** and **immutable observations**. No obligations, funding, or transfers are modified by payout inspection.
- `StripeTestClient.listConnectedPayouts()` uses `GET /v1/payouts` with `Stripe-Account: <recipient-acct_...>`; rejects LIVE/malformed evidence, missing scope and incomplete pagination. The existing `sk_test_` guard remains hard-coded.
- `payout sync <project> <contributor>` requires the bound operator's Stripe account and a previously configured recipient; records status/arrival/failure changes with idempotent repeated sync and stops on invalid identity/amount or a regressive terminal state. `payout show` retrieves the local audit.
- Stripe's `paid` status applies to an **account-level payout**, possibly combining money from several Stripe transfers and unrelated transactions; it **never** changes an OpenPayables obligation to `paid_out`. A later `failed` observation remains visible. See `docs/BANK_PAYOUT_OBSERVATION_v0.1.md`.
- New tests cover GET-only account scope, pagination, invalid/LIVE responses, wrong platform, history idempotency, transitions and unchanged obligations.

### C5 acceptance evidence — 2026-11-17 (Windows/PostgreSQL 17; Stripe TEST sandbox)

- `sql/006_checkpoint_c5.sql` migration completed successfully on the dedicated OpenPayables development database.
- `npm run test:integration` passed **10/10 PostgreSQL tests** against `openpayables_test`; `npm run check` passed **40/40 unit tests**, ESLint and TypeScript build. All 11 expected C5 files were staged and `git diff --cached --check` passed; Windows LF/CRLF warnings were informational.
- Read-only live Stripe **sandbox API** check used the existing TEST platform `acct_1Ucqb8PGvHvd36JR`, existing synthetic Alice recipient `acct_1Ucr1LA9lZlrd52M`, and a new isolated observation project `openpayables-c5-observation-879152d9`. Project ownership binding matched the expected TEST platform.
- `payout sync` made **two successful GET-only inspections**: `observedPayouts=0`, `newPayouts=0`, `newObservations=0`, `individualObligationsSettled=0` both times. `payout show` reported empty payout and event arrays. No Stripe bank payout existed in the returned records; this is valid but **not** proof of completed bank settlement.
- No Stripe transfer, top-up, payout creation, or LIVE operation occurred. Individual payment-obligation statuses were not changed by the payout observer. **C5 committed and pushed as `3699855`; `development` clean, `main` unchanged at `28a79a4`.**

## Checkpoint C6 — TEST automatic-payout composition (VALIDATED, COMMITTED)

- `payout trace <obligation-uuid> <po_...>` is a GET-only probe for a named standard automatic bank payout's balance transactions; it verifies the original TEST transfer and destination payment, tests identity/amount matching, and never changes obligation settlement state.
- **Acceptance on Windows, 2026-11-17:** `npm run check` passed **51/51 unit tests**, ESLint, TypeScript build; `npm run test:integration` passed **11/11** PostgreSQL tests. No actual payout `po_...` existed for the synthetic recipient, and no provider transfer/payout was created merely to exercise trace.
- C6 accepted and pushed to `development` as **`e5c69c3`**, working tree clean; `main` remained `28a79a4`. `docs/AUTOMATIC_PAYOUT_TRACE_v0.1.md` records the limitations.

## Checkpoint C7 — public GitHub discovery (WINDOWS ACCEPTED; COMMITTED `836dc82`)

- **Starting Git baseline:** `development` at **`e5c69c3`**. The user's previous exported repository text reflected the older B main branch; C7 source is based on the accepted C6 code, not the stale export.
- New forward migration `sql/007_checkpoint_c7.sql` introduces immutable, project-scoped public GitHub source registrations and candidate evidence snapshots. `src/github/discovery.ts` is a read-only, bounded GitHub REST adapter; `src/storage/postgres/github.ts` persists evidence in transactions.
- CLI: `github source add`, `github source list`, `github sync`, `github candidates`. Scans discover merged PR authors and submitted human PR reviewers. Multiple reviews by the same user for the same PR are grouped to avoid quantity-based duplicate candidates.
- GitHub numeric repository/user/PR/review IDs provide durable source identity; usernames are display-only. A renamed/redirected/replaced repository is refused until explicitly reconfigured. Each source is bound to an OpenPayables project.
- Every successful scan completes all GitHub pages **before writing**; partial/rate-limited/malformed scans fail closed. Repeated scans do not duplicate candidates; changed evidence is reported without silently overwriting immutable observations.
- **No C7 automatic credit awards, GitHub identity-to-contributor links, payments, live Stripe capability, GitHub App installation or hosted service.** C8 will add operator-confirmed identity linking and approval of candidates into the existing credit allocation engine. A project can monetize its own software; **OpenPayables itself is intended as free, reusable open-source infrastructure**, not a required subscription SaaS.
- Tests cover read-only GitHub intake, pagination and incomplete-response refusal, repository identity, immutable candidates, repeat synchronization and no credit/payment side effects. See `docs/GITHUB_DISCOVERY_v0.1.md` for acceptance evidence.

### C7 acceptance evidence — 2026-11-18 (Windows/PostgreSQL 17; public GitHub API)

- Migration `sql/007_checkpoint_c7.sql` applied successfully to the dedicated OpenPayables development database.
- `npm run check` passed **61/61 unit tests**, ESLint, and TypeScript build. The **15 integration tests skipped** by this command were run separately: `npm run test:integration` passed **15/15** against `openpayables_test`.
- `git diff --check` and `git diff --cached --check` passed. Git's LF/CRLF warnings were informational. All **11 expected C7 files** were staged; **subsequently committed and pushed**.
- A separate local project `openpayables-c7-8dcd0ee2` registered the public `mightymetrika/openpayables` repository (stable GitHub repository ID `1460710596`); listing confirmed the source registration.
- `github sync openpayables-c7-8dcd0ee2 mightymetrika/openpayables 2026-11-01` completed with `discovered=0`, `newCandidates=0`, `unchangedCandidates=0`, `changedEvidence=0`, `creditsAwarded=0`, and `paymentObligationsCreated=0`.
- `github candidates` reported an empty queue, `hasMore=false`. An empty successful scan **does not demonstrate live positive candidate ingestion**; positive author/reviewer discovery and duplicate protection were tested with mocks and the database integration suite, but should also be exercised against an active public repo when convenient.
- GitHub discovery did not create credit awards or Stripe transfers/payouts. Stripe's operator-owned business-model eligibility review remains pending; no LIVE capability is enabled.

## Checkpoint C7 post-acceptance Git checkpoint — 2026-11-18

The user applied the C7 acceptance documentation, staged all 11 expected files, and passed `git diff --cached --check`. C7 was committed as **`836dc82`** (`feat: discover public GitHub contribution evidence`) and pushed successfully to `origin/development`. Local and remote `development` matched; `git status --short` was empty, and `main` remained at `28a79a4`. The user-uploaded GitHub text export still reflects older B code; use the committed C7 source or the full checkpoint patch history, **not** that export, for future changes.

## Checkpoint C8 — GitHub identity and operator-approved evidence (WINDOWS ACCEPTED; COMMITTED `cf57959`)

- Forward migration `sql/008_checkpoint_c8.sql`: two append-only, project-scoped tables for trusted-operator GitHub numeric-ID-to-contributor links and immutable candidate-to-credit approvals; foreign keys and unique constraints prevent silent reassignment and repeat credits.
- `github identity link <project> <github-user-id> <contributor>` requires discovered candidate evidence and existing project membership. Each GitHub ID maps to only one project contributor, and each contributor to only one GitHub ID **within that project**. A username alone is not an identifier.
- `github approve <project> <repo-id> <candidate-key> <small|medium|large> <reason>` locks the source candidate and atomically records the existing `credit_events` award (author = development; reviewer = review) and C8 approval evidence. Duplicate identical approvals return the original credit event; conflicting terms fail. No Stripe or payment code changed.
- Candidate listing now shows identity link, approval ID and approved rubric size for review. C8 links are **operator-attested**, not authenticated proof that a contributor owns the GitHub account; consent/verified account claim is deferred to the hosted GitHub App/onboarding stage.
- New unit and PostgreSQL integration tests exercise identity conflicts, transaction rollback, repeated/concurrent approvals, immutable audit, and a synthetic positive end-to-end `8:3` GitHub credits → `800/300` cents from an operator-attested **TEST** $11 pool, with held obligations and no actual payment.
- **Windows acceptance passed (2026-11-18):** Development migration `sql/008_checkpoint_c8.sql` succeeded; `npm run check` passed **64/64 unit tests**, ESLint, and TypeScript build; `npm run test:integration` passed **20/20 PostgreSQL tests** against `openpayables_test`. `git diff --check` and `git diff --cached --check` passed. All 11 intended C8 files were staged. Git LF/CRLF notices were informational. No LIVE payments, Stripe transfers, hosted app, or changes to BlindStats/RandomPlayables.
- Details and commands: `docs/GITHUB_APPROVAL_v0.1.md`.

C8 was subsequently committed and pushed successfully to `origin/development` as **`cf57959`** on 2026-11-18. Local and remote `development` match; working tree clean and `main` still `28a79a4`.

## C8 acceptance boundaries and next action

- The positive **GitHub evidence → explicit operator approval → immutable credits → 8:3 points → $8/$3 TEST allocation** is validated using synthetic evidence in the isolated integration test database. The actual public GitHub scan for `mightymetrika/openpayables` found no eligible merged PRs, so a real positive GitHub import remains untested. A new test PR solely for this checkpoint is not required.
- GitHub's contributor display of `mncube` reflects Git commit attribution in the repository; it is separate from OpenPayables' contributor identity links, payment identity, and the GitHub account used for authentication/pushing. Do not infer that credits or compensation have been assigned to it.
- **Historical note (C8):** Subsequent C9 GitHub App acceptance was completed and documented at `e8afaf3`. C10 contributor authorization is the next active implementation. Preserve `main` at `28a79a4`; no LIVE money movement.

## Checkpoint C9 — reusable GitHub App installation path (WINDOWS + REAL GITHUB ACCEPTED; COMMITTED `1fc009a`)

- A hosted deployment can operate one GitHub App while independent project operators install it only on repositories they choose. This is **GitHub access only**; every OpenPayables operator retains its own Stripe payment credentials, balances, contributor obligations and financial responsibility. Self-hosted installations can register their own App.
- `src/github/app.ts` uses the GitHub App's numeric ID and RSA private key from a configured file **outside Git** to create a short-lived RS256 JWT, verify a repository installation and its read permission, mint a short-lived token explicitly restricted to a **single GitHub repository ID** and `pull_requests:read`, and verify the token resolves to the expected immutable public repository ID. Secrets never enter DB or CLI JSON results.
- New migration `009_checkpoint_c9.sql` adds an immutable, project-scoped installation binding; `github app bind` verifies and binds a registered public source, while `github app show` reports safe metadata. Duplicate matching binds are idempotent; conflicting binds are refused.
- `github sync` keeps its existing public mode when unbound. **Once App-bound it always checks the installation and uses its scoped token; revocation, permission loss, wrong App or changed installation fails closed, never falls back to public access**. Candidate approval, points and Stripe payment paths remain unchanged.
- Unit and dedicated PostgreSQL integration tests added. The real App installation and authenticated public-repository sync have now also been exercised successfully. **Private repository discovery, GitHub App onboarding UX, authenticated contributor identity claims and GitHub webhooks are not in C9.** See `docs/GITHUB_APP_INSTALLATION_v0.1.md`.

### C9 Windows acceptance evidence — 2026-11-18

- Forward migration `sql/009_checkpoint_c9.sql` completed successfully in the dedicated `openpayables` development database.
- First `npm run check` run had **70 passing unit tests and 1 failing test assertion**: the malformed-key test expected lowercase `valid GitHub App RSA` but the implementation correctly emitted `Valid GitHub App RSA private key required`. This was an assertion-capitalization mismatch, not evidence of an authentication failure.
- Corrected only the case-sensitive assertion in `tests/github-app.test.ts`; no application or authentication logic changed. Repeated `npm run check`: **71/71 unit tests passed**, ESLint passed, and TypeScript build passed.
- `npm run test:integration`: **24/24 PostgreSQL integration tests passed** in the separate `openpayables_test` database. No rerun was needed after the test-only assertion correction.
- `git diff --cached --check` passed; the **12 intended C9 files** were staged. Git LF/CRLF warnings were informational. C9 was committed as `1fc009a` and pushed to `origin/development`; working tree verified clean; `main` stayed `28a79a4`.
- Mocked GitHub API and temporary RSA key tests support implementation acceptance. A **separate real GitHub App acceptance** was subsequently completed, documented below. No Stripe transfer or live-money movement occurred.

### C9 real GitHub App acceptance — 2026-11-18 US Pacific (2026-11-19 UTC)

- Registered the **Mightymetrika OpenPayables** GitHub App owned by `@mightymetrika`; numeric **App ID `5825297`**. The generated RSA `.pem` was moved from Downloads to a user-local secret directory outside the Git repository; no private key contents were shared or committed.
- Installed on **only the selected** public repository `mightymetrika/openpayables`, with **metadata and pull requests read-only**. GitHub reported **installation ID `183507524`**.
- Using the existing registered C7 local test project `openpayables-c7-8dcd0ee2`, `github app bind` returned `boundNow: true`, **GitHub repo ID `1460710596`**, expected App ID and installation ID. `github app show` independently returned matching persisted binding metadata.
- `github sync openpayables-c7-8dcd0ee2 mightymetrika/openpayables 2026-11-01` completed successfully via the real GitHub API, returning `authMode: github_app_installation` and `installationId: 183507524`. It reported **0 discovered candidates, 0 credit awards and 0 payment obligations**. The empty candidate scan is a valid authentication/integration result, **not** a positive real-PR discovery/approval test.
- No GitHub PR was manufactured, no funds or Stripe operations were initiated, and no LIVE payment path was enabled. The key and ephemeral installation tokens must remain private.

**C9 acceptance documentation committed:** `e8afaf3` on `development`, pushed and clean. Next active checkpoint: C10, contributor-controlled GitHub account verification, without reworking the C8 credit and allocation paths. Stripe's eligibility assessment remains separate and pending.


Local operator databases: `127.0.0.1:5432/openpayables` (development) and `127.0.0.1:5432/openpayables_test` (dedicated test). The CLI is a trusted single-operator tool; do not connect it to other apps' Production databases. Keep all secrets out of Git/chat.
