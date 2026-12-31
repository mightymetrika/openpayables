import { createHash } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { previewDistribution, type PeriodCredit } from "../../core/distribution-policy.js";
import { allocateCents } from "../../core/allocation.js";

/** Same pinned policy, event membership and arithmetic for previews and locked TEST approval. */
export async function closedDistribution(db: Pool | PoolClient, projectId: string, cents: number, period: number) {
  if (!Number.isInteger(period) || period < 1 || period > 2147483647) {
    throw new Error("Expected a positive contribution period number");
  }
  if (!Number.isSafeInteger(cents) || cents <= 0) {
    throw new Error("Preview pool must be a positive safe integer of USD cents");
  }
  const { rows } = await db.query(
    `SELECT p.label, p.revenue_status, p.policy_revision, r.mode, r.historical_bps, r.recent_periods,
            m.period, e.id, e.contributor_id, e.points_delta, e.reversal_of, c.display_name
     FROM openpayables.contribution_periods p
     JOIN openpayables.distribution_policy_revisions r
       ON r.project_id=p.project_id AND r.revision=p.policy_revision
     LEFT JOIN openpayables.contribution_period_events m
       ON m.project_id=p.project_id AND m.period<=p.period
     LEFT JOIN openpayables.credit_events e ON e.project_id=m.project_id AND e.id=m.event_id
     LEFT JOIN openpayables.contributors c ON c.id=e.contributor_id
     WHERE p.project_id=$1 AND p.period=$2 ORDER BY e.id`, [projectId, period],
  );
  const cutoff = rows[0];
  if (!cutoff) throw new Error("Closed contribution period not found for project");
  const names = new Map<string, string>();
  const events: PeriodCredit[] = rows.filter(row => row.period !== null).map(row => {
    names.set(row.contributor_id, row.display_name);
    return { projectId, period: row.period, id: row.id, contributorId: row.contributor_id,
      pointsDelta: row.points_delta, reversalOf: row.reversal_of };
  });
  const preview = previewDistribution({ projectId, poolCents: cents, period, events,
    policy: cutoff.mode === "lifetime" ? { mode: "lifetime" } :
      { mode: cutoff.mode, historicalBps: cutoff.historical_bps, recentPeriods: cutoff.recent_periods },
  });
  return { preview, names, events, label: String(cutoff.label),
    revenueStatus: String(cutoff.revenue_status), policyRevision: Number(cutoff.policy_revision) };
}

export interface DraftReview {
  fingerprint: string;
  period?: number;
}

interface Draft {
  id: string;
  label: string;
  project_id: string;
  amount_cents: string;
  status: string;
}

async function allocationBasis(db: Pool | PoolClient, projectId: string, cents: number, period?: number) {
  if (period !== undefined) {
    const { preview, events, label, revenueStatus, policyRevision } =
      await closedDistribution(db, projectId, cents, period);
    if (revenueStatus !== "revenue") throw new Error("No-revenue periods are preview only");
    const { hypothetical, projectId: scope, poolCents, ...calculation } = preview;
    if (!hypothetical || scope !== projectId || poolCents !== cents) throw new Error("Mismatched draft calculation");
    return { source: "closed" as const, policyRevision, label, revenueStatus, events, ...calculation };
  }

  // One statement fixes current policy and lifetime ledger at the same instant.
  const { rows } = await db.query(
    `SELECT r.revision,r.mode,e.id,e.contributor_id,e.points_delta,e.reversal_of
     FROM (SELECT revision,mode FROM openpayables.distribution_policy_revisions
           WHERE project_id=$1 ORDER BY revision DESC LIMIT 1) r
     LEFT JOIN openpayables.credit_events e ON e.project_id=$1 ORDER BY e.id`, [projectId],
  );
  if (rows[0]?.mode !== "lifetime") throw new Error("Review a closed contribution period for split approval");
  const balances = new Map<string, number>();
  const events: Omit<PeriodCredit, "projectId" | "period">[] = rows.filter(row => row.id !== null).map(row => {
    balances.set(row.contributor_id, (balances.get(row.contributor_id) ?? 0) + row.points_delta);
    return { id: row.id, contributorId: row.contributor_id, pointsDelta: row.points_delta, reversalOf: row.reversal_of };
  });
  const allocations = allocateCents(cents, [...balances].map(([contributorId, points]) => ({ contributorId, points })));
  return { source: "current" as const, policyRevision: Number(rows[0].revision), mode: "lifetime" as const,
    events, allocations };
}

export async function reviewDraft(db: Pool | PoolClient, draft: Draft, period?: number) {
  if (draft.status !== "draft") throw new Error("Distribution period already approved");
  const poolCents = Number(draft.amount_cents);
  const basis = await allocationBasis(db, draft.project_id, poolCents, period);
  const allocated = basis.allocations.reduce((sum, row) => sum + BigInt(row.amountCents), 0n);
  if (allocated !== BigInt(poolCents)) throw new Error("Allocation does not reconcile to draft");
  const snapshot = { version: 1, periodId: draft.id, projectId: draft.project_id, draftLabel: draft.label,
    currency: "usd", poolCents, ...basis };
  // Equality check only. Operator authorization and funding checks remain independent.
  const fingerprint = createHash("sha256").update(JSON.stringify(snapshot)).digest("hex");
  return { ...snapshot, fingerprint };
}
