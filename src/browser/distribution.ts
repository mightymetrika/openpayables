import type { DistributionPolicy, SplitAllocation } from "../core/distribution-policy.js";
import type { MoneyAllocation } from "../core/allocation.js";

type Revision = { policy: DistributionPolicy; revision: number; reason: string };
type Period = {
  period: number; label: string; policyRevision: number;
  revenueStatus: "revenue" | "no_revenue"; points: number;
};
export interface DistributionPanel {
  current: Revision;
  policies: Revision[];
  nextPeriod: number;
  pendingEvents: number;
  approvedCount: number;
  pendingPoints: number;
  periods: Period[];
  availableCents: number;
  history: { id: string; label: string; poolCents: number; revision: number | null; status: string }[];
}
export type DistributionResult = {
  poolCents: number; totalPoints: number; policyRevision: number | null;
} & (
  | { mode: "lifetime"; allocations: (MoneyAllocation & { displayName: string })[] }
  | { mode: "split"; historicalBps: number; recentPeriods: number; historicalThrough: number;
      recentFrom: number; period: number; historicalCents: number; recentCents: number;
      fallback: "no-history" | "no-recent" | null;
      allocations: (SplitAllocation & { displayName: string })[] }
);
export interface DistributionReview {
  id: string; poolCents: number; period?: number; fingerprint: string;
}
export interface DistributionActions {
  change(input: { expectedRevision: number; policy: DistributionPolicy; reason: string }): Promise<void>;
  close(input: { expectedPeriod: number; expectedRevision: number; expectedEvents: number;
    label: string; revenueStatus: Period["revenueStatus"] }): Promise<void>;
  review(input: { poolCents: number; period?: number }): Promise<{ ticket: DistributionReview; result: DistributionResult }>;
  approve(input: DistributionReview): Promise<void>;
  history(id: string): Promise<DistributionResult>;
}
