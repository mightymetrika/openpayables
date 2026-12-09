/** Browser-only contract; no server dependencies. */
export { AWARD_POINTS, type AwardSize } from "../core/credits.js";
import type { AwardSize } from "../core/credits.js";
export interface ContributionCategory { code: string; description: string }
export interface ContributionInput { category: string; description: string; evidenceRef: string }
export interface ContributionDecision {
  outcome: "approved" | "declined";
  awardSize: AwardSize | null;
  reason: string;
  decidedBy: string;
  creditEventId: string | null;
  decidedAt: string;
}
export interface ContributionSubmission extends ContributionInput {
  id: string;
  projectId: string;
  contributorId: string;
  displayName: string;
  submittedAt: string;
  decision: ContributionDecision | null;
}
export interface ContributionReviewInput { submissionId: string; reason: string; awardSize: AwardSize | null }
/** Structural subset of the existing server read model, without financial information. */
export interface ContributionDashboardData {
  displayName: string;
  points: number;
  recentCredits: { id: string; category: string; pointsDelta: number; reason: string; at: string }[];
  submissions: ContributionSubmission[];
}

export interface ReviewCreditEvidence { id: string; source: string; sourceId: string; category: string; pointsDelta: number; reason: string }

export type { VoteChoice, VoteTally } from "../core/voting.js";
import type { VoteChoice, VoteTally } from "../core/voting.js";
export interface GovernanceProposal {
  id: string; title: string; description: string; status: "open" | "closed";
  openedAt: string; closedAt: string | null; tally: VoteTally;
  myWeight: number; myVote: VoteChoice | null;
  collective: null | { submissionId: string; recipientName: string; evidenceRef: string; awardSize: AwardSize; reason: string; deadline: string; outcome: "approved" | "declined" | null; creditEventId: string | null };
  canVote: boolean; canFinalize: boolean;
  cancellation?: AwardCancellation | null;
}

export type ApprovalPolicy = "operator_only" | "flexible" | "collective_required";
export interface ApprovalPolicyChange {
  revision: number; previousMode: ApprovalPolicy; mode: ApprovalPolicy;
  changedBy: string; reason: string; changedAt: string;
}
export interface ProjectApprovalPolicy {
  mode: ApprovalPolicy; revision: number; history: ApprovalPolicyChange[];
}
export interface ApprovalPolicyInput { mode: ApprovalPolicy; expectedRevision: number; reason: string }
export interface AwardCancellation { cancelledBy: string; reason: string; cancelledAt: string }
