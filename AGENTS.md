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

## UI discipline

Apply these rules to previews and production UI alike.

- Use the café test. When every surface gives instructions, people stop
  reading. Start with clear labels, values and actions. Leave out unsolicited
  examples, sample calculations, tutorials, repeated headings and explanations
  of what a control does. Keep reference material in documentation.
- Before displaying data, identify the decision or action it supports at
  that step. Omit data that serves no purpose there. Avoid asking users to
  review completed work again. For example, show totals at period closure
  and individual amounts during distribution review.
- For each new line of UI copy, identify the decision, risk or recovery step
  that would be unclear without it. Remove the line if there is none. Show
  essential guidance only when relevant, beside the affected control. Preserve
  accessible names, actionable errors and material financial consequences.
- Design for realistic data volumes. A small fixture never justifies an
  unbounded list. Summarize large collections and offer searchable, paginated
  details on demand. Keep demonstration data and tutorials out of product UI.
  Test with hundreds of records at desktop and narrow widths. Verify that
  filtering and paging leave full-set totals and action scope intact.
- Name the existing screen and components being followed. Reuse them first.
  When a new component or type has a concrete shared use, put it in the
  existing shared UI or type layer. Avoid speculative abstractions.
- Before making a design change beyond the agreed task, briefly describe the
  problem, smallest proposed change and maintenance cost. Wait for agreement.
  Review added copy, CSS and components alongside the before-and-after views.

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
