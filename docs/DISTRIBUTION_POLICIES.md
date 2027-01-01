# Distribution policies

## Implementation 01 · Offline preview

The proposed alpha.8 calculation gives project leads a choice between lifetime credits and a split between historical and recent credits. This increment exposes a pure function inside the source tree. Existing CLI previews, approvals, application exports, project settings, voting weights and payments remain unchanged. The published package is still alpha.7.

## Two independent decisions

Scoring determines the points for each approved award. Allocation determines how those points divide one contributor pool. The new historical percentage applies to that pool after any revenue-sharing calculation. Changing it never rescores work or changes the size of the pool.

Use `previewDistribution` from `src/core/distribution-policy.ts` with one project ID, an integer pool in cents, a one-based current period, the complete approved ledger through that period and one policy.

| Policy | Inputs | Calculation |
| --- | --- | --- |
| Lifetime | `mode = "lifetime"` | Each contributor's share of all eligible points, using the existing cent allocator |
| Split | `mode = "split"`, `historicalBps` from 0 to 10,000 and a positive whole `recentPeriods` | A separate proportional allocation for each window |

One hundred basis points equal 1%. The example uses 4,000 basis points and four recent periods. These are illustrative values. Lifetime remains the existing default. A split configured with 100% historical excludes recent points when both windows have credit.

## Window membership

For period t and lookback k, let b = max(0, t − k). Historical awards belong to periods 1 through b. Recent awards belong to periods b + 1 through t. The current period counts. A period with zero awards still counts. A point can contribute to many distributions as time advances but appears in only one window per distribution.

| Current period | Lookback | Historical | Recent |
| --- | --- | --- | --- |
| 3 | 4 | Empty | 1–3 |
| 10 | 1 | 1–9 | 10 |
| 10 | 4 | 1–6 | 7–10 |
| 11 | 4 | 1–7 | 8–11 |

For contributor i, Hᵢ and Rᵢ are eligible historical and recent points. P is the pool and x is historicalBps / 10,000. With both totals positive, the ideal share before cent rounding is

    P × [x × Hᵢ / ΣH + (1 − x) × Rᵢ / ΣR]

The split uses total credits across each window. A period with ten times the credit contributes ten times as much to its window. The function never sums prior lifetime snapshots or prior payment amounts.

## Cent and fallback rules in this candidate

1. Floor the historical budget to a whole cent with integer arithmetic. Assign the remaining cents to the recent budget.
2. Allocate each positive budget independently using the existing largest-remainder method with ascending contributor ID breaking ties. Add each contributor's two amounts. Preserve zero-cent rows for contributors with positive credits.
3. If exactly one window has positive credits, use it for the whole pool and report `no-history` or `no-recent`. This also applies if the only populated window was assigned 0%. If both are empty, reject the calculation. These are explicit candidate rules for review before approval is connected.
4. Treat a reversal as cancellation of its original award, regardless of which window contains the reversal. Earlier snapshots remain unchanged.

## Worked example

The hypothetical period 10 pool is $1,000. Historical credits receive 40% and the most recent four periods receive 60%.

| Contributor | Earlier points | Recent points | Lifetime | Historical part | Recent part | Split |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Alex | 80 | 0 | $666.67 | $320 | $0 | $320 |
| Blair | 20 | 5 | $208.33 | $80 | $150 | $230 |
| Casey | 0 | 15 | $125.00 | $0 | $450 | $450 |
| Total | 100 | 20 | $1,000.00 | $400 | $600 | $1,000 |

## Ledger contract

Each event provides a unique `id`, matching `projectId`, `contributorId`, one-based `period` and signed integer `pointsDelta`. Negative deltas require `reversalOf` matching a single positive award for the same person, with the same magnitude and an award period no later than the reversal. Order within the supplied list is immaterial. The function rejects future events, duplicates, cross-project events, malformed reversals and unsafe totals. It returns hypothetical amounts only.

The caller must provide a complete, authorized snapshot. Completeness, provenance and period assignment cannot be inferred from a list of credits. The later database implementation should record explicit ordinal periods and immutable cutoffs. Preserve original award times separately from effective periods. Decide how to classify pre-adoption work before importing it. Avoid using bank payout dates, draft labels or a limited recent-history widget.

## Source policy and future integration

OpenPayables already keys GitHub sources by project and repository. An operator can register multiple public repositories for one project. Approval determines which evidence earns credit. Registration alone awards no points. The calculation works on approved project credits from all authorized sources. It does not enforce a repository allowlist or filter manual awards.

A future LLM may propose evidence-backed scores for review. No model access or automatic scoring is part of this calculation.

Before connecting TEST approval, version lead settings, define period-close and late-award rules, and save the policy, boundaries, eligible points, fallback and per-contributor amounts with the approved snapshot. Preview and approval should share this calculation. Require another review if the inputs change. Preserve one obligation per positive payout and all current funding checks. Keep historical snapshots and the LIVE execution lock intact.

## Implementation 02 · Lead settings and closed periods

Apply 021 after 020 on the dedicated TEST database. The migration initializes every project with immutable lifetime revision 0. It leaves all awards and financial snapshots untouched. New projects start the same way. For a restricted deployment the optional SQL file in sql/deployment/distribution_role_grants.sql grants reads of the new tables and the credit reversal link, plus execution of the two write functions to the trusted contribution writer. Review effective grants separately. Keep that login on the host server. As with scoring, the host authenticates the project lead and derives projectId and leadId from trusted state. A role string sent by a browser cannot authorize any operation.

The server API is part of OpenPayablesGovernance. All five methods require ProjectLeadScope.

| Method | Behavior |
| --- | --- |
| getDistributionState(lead) | Returns current revision and policy, nextPeriod and pendingEvents from one snapshot |
| changeDistributionPolicy(lead, input) | Accepts policy, expectedRevision and reason. Records actor and time. Rejects stale or identical settings |
| listDistributionPolicies(lead, offset) | Reads up to 50 immutable revisions, newest first |
| closeContributionPeriod(lead, input) | Records the expected ordinal, policy revision, unique label, revenue status and exact pending event membership |
| listContributionPeriods(lead, offset) | Reads up to 50 closed periods, newest first, with revision, count, status, actor and time |

For a project with two closed periods, revision 1 and three pending events, a lead can close a quiet revenue month with the following request after reviewing those inputs.

```ts
await governance.closeContributionPeriod(lead, {
  expectedPeriod: 3, expectedRevision: 1, expectedEvents: 3,
  label: "Month 3", revenueStatus: "no_revenue"
});
```

Use zero for expectedEvents if no awards or reversals are pending. Both revenue statuses, `revenue` and `no_revenue`, are descriptive only. Neither verifies revenue nor starts a financial action. Every successful close advances the lookback once. No calendar scheduler or synthetic zero-dollar financial row is involved.

A close includes all previously unassigned credit events visible to the close statement. It counts events, not net points. Membership is the cutoff record. An award committed later goes into the next period even if its transaction began earlier. A later reversal references the original award without changing its closed membership. Review pre-existing credits before the first close. They remain unassigned on migration and would all enter period 1 on the first close. There is no historical backfill in this increment.

The policy active at close applies to that whole period. Simultaneous lead writes serialize per project. A changed count or stale ordinal/revision aborts the close. Re-read state and history after uncertain outcomes. Never automatically advance the ordinal to retry. Use READ COMMITTED. Through Implementation 02, the financial CLI and approved payment snapshots remained independent of these records.

## Implementation 03 · Operator preview

Use the trusted operator CLI with a dedicated database. The second command requires
migration 021 and read access to the policy revisions, contribution periods and
membership tables in addition to credits and contributor names.

```sh
npm run cli -- distribution preview example-project 100000
npm run cli -- distribution preview example-project 100000 --period 10
```

The first command keeps the existing current lifetime calculation, including
unassigned credits. The second previews a hypothetical $1,000 pool at the end
of closed contribution period 10. Supply the one-based number, not a payment
ID or label. Use the same project ID for both commands.

The selected close determines the policy revision. With 40% historical and
four recent periods, periods 1–6 share $400 and 7–10 share $600 when both
windows have points. The output includes window boundaries, points, cents,
fallback, contributor amounts and the reconciled total. Lifetime revisions
apply all eligible points through the cutoff. Names reflect current display
names. Later awards, reversals and policy edits do not change earlier amounts.

A no-revenue period counts even if empty. Its preview is a what-if calculation.
Missing periods and cutoffs without positive credits fail. There is no automatic
switch to current balances. Only a positive integer pool in cents is accepted.
No close, funding check, approval, reservation, obligation or transfer occurs.
A hypothetical preview cannot authorize a payment. Use a draft review below for TEST approval.

## Implementation 04 · Review and approve a TEST distribution

Apply 022 after 021 on isolated TEST. Use the existing trusted operator
environment. The financial draft UUID identifies the pool. The one-based
contribution period identifies the credit cutoff. A financial label never
selects credits. No additional role grants are required for the local owner.

For example, review an existing TEST draft against closed contribution
period 10. Substitute the draft UUID and use the returned fingerprint only
after checking the pool, revision, windows, fallback and each allocation.

```sh
npm run cli -- distribution review DRAFT_UUID --period 10
npm run cli -- distribution approve DRAFT_UUID --review FINGERPRINT --period 10
npm run cli -- distribution show DRAFT_UUID
```

The review command reads the draft and ledger without reserving funds.
The fingerprint compares inputs. It grants no permissions and attests no
funds. Approval requires the existing operator identity and funding checks.
The transaction locks the project and draft, recalculates from stored data
and compares the fingerprint before writing any allocation. A different
draft, label, amount, cutoff, eligible event set or applicable policy requires
another review. Never reuse the fingerprint on another draft.

- Omit both period selectors to review and approve current lifetime credits,
  including pending awards and reversals. The original one-argument approval
  still works on lifetime projects and computes directly at approval time.
  It does not compare against an earlier preview.
- An active split policy requires an explicit closed-period review. The
  revision at the selected close governs, even when a later policy is active.
  Later closes and unassigned events do not alter a historical calculation.
- A no-revenue close advances the lookback and remains available for simulation.
  Only a revenue close can serve as the explicit approval cutoff. Marking a
  close as revenue supplies no funding. Each draft has its own funding checks.
  The cutoff is not a unique payment reference. Separate drafts may use it.

The trusted operator can inspect `period.approval_basis` via `distribution show`.
This stores the version, draft, credit inputs, applicable policy, full allocation
and review fingerprint. Split records retain both budgets and window points.
Amounts and positive obligations reconcile before approval. Zero-cent rows stay
in the snapshot without an obligation. Positive obligations start held. No
transfer runs. Earlier approvals retain their original rows and a null basis.
If an outcome is uncertain, inspect the same draft before any further action.

## Implementation 05 · Local TEST management

The contribution reference application mounts `DistributionManagement` from
`openpayables/react` after project scoring. The host supplies the data and
actions from `openpayables/browser`. Only its project lead session also has
the matching operator scope. Resolve both scopes on the server. Never use
browser input to select a project, actor or account.

- **Project distribution settings** keep lifetime as the default. Saving a
  change requires a reason and the current revision. Each closed period keeps
  its own policy.
- **Contribution periods** show the open ordinal, unreversed new awards and
  net points. Reversals of earlier work can make the net negative. Confirmation
  checks the ordinal, revision and complete event count, including reversals.
  A close without revenue still advances the window and creates no obligation.
- **Distribution review** accepts a USD pool and a revenue-bearing cutoff,
  or current balances under lifetime. Search and paging affect visible rows
  only. Review writes nothing. Approval creates the draft, rechecks funding
  and the complete calculation, and seals the snapshot in one transaction.
  Positive shares become held TEST obligations. No transfer is requested.

Each review has its own ID. Replaying an approved ID cannot reserve twice.
A new review is a separate potential distribution, even at the same cutoff.
After an uncertain response, refresh and reconcile history before starting
another review. History loads saved amounts by ID on demand. Names come
from current membership. Older snapshots without a basis have no revision.
The reference app loads summaries and pages each requested allocation in
the browser. It seeds a synthetic $2,500 TEST attestation in each new project.
It supplies no Stripe provider and cannot approve provider-dependent funding.

## Restricted database roles

After migration 022, apply or reapply `sql/deployment/distribution_role_grants.sql` for an authorized contribution writer with the earlier grants. The open-period count needs `SELECT (reversal_of)` on credit events to exclude reversed awards. No extra write or funding access is required.

Use the writer for lead settings and closure. The combined panel, review and approval also need a trusted operator service with project funding and snapshot access. Use the operator connection only after verifying both roles for the same project and actor. Keep the reference application's owner login confined to local TEST.

An operator provisioned before 021 needs SELECT on `openpayables.distribution_policy_revisions`, `openpayables.contribution_periods` and `openpayables.contribution_period_events`. Verify access to `distribution_periods.approval_basis` for TEST approval. Leave direct period and policy writes disabled. Keep the application reader's column grants unchanged.
