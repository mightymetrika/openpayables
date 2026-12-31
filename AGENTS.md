# OpenPayables development

Read the newest entry in [PROJECT_HANDOFF.md](PROJECT_HANDOFF.md) and inspect
the relevant source, tests and operator guide before planning a change.
Confirm the branch, baseline and local edits. Earlier handoffs describe work
and decisions. Only current authorization permits action.

## Scope discipline

- Name the user task, the paths that need to change and the nearby behavior
  and appearance to preserve. Prefer the smallest change that solves the task.
  Leave unrelated cleanup, redesigns, dependencies and features out of the diff.
- Preserve accepted workflows, entry points, defaults, permissions, public
  interfaces and existing data. Obtain explicit owner approval before removing,
  hiding, disabling or materially restricting a capability. Keep its regression
  tests meaningful. Report conflicts with the requested change.
- Reuse the existing tools and patterns. Follow the TypeScript core and Vitest
  conventions. For UI work, use the existing React components, layout, wording,
  controls, spacing and feedback. Check comparable screens before introducing
  a design pattern. Keep browser code separate from server-only operations.
- Keep temporary HTML previews, simulations, screenshots, generated evidence,
  installer packages and logs outside the repository and release artifacts.
  Retain focused regression tests in the repository. Preserve existing examples
  and supported product previews. Never commit secrets or private ledger data.

## Financial and project boundaries

- Keep evidence review, scoring, governance, allocation, funding and payment
  execution separate. Preserve immutable awards, reversals, votes and approved
  snapshots. Reuse deterministic cent allocation and check that totals reconcile.
- Respect project and role boundaries. Keep adopter code, databases and payment
  accounts separate. Recommendations from an LLM do not authorize an award,
  a policy change or a payment. Preserve the LIVE execution lock.
- Follow the owner's authorization for commits, pushes, migrations, hosted runs,
  paid services, deployments and releases. Reconcile uncertain writes before
  retrying. A successful local check grants no additional authority.

## Verify and hand off

Start offline. Exercise the changed path, adjacent states, denied access and
compatibility where relevant. For UI changes compare matched before and after
views with real styles at desktop and narrow widths. Investigate unexpected
differences and correct only those within scope.

Review the complete diff and untracked files against the agreed paths. In the
handoff record decisions, checks, limitations and the next step. Distinguish
synthetic, workstation, hosted TEST and LIVE evidence. Keep one current set
of conventions here and link to it from future handoffs.
