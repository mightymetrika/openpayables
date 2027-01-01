/** Trusted host-server API: scopes must be resolved by the adopting server. */
import { randomUUID } from "node:crypto";
import { OpenPayablesFinance } from "../storage/postgres/finance.js";
import { reviewDraft } from "../storage/postgres/distribution.js";
import type { DistributionPanel, DistributionResult, DistributionReview } from "../browser/index.js";
import type { MoneyAllocation } from "../core/allocation.js";
import { validateDistributionPolicy, type DistributionPolicy } from "../core/distribution-policy.js";
import type { PoolClient } from "pg";
import { createPool } from "../storage/postgres/connection.js";
import { insertCreditAward, insertProposal } from "../storage/postgres/repository.js";
import { defaultScoringConfig, validateScoringConfig, validateScoringRevision, type ProjectScoringPolicy, type ScoringPolicyInput, type ScoringPolicyChange } from "../core/scoring.js";
import { compileFormulaLookup, sameScoringInputs, type ScoringInputs } from "../core/formula.js";
import { tallyVotes, type VoteChoice } from "../core/voting.js";
import type { AwardSize, GovernanceProposal, ApprovalPolicy, ApprovalPolicyChange, ProjectApprovalPolicy, ApprovalPolicyInput } from "../browser/index.js";
import type { ContributionScope, ContributorScope, OperatorScope } from "./contributions.js";
/** The host explicitly authorizes a project lead, independently of ordinary operators. */
export type ProjectLeadScope = { role: "lead"; projectId: string; leadId: string };
function lead(scope: ProjectLeadScope) {
    if (scope?.role !== "lead") throw new Error("Project lead authorization required");
    return { p: text(scope.projectId, "project ID"), actor: text(scope.leadId, "lead ID") };
}
function text(v: unknown, label: string, max = 1000): string {
    if (typeof v !== "string" || !v.trim() || v.trim().length > max || v.includes("\0"))
        throw new Error(`Invalid ${label}`);
    return v.trim();
}
function uuid(v: unknown): string { const id = text(v, "ID"); if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id))
    throw new Error("Invalid ID"); return id.toLowerCase(); }
function date(v: unknown): string { return new Date(v instanceof Date ? v.getTime() : String(v)).toISOString(); }
const select = `SELECT p.*, a.submission_id,a.award_size,a.proposed_points,a.scoring_revision,a.scoring_inputs,a.reason,a.deadline,s.evidence_ref,c.display_name AS recipient_name,d.outcome,d.credit_event_id, x.cancelled_by,x.reason AS cancellation_reason,x.cancelled_at
 FROM openpayables.proposals p LEFT JOIN openpayables.collective_award_proposals a ON a.proposal_id=p.id
 LEFT JOIN openpayables.contribution_submissions s ON s.id=a.submission_id LEFT JOIN openpayables.contributors c ON c.id=s.contributor_id
 LEFT JOIN openpayables.contribution_submission_decisions d ON d.governance_proposal_id=p.id
 LEFT JOIN openpayables.collective_award_cancellations x ON x.proposal_id=p.id`;
export type { DistributionPolicy } from "../core/distribution-policy.js";
function distributionIndex(value: number) {
    if (!Number.isInteger(value) || value < 0 || value > 2147483647) throw new Error("Invalid distribution index");
    return value;
}
function distributionRevision(row: Record<string, unknown>) {
    const policy: DistributionPolicy = row.mode === "lifetime" ? { mode: "lifetime" } : {
        mode: "split", historicalBps: Number(row.historical_bps), recentPeriods: Number(row.recent_periods),
    };
    return { policy, revision: Number(row.revision), changedBy: String(row.changed_by),
        reason: String(row.reason), changedAt: date(row.changed_at) };
}
function closedPeriod(row: Record<string, unknown>) {
    return { period: Number(row.period), policyRevision: Number(row.policy_revision), label: String(row.label),
        revenueStatus: row.revenue_status as "no_revenue" | "revenue", closedBy: String(row.closed_by),
        closedAt: date(row.closed_at), eventCount: Number(row.event_count) };
}

type DistributionResultInput = Awaited<ReturnType<typeof reviewDraft>> |
    {mode:"lifetime"; policyRevision:null; poolCents:number; allocations:MoneyAllocation[]};

export class OpenPayablesGovernance {
    private readonly pool;
    constructor(connectionString: string) { this.pool = createPool(connectionString); }
    async close() { await this.pool.end(); }
    private async tx<T>(work: (db: PoolClient) => Promise<T>): Promise<T> { const db = await this.pool.connect(); try {
        await db.query("BEGIN ISOLATION LEVEL READ COMMITTED");
        const result = await work(db);
        await db.query("COMMIT");
        return result;
    }
    catch (e) {
        await db.query("ROLLBACK");
        throw e;
    }
    finally {
        db.release();
    } }
    private async scope(db: PoolClient, scope: ContributionScope, required?: "operator" | "contributor") {
        if (!scope || !(["operator", "contributor"].includes(scope.role)) || (required && scope.role !== required))
            throw new Error("Unauthorized governance scope");
        const p = text(scope.projectId, "project ID"), actor = scope.role === "operator" ? text(scope.operatorId, "operator ID") : text(scope.contributorId, "contributor ID");
        if (scope.role === "contributor" && (await db.query("SELECT 1 FROM openpayables.project_contributors WHERE project_id=$1 AND contributor_id=$2", [p, actor])).rowCount !== 1)
            throw new Error("Contributor not found in project");
        return { p, actor };
    }
    /** Host-resolved lead only. State and pending event count come from one database snapshot. */
    async getDistributionState(scope: ProjectLeadScope) {
        const { p } = lead(scope);
        const { rows } = await this.pool.query(
            `SELECT r.*,
              (SELECT coalesce(max(period),0)+1 FROM openpayables.contribution_periods WHERE project_id=$1) AS next_period, counts.*
             FROM openpayables.distribution_policy_revisions r
             CROSS JOIN (SELECT count(*) AS pending,coalesce(sum(e.points_delta),0) AS points,
                count(*) FILTER (WHERE e.points_delta>0 AND NOT EXISTS
                  (SELECT FROM openpayables.credit_events rev WHERE rev.reversal_of=e.id)) AS awards
               FROM openpayables.credit_events e WHERE e.project_id=$1 AND NOT EXISTS
                (SELECT FROM openpayables.contribution_period_events m WHERE m.event_id=e.id)) counts
             WHERE r.project_id=$1 ORDER BY revision DESC LIMIT 1`, [p]);
        if (!rows.length) throw new Error("Project not found");
        return { current: distributionRevision(rows[0]), nextPeriod: Number(rows[0].next_period),
            pendingEvents: Number(rows[0].pending), approvedCount:Number(rows[0].awards), pendingPoints:Number(rows[0].points) };
    }

    private distributionActor(scope: ProjectLeadScope, operator: OperatorScope) {
        const identity = lead(scope);
        if (operator?.role !== "operator" || operator.projectId !== identity.p || operator.operatorId !== identity.actor)
            throw new Error("Matching operator authorization required");
        return identity;
    }

    async distributionPanel(scope: ProjectLeadScope, operator: OperatorScope): Promise<DistributionPanel> {
        const { p } = this.distributionActor(scope, operator);
        const [state, revisions, periods, history, funding] = await Promise.all([
            this.getDistributionState(scope),
            this.pool.query("SELECT * FROM openpayables.distribution_policy_revisions WHERE project_id=$1 ORDER BY revision DESC", [p]),
            this.pool.query(`SELECT c.period,c.label,c.policy_revision,c.revenue_status,coalesce(sum(e.points_delta),0) AS points
                FROM openpayables.contribution_periods c
                LEFT JOIN openpayables.contribution_period_events m USING(project_id,period)
                LEFT JOIN openpayables.credit_events e ON e.project_id=c.project_id AND e.id=m.event_id
                WHERE c.project_id=$1 GROUP BY c.project_id,c.period ORDER BY c.period DESC`, [p]),
            this.pool.query(`SELECT d.id,d.label,d.amount_cents,d.approval_basis->>'policyRevision' AS revision,
                d.approval_basis->>'source' AS source,d.approval_basis->>'label' AS cutoff,
                CASE WHEN bool_and(o.status='held') THEN 'Held' ELSE 'Approved' END AS state
                FROM openpayables.distribution_periods d
                LEFT JOIN openpayables.distribution_obligations o ON o.period_id=d.id
                WHERE d.project_id=$1 AND d.status='approved' GROUP BY d.id ORDER BY d.approved_at DESC,d.id`, [p]),
            new OpenPayablesFinance(this.pool).fundingStatus(p),
        ]);
        return { ...state, availableCents: funding.remainingCents, policies: revisions.rows.map(distributionRevision),
            periods: periods.rows.map(x => ({ period:x.period, label:x.label, policyRevision:x.policy_revision,
                revenueStatus:x.revenue_status, points:Number(x.points) })),
            history: history.rows.map(x => ({ id:x.id, label:x.cutoff ?? (x.source==="current"?"Current lifetime":x.label),
                poolCents:Number(x.amount_cents), revision:x.revision===null?null:Number(x.revision), status:x.state })),
        };
    }

    private async namedDistribution(p: string, basis: DistributionResultInput): Promise<DistributionResult> {
        const { rows } = await this.pool.query(`SELECT c.id,c.display_name FROM openpayables.project_contributors pc
            JOIN openpayables.contributors c ON c.id=pc.contributor_id WHERE pc.project_id=$1`, [p]);
        const names = new Map<string,string>(rows.map(row => [row.id,row.display_name]));
        const named = <T extends MoneyAllocation>(a:T) => ({...a, displayName:names.get(a.contributorId) ?? a.contributorId});
        const shared = { poolCents:basis.poolCents, policyRevision:basis.policyRevision,
            totalPoints:basis.allocations.reduce((sum,a)=>sum+a.points,0) };
        if (basis.mode==="lifetime") return {...shared,mode:"lifetime",allocations:basis.allocations.map(named)};
        return {...shared,mode:"split",historicalBps:basis.historicalBps,recentPeriods:basis.recentPeriods,
            historicalThrough:basis.historicalThrough,recentFrom:basis.recentFrom,period:basis.period,
            historicalCents:basis.historicalCents,recentCents:basis.recentCents,fallback:basis.fallback,
            allocations:basis.allocations.map(named)};
    }

    async reviewDistribution(scope: ProjectLeadScope, operator: OperatorScope, poolCents: number, period?: number) {
        const { p } = this.distributionActor(scope, operator);
        if (!Number.isSafeInteger(poolCents) || poolCents <= 0) throw new Error("Invalid pool amount");
        const id = randomUUID();
        const basis = await reviewDraft(this.pool, { project_id:p, id, label:"Review "+id,
            amount_cents:String(poolCents), status:"draft" }, period);
        return { ticket:{id, poolCents, period, fingerprint:basis.fingerprint}, result:await this.namedDistribution(p,basis) };
    }

    async approveDistribution(scope: ProjectLeadScope, operator: OperatorScope, ticket: DistributionReview) {
        const { p, actor } = this.distributionActor(scope, operator);
        if (!ticket || typeof ticket.id !== "string" || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(ticket.id))
            throw new Error("Invalid review ID");
        await new OpenPayablesFinance(this.pool).approveReviewedPool(p,actor,ticket);
    }

    async distributionHistoryEntry(scope: ProjectLeadScope, operator: OperatorScope, id: string) {
        const { p } = this.distributionActor(scope, operator);
        const { rows } = await this.pool.query(`SELECT approval_basis,amount_cents FROM openpayables.distribution_periods
            WHERE id=$1 AND project_id=$2 AND status='approved'`, [id,p]);
        if (!rows.length) throw new Error("Distribution not found");
        if (rows[0].approval_basis) return this.namedDistribution(p,rows[0].approval_basis);
        const old = await this.pool.query(`SELECT contributor_id,points,amount_cents FROM openpayables.distribution_snapshot
            WHERE period_id=$1 ORDER BY contributor_id`, [id]);
        return this.namedDistribution(p,{mode:"lifetime",policyRevision:null,poolCents:Number(rows[0].amount_cents),
            allocations:old.rows.map(x=>({contributorId:x.contributor_id,points:Number(x.points),amountCents:Number(x.amount_cents)}))});
    }

    async listDistributionPolicies(scope: ProjectLeadScope, offset = 0) {
        const { p } = lead(scope);
        const result = await this.pool.query(
            `SELECT * FROM openpayables.distribution_policy_revisions WHERE project_id=$1
             ORDER BY revision DESC LIMIT 50 OFFSET $2`, [p, distributionIndex(offset)]);
        return result.rows.map(distributionRevision);
    }

    async changeDistributionPolicy(scope: ProjectLeadScope, input: {
        policy: DistributionPolicy; expectedRevision: number; reason: string;
    }) {
        const { p, actor } = lead(scope);
        const policy = validateDistributionPolicy(input.policy);
        const split = policy.mode === "split" ? policy : null;
        if (split) distributionIndex(split.recentPeriods);
        const result = await this.pool.query(
            "SELECT * FROM openpayables.change_distribution_policy($1,$2,$3,$4,$5,$6,$7)",
            [p, actor, distributionIndex(input.expectedRevision), policy.mode, split?.historicalBps ?? null,
             split?.recentPeriods ?? null, text(input.reason, "reason", 4000)]);
        return distributionRevision(result.rows[0]);
    }

    async listContributionPeriods(scope: ProjectLeadScope, offset = 0) {
        const { p } = lead(scope);
        const result = await this.pool.query(
            `SELECT c.*, (SELECT count(*) FROM openpayables.contribution_period_events m
                WHERE m.project_id=c.project_id AND m.period=c.period) AS event_count
             FROM openpayables.contribution_periods c WHERE c.project_id=$1
             ORDER BY c.period DESC LIMIT 50 OFFSET $2`, [p, distributionIndex(offset)]);
        return result.rows.map(closedPeriod);
    }

    async closeContributionPeriod(scope: ProjectLeadScope, input: {
        expectedRevision: number; expectedPeriod: number; expectedEvents: number;
        label: string; revenueStatus: "no_revenue" | "revenue";
    }) {
        const { p, actor } = lead(scope);
        if (input.revenueStatus !== "no_revenue" && input.revenueStatus !== "revenue")
            throw new Error("Invalid revenue status");
        if (!Number.isSafeInteger(input.expectedEvents) || input.expectedEvents < 0 || input.expectedPeriod < 1)
            throw new Error("Invalid period or pending event count");
        const result = await this.pool.query(
            "SELECT * FROM openpayables.close_contribution_period($1,$2,$3,$4,$5,$6,$7)",
            [p, actor, distributionIndex(input.expectedRevision), distributionIndex(input.expectedPeriod),
             text(input.label, "period label", 200), input.revenueStatus, input.expectedEvents]);
        return closedPeriod({ ...result.rows[0], event_count: input.expectedEvents });
    }

    private async policyHistory(db: PoolClient, p: string, offset: number): Promise<ApprovalPolicyChange[]> {
        if (!Number.isSafeInteger(offset) || offset < 0) throw new Error("Invalid offset");
        const rows = (await db.query(`SELECT * FROM openpayables.project_approval_policy_history WHERE project_id=$1 ORDER BY revision DESC LIMIT 50 OFFSET $2`, [p, offset])).rows;
        return rows.map(r => ({revision:Number(r.revision),previousMode:r.previous_mode as ApprovalPolicy,mode:r.mode as ApprovalPolicy,changedBy:String(r.changed_by),reason:String(r.reason),changedAt:date(r.changed_at)}));
    }
    private async policy(db: PoolClient, p: string): Promise<ProjectApprovalPolicy> {
        const row = (await db.query("SELECT mode,revision FROM openpayables.project_approval_policies WHERE project_id=$1",[p])).rows[0];
        if (!row) throw new Error("Project not found");
        return {mode:row.mode as ApprovalPolicy,revision:Number(row.revision),history:await this.policyHistory(db,p,0)};
    }
    async getApprovalPolicy(scope: ContributionScope | ProjectLeadScope): Promise<ProjectApprovalPolicy> {
        return this.tx(async db => { await db.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY"); const {p}=scope?.role==="lead"?lead(scope):await this.scope(db,scope); return this.policy(db,p); });
    }
    async listPolicyChanges(scope: ContributionScope | ProjectLeadScope, offset=0): Promise<ApprovalPolicyChange[]> {
        return this.tx(async db => { await db.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY"); const {p}=scope?.role==="lead"?lead(scope):await this.scope(db,scope); await this.policy(db,p); return this.policyHistory(db,p,offset); });
    }
    async changeApprovalPolicy(scope: ProjectLeadScope, input: ApprovalPolicyInput): Promise<ProjectApprovalPolicy> {
        const {p,actor}=lead(scope), why=text(input?.reason,"policy change reason",4000);
        if (!["operator_only","flexible","collective_required"].includes(input.mode) || !Number.isSafeInteger(input.expectedRevision) || input.expectedRevision<0 || input.expectedRevision>=2147483647) throw new Error("Invalid approval policy change");
        return this.tx(async db=>{
            const result=await db.query(`UPDATE openpayables.project_approval_policies SET mode=$2,revision=revision+1,changed_by=$3,reason=$4 WHERE project_id=$1 AND revision=$5 AND mode<>$2`,[p,input.mode,actor,why,input.expectedRevision]);
            if(result.rowCount!==1) throw new Error("Approval policy changed, unchanged, or project not found; refresh before retrying");
            return this.policy(db,p);
        });
    }
    private async scoringPolicy(db: PoolClient, p: string): Promise<ProjectScoringPolicy> {
        if (!(await db.query("SELECT 1 FROM openpayables.project_approval_policies WHERE project_id=$1",[p])).rowCount) throw new Error("Project not found");
        const rows=(await db.query("SELECT mode,revision,default_points,category_points,formula,changed_by,reason,changed_at FROM openpayables.project_scoring_policies WHERE project_id=$1 ORDER BY revision DESC LIMIT 50",[p])).rows;
        const history: ScoringPolicyChange[]=rows.map(r=>({...validateScoringConfig({mode:r.mode,defaultPoints:r.default_points,categoryPoints:r.category_points,formula:r.formula??undefined}),revision:Number(r.revision),changedBy:String(r.changed_by),reason:String(r.reason),changedAt:date(r.changed_at)}));
        const current=history[0];
        return current?{mode:current.mode,defaultPoints:current.defaultPoints,categoryPoints:current.categoryPoints,...(current.formula?{formula:current.formula}:{}),revision:current.revision,history}:{...defaultScoringConfig(),revision:0,history};
    }
    async getScoringPolicy(scope: ContributionScope | ProjectLeadScope): Promise<ProjectScoringPolicy> {
        return this.tx(async db=>{await db.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");const {p}=scope?.role==="lead"?lead(scope):await this.scope(db,scope);return this.scoringPolicy(db,p);});
    }
    async changeScoringPolicy(scope: ProjectLeadScope, input: ScoringPolicyInput): Promise<ProjectScoringPolicy> {
        const {p,actor}=lead(scope), why=text(input?.reason,"scoring policy change reason",4000), config=validateScoringConfig(input), expected=validateScoringRevision(input.expectedRevision);
        if(expected===2147483647)throw new Error("Invalid scoring revision");
        const lookup=config.formula?compileFormulaLookup(config.formula):null;
        return this.tx(async db=>{
            await db.query(`INSERT INTO openpayables.project_scoring_policies(project_id,revision,mode,default_points,category_points,changed_by,reason,formula,formula_lookup) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,[p,expected+1,config.mode,JSON.stringify(config.defaultPoints),JSON.stringify(config.categoryPoints),actor,why,config.formula?JSON.stringify(config.formula):null,lookup?JSON.stringify(lookup):null]);
            return this.scoringPolicy(db,p);
        });
    }
    async cancelAwardProposal(scope: ProjectLeadScope, proposalId: string, reason: string): Promise<GovernanceProposal> {
        const {p,actor}=lead(scope), id=uuid(proposalId), why=text(reason,"cancellation reason",4000);
        const viewScope: OperatorScope={role:"operator",projectId:p,operatorId:actor};
        return this.tx(async db=>{
            const link=(await db.query("SELECT submission_id FROM openpayables.collective_award_proposals WHERE project_id=$1 AND proposal_id=$2",[p,id])).rows[0];
            if(!link) throw new Error("Collective proposal not found in project");
            await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",[`openpayables:submission:${String(link.submission_id)}`]);
            // Serialize cancellation with voting and finalization (same lock order).
            await db.query("SELECT status FROM openpayables.proposals WHERE id=$1 AND project_id=$2 FOR UPDATE",[id,p]);
            const existing=await this.get(db,p,id,viewScope);
            if(existing.cancellation){
                if(existing.cancellation.cancelledBy!==actor || existing.cancellation.reason!==why) throw new Error("Collective proposal already cancelled with different immutable terms");
                return existing;
            }
            if(existing.status!=="open") throw new Error("Collective proposal cannot be cancelled after finalization");
            await db.query("INSERT INTO openpayables.collective_award_cancellations(proposal_id,cancelled_by,reason) VALUES($1,$2,$3)",[id,actor,why]);
            return this.get(db,p,id,viewScope);
        });
    }
    private async view(db: PoolClient, row: Record<string, unknown>, scope: ContributionScope): Promise<GovernanceProposal> {
        const id = String(row.id);
        const weights = (await db.query("SELECT contributor_id,weight FROM openpayables.proposal_weights WHERE proposal_id=$1", [id])).rows.map(w => ({ contributorId: String(w.contributor_id), weight: Number(w.weight) }));
        const ballots = (await db.query("SELECT contributor_id,choice FROM openpayables.ballots WHERE proposal_id=$1", [id])).rows.map(b => ({ contributorId: String(b.contributor_id), choice: b.choice as VoteChoice }));
        const tally = tallyVotes(weights, ballots), myId = scope.role === "contributor" ? scope.contributorId : null;
        const myWeight = weights.find(w => w.contributorId === myId)?.weight ?? 0, myVote = ballots.find(b => b.contributorId === myId)?.choice ?? null;
        const collective = row.submission_id == null ? null : { submissionId: String(row.submission_id), recipientName: String(row.recipient_name), evidenceRef: String(row.evidence_ref), awardSize: row.award_size as AwardSize, proposedPoints: row.proposed_points == null ? undefined : Number(row.proposed_points), scoringRevision: row.scoring_revision == null ? 0 : Number(row.scoring_revision), ...(row.scoring_inputs==null?{}:{scoringInputs:row.scoring_inputs as ScoringInputs}), reason: String(row.reason), deadline: date(row.deadline), outcome: row.outcome as "approved" | "declined" | null, creditEventId: row.credit_event_id == null ? null : String(row.credit_event_id) };
        const now = (await db.query("SELECT clock_timestamp() AS now")).rows[0].now as Date;
        const expired = collective !== null && now.getTime() >= Date.parse(collective.deadline);
        return { id, title: String(row.title), description: String(row.description), status: row.status as "open" | "closed", openedAt: date(row.opened_at), closedAt: row.closed_at == null ? null : date(row.closed_at), tally, myWeight, myVote, collective, cancellation: row.cancelled_at == null ? null : { cancelledBy: String(row.cancelled_by), reason: String(row.cancellation_reason), cancelledAt: date(row.cancelled_at) }, canVote: row.status === "open" && !expired && myWeight > 0 && myVote === null, canFinalize: scope.role === "operator" && row.status === "open" && (!collective || expired || tally.uncast === 0) };
    }
    private async get(db: PoolClient, p: string, id: string, scope: ContributionScope) { const r = await db.query(`${select} WHERE p.project_id=$1 AND p.id=$2`, [p, id]); if (r.rowCount !== 1)
        throw new Error("Proposal not found in project"); return this.view(db, r.rows[0], scope); }
    async listProposals(scope: ContributionScope, offset = 0) { if (!Number.isSafeInteger(offset) || offset < 0)
        throw new Error("Invalid offset"); return this.tx(async (db) => { await db.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY"); const { p } = await this.scope(db, scope); const r = await db.query(`${select} WHERE p.project_id=$1 ORDER BY p.opened_at DESC,p.id DESC LIMIT 50 OFFSET $2`, [p, offset]); const views: GovernanceProposal[] = []; for (const row of r.rows)
        views.push(await this.view(db, row, scope)); return views; }); }
    async listOpenAwardSubmissionIds(scope: OperatorScope): Promise<string[]> { return this.tx(async (db) => { const { p } = await this.scope(db, scope, "operator"); const r = await db.query(`SELECT a.submission_id FROM openpayables.collective_award_proposals a JOIN openpayables.proposals p ON p.id=a.proposal_id WHERE a.project_id=$1 AND p.status='open'`, [p]); return r.rows.map(row => String(row.submission_id)); }); }
    async openAdvisoryProposal(scope: OperatorScope, title: string, description: string) { return this.tx(async (db) => { const { p, actor } = await this.scope(db, scope, "operator"); const proposal = await insertProposal(db, p, text(title, "title"), text(description, "description", 4000), actor); return this.get(db, p, String(proposal.id), scope); }); }
    async openAwardProposal(scope: OperatorScope, submissionId: string, size: AwardSize, reason: string, expectedScoringRevision?: number, scoringInputs?: ScoringInputs) { const id = uuid(submissionId), why = text(reason, "reason", 4000); if(expectedScoringRevision!==undefined)validateScoringRevision(expectedScoringRevision); if (!["small", "medium", "large"].includes(size))
        throw new Error("Invalid award size"); return this.tx(async (db) => { const { p, actor } = await this.scope(db, scope, "operator"); await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [`openpayables:submission:${id}`]); const s = (await db.query("SELECT * FROM openpayables.contribution_submissions WHERE project_id=$1 AND id=$2", [p, id])).rows[0]; if (!s)
        throw new Error("Submission not found in project"); const previous = (await db.query("SELECT * FROM openpayables.collective_award_proposals WHERE submission_id=$1 AND NOT cancelled", [id])).rows[0]; if (previous) {
        if (previous.award_size !== size || previous.reason !== why || (expectedScoringRevision!==undefined && expectedScoringRevision!==Number(previous.scoring_revision??0)) || !sameScoringInputs(previous.scoring_inputs,scoringInputs))
            throw new Error("Collective proposal already exists with different terms");
        return this.get(db, p, String(previous.proposal_id), scope);
    } if ((await db.query("SELECT 1 FROM openpayables.contribution_submission_decisions WHERE submission_id=$1", [id])).rowCount)
        throw new Error("Submission already decided"); const proposal = await insertProposal(db, p, `Contribution award: ${String(s.category_code)}`, String(s.description), actor, String(s.contributor_id)); await db.query(`INSERT INTO openpayables.collective_award_proposals(proposal_id,project_id,submission_id,award_size,reason,deadline,scoring_revision,scoring_inputs) SELECT id,project_id,$2,$3,$4,opened_at+interval '168 hours',$5,$6 FROM openpayables.proposals WHERE id=$1`, [proposal.id, id, size, why, expectedScoringRevision??null,scoringInputs===undefined?null:JSON.stringify(scoringInputs)]); return this.get(db, p, String(proposal.id), scope); }); }
    async castVote(scope: ContributorScope, proposalId: string, choice: VoteChoice) { const id = uuid(proposalId); if (!["yes", "no", "abstain"].includes(choice))
        throw new Error("Invalid vote choice"); return this.tx(async (db) => { const { p, actor } = await this.scope(db, scope, "contributor"); const r = await db.query("SELECT status FROM openpayables.proposals WHERE id=$1 AND project_id=$2 FOR UPDATE", [id, p]); if (r.rowCount !== 1)
        throw new Error("Proposal not found in project"); const v = await this.get(db, p, id, scope); if (v.myVote === choice)
        return v; if (!v.canVote)
        throw new Error("Vote not permitted"); await db.query("INSERT INTO openpayables.ballots(proposal_id,contributor_id,choice,cast_by) VALUES($1,$2,$3,$2)", [id, actor, choice]); return this.get(db, p, id, scope); }); }
    async finalizeProposal(scope: OperatorScope, proposalId: string) { const id = uuid(proposalId); return this.tx(async (db) => { const { p, actor } = await this.scope(db, scope, "operator"); const link = (await db.query("SELECT submission_id FROM openpayables.collective_award_proposals WHERE project_id=$1 AND proposal_id=$2", [p, id])).rows[0]; if (link)
        await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [`openpayables:submission:${String(link.submission_id)}`]); const r = await db.query("SELECT status FROM openpayables.proposals WHERE id=$1 AND project_id=$2 FOR UPDATE", [id, p]); if (r.rowCount !== 1)
        throw new Error("Proposal not found in project"); const v = await this.get(db, p, id, scope); if (v.status === "closed")
        return v; if (!v.canFinalize)
        throw new Error("Collective proposal is not ready for finalization"); if (v.collective) {
        const a = v.collective, s = (await db.query("SELECT * FROM openpayables.contribution_submissions WHERE id=$1 AND project_id=$2", [a.submissionId, p])).rows[0];
        if (!s)
            throw new Error("Submission not found in project");
        const passed = v.tally.yes > v.tally.eligibleWeight - v.tally.yes;
        const award = passed ? await insertCreditAward(db, { projectId: p, contributorId: String(s.contributor_id), category: String(s.category_code), size: a.awardSize, source: "submission", sourceId: String(s.evidence_ref), role: "contributor", reason: a.reason, approvedBy: actor }) : null;
        await db.query(`INSERT INTO openpayables.contribution_submission_decisions(submission_id,project_id,outcome,award_size,reason,decided_by,credit_event_id,governance_proposal_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8)`, [a.submissionId, p, passed ? "approved" : "declined", passed ? a.awardSize : null, a.reason, actor, award?.id ?? null, id]);
    } await db.query("UPDATE openpayables.proposals SET status='closed',closed_by=$2,closed_at=clock_timestamp() WHERE id=$1", [id, actor]); return this.get(db, p, id, scope); }); }
}
