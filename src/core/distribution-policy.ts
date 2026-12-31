import { allocateCents, type MoneyAllocation } from "./allocation.js";

/** A preview uses the complete approved ledger for one project through one cutoff.
 * Periods are one-based. The caller supplies period membership, never bank dates. */
export interface PeriodCredit {
  projectId: string;
  id: string;
  contributorId: string;
  period: number;
  pointsDelta: number;
  reversalOf?: string | null;
}

export type DistributionPolicy =
  | { mode: "lifetime" }
  | { mode: "split"; historicalBps: number; recentPeriods: number };

export interface DistributionInput {
  projectId: string;
  period: number;
  poolCents: number;
  policy: DistributionPolicy;
  events: readonly PeriodCredit[];
}

interface WindowPoints {
  historicalPoints: number;
  recentPoints: number;
}

interface WindowAmounts extends WindowPoints {
  historicalCents: number;
  recentCents: number;
}

export interface SplitAllocation extends MoneyAllocation, WindowAmounts {}

interface PreviewBasis {
  projectId: string;
  period: number;
  poolCents: number;
  totalPoints: number;
  hypothetical: true;
}

export type DistributionPreview = PreviewBasis & (
  | { mode: "lifetime"; allocations: MoneyAllocation[] }
  | (WindowAmounts & {
      mode: "split";
      historicalBps: number;
      recentPeriods: number;
      historicalThrough: number;
      recentFrom: number;
      fallback: "no-history" | "no-recent" | null;
      allocations: SplitAllocation[];
    })
);

function positive(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0;
}

function hasId(value: string): boolean {
  return typeof value === "string" && value.trim() !== "" && !value.includes("\0");
}

/** Reject stale split settings when switching to lifetime. */
export function validateDistributionPolicy(policy: DistributionPolicy): DistributionPolicy {
  if (!policy || typeof policy !== "object" || Array.isArray(policy) || !Object.hasOwn(policy, "mode")) {
    throw new Error("Expected a distribution policy");
  }
  if (policy.mode === "lifetime" && Object.keys(policy).length === 1) return { mode: "lifetime" };
  if (policy.mode !== "split" || Object.keys(policy).length !== 3 ||
      !Object.hasOwn(policy, "historicalBps") || !Object.hasOwn(policy, "recentPeriods")) {
    throw new Error("Invalid distribution policy fields");
  }
  const { historicalBps, recentPeriods } = policy;
  if (!Number.isSafeInteger(historicalBps) || historicalBps < 0 || historicalBps > 10_000) {
    throw new Error("Historical share must be 0 to 10000 integer basis points");
  }
  if (!positive(recentPeriods)) throw new Error("Recent periods must be a positive integer");
  return { mode: "split", historicalBps, recentPeriods };
}

/** A reversal cancels its original award, even across a window boundary.
 * Build the index first so row order within the input cannot change the answer. */
function activeAwards({ projectId, period, events }: DistributionInput): PeriodCredit[] {
  if (!Array.isArray(events)) throw new Error("Expected an array of credit events");
  const ledger = new Map<string, PeriodCredit>();
  const reversed = new Set<string>();
  for (const event of events) {
    if (!event || event.projectId !== projectId || !hasId(event.id) || ledger.has(event.id) ||
        !hasId(event.contributorId) || !positive(event.period) || event.period > period ||
        !Number.isSafeInteger(event.pointsDelta) || event.pointsDelta === 0) {
      throw new Error("Invalid, duplicated or out-of-scope credit event");
    }
    if (event.pointsDelta > 0 && event.reversalOf != null) throw new Error("Award cannot reverse a credit");
    ledger.set(event.id, event);
  }
  for (const event of ledger.values()) {
    if (event.pointsDelta > 0) continue;
    const target = event.reversalOf;
    const award = target == null ? undefined : ledger.get(target);
    if (!award || reversed.has(award.id) || award.contributorId !== event.contributorId ||
        award.period > event.period || award.pointsDelta !== -event.pointsDelta) {
      throw new Error("Expected one exact reversal of an existing award");
    }
    reversed.add(award.id);
  }
  return [...ledger.values()].filter(event => event.pointsDelta > 0 && !reversed.has(event.id));
}

/** No I/O, funding check, reservation or mutation. Zero-cent rows remain explainable. */
export function previewDistribution(input: DistributionInput): DistributionPreview {
  const { projectId, period, poolCents } = input;
  if (!hasId(projectId) || !positive(period) || !positive(poolCents)) {
    throw new Error("Expected a project, positive period and positive integer pool in cents");
  }
  const policy = validateDistributionPolicy(input.policy);
  const historicalThrough = policy.mode === "split" ? Math.max(0, period - policy.recentPeriods) : period;
  const people = new Map<string, WindowPoints>();
  let historicalPoints = 0;
  let recentPoints = 0;
  for (const award of activeAwards(input)) {
    const row = people.get(award.contributorId) ?? { historicalPoints: 0, recentPoints: 0 };
    if (award.period <= historicalThrough) {
      row.historicalPoints += award.pointsDelta;
      historicalPoints += award.pointsDelta;
    } else {
      row.recentPoints += award.pointsDelta;
      recentPoints += award.pointsDelta;
    }
    people.set(award.contributorId, row);
  }
  const totalPoints = historicalPoints + recentPoints;
  if (!positive(totalPoints)) throw new Error("Expected a positive safe total of contribution credits");
  const basis: PreviewBasis = { projectId, period, poolCents, totalPoints, hypothetical: true };
  const ids = [...people.keys()].sort();
  function allocate(cents: number, key: keyof WindowPoints) {
    if (cents === 0) return [];
    return allocateCents(cents, ids.map(contributorId => ({
      contributorId, points: people.get(contributorId)![key],
    })));
  }
  if (policy.mode === "lifetime") {
    return { ...basis, mode: "lifetime", allocations: allocate(poolCents, "historicalPoints") };
  }

  // Floor the historical budget once. Every remaining cent goes to the recent budget.
  const fallback = !historicalPoints ? "no-history" : !recentPoints ? "no-recent" : null;
  const historicalCents = fallback === "no-history" ? 0 : fallback === "no-recent" ? poolCents :
    Number(BigInt(poolCents) * BigInt(policy.historicalBps) / 10_000n);
  const recentCents = poolCents - historicalCents;
  const history = new Map(allocate(historicalCents, "historicalPoints").map(x => [x.contributorId, x.amountCents]));
  const recent = new Map(allocate(recentCents, "recentPoints").map(x => [x.contributorId, x.amountCents]));
  const allocations = ids.map(contributorId => {
    const row = people.get(contributorId)!;
    const h = history.get(contributorId) ?? 0;
    const r = recent.get(contributorId) ?? 0;
    return {
      contributorId, ...row, points: row.historicalPoints + row.recentPoints,
      historicalCents: h, recentCents: r, amountCents: h + r,
    };
  });
  return {
    ...basis, ...policy, historicalThrough, recentFrom: historicalThrough + 1, fallback,
    historicalPoints, recentPoints, historicalCents, recentCents, allocations,
  };
}
