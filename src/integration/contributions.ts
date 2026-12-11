/** Trusted host-server interface. Authenticate and authorize before creating a scope.
 * Never deserialize a scope from browser input. A project operator is host-authorized,
 * not inferred from project membership or the project creator field.
 */
import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { createPool } from "../storage/postgres/connection.js";
import { validateScoringRevision } from "../core/scoring.js";
import { sameScoringInputs, type ScoringInputs } from "../core/formula.js";
import { insertCreditAward } from "../storage/postgres/repository.js";
import type { AwardSize, ContributionCategory, ContributionInput, ContributionSubmission } from "../browser/index.js";

export type ContributorScope = { role: "contributor"; projectId: string; contributorId: string };
export type OperatorScope = { role: "operator"; projectId: string; operatorId: string };
export type ContributionScope = ContributorScope | OperatorScope;
function text(value: unknown, label: string, max = 1000): string {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max || value.includes("\0")) throw new Error(`Invalid ${label}`);
  return value.trim();
}
function project(scope: ContributionScope): string {
  if (scope?.role !== "contributor" && scope?.role !== "operator") throw new Error("Unauthorized contribution scope");
  return text(scope.projectId, "project ID");
}
function contributor(scope: ContributorScope): string {
  if (scope?.role !== "contributor") throw new Error("Contributor authorization required");
  return text(scope.contributorId, "contributor ID");
}
function operator(scope: OperatorScope): string {
  if (scope?.role !== "operator") throw new Error("Operator authorization required");
  return text(scope.operatorId, "operator ID");
}
function offsetValue(offset: number) {
  if (!Number.isSafeInteger(offset) || offset < 0) throw new Error("Invalid offset");
  return offset;
}
function submissionId(value: unknown) {
  const id = text(value, "submission ID");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new Error("Invalid submission ID");
  return id;
}
const select = `SELECT s.*, c.display_name, d.outcome, d.award_size, d.reason AS decision_reason,
 d.decided_by, d.credit_event_id, d.decided_at, e.points_delta AS awarded_points, e.scoring_revision, e.scoring_inputs
 FROM openpayables.contribution_submissions s
 JOIN openpayables.contributors c ON c.id=s.contributor_id
 LEFT JOIN openpayables.contribution_submission_decisions d ON d.project_id=s.project_id AND d.submission_id=s.id
 LEFT JOIN openpayables.credit_events e ON e.id=d.credit_event_id`;
function instant(value: unknown): string { return (value instanceof Date ? value : new Date(String(value))).toISOString(); }
function map(row: Record<string, unknown>): ContributionSubmission {
  return { id: String(row.id), projectId: String(row.project_id), contributorId: String(row.contributor_id),
    displayName: String(row.display_name), category: String(row.category_code), description: String(row.description),
    evidenceRef: String(row.evidence_ref), submittedAt: instant(row.submitted_at),
    decision: row.outcome == null ? null : {
      outcome: row.outcome as "approved" | "declined", awardSize: row.award_size as AwardSize | null,
      awardedPoints: row.awarded_points == null ? null : Number(row.awarded_points),
      ...(row.scoring_revision==null?{}:{scoringRevision:Number(row.scoring_revision)}),
      ...(row.scoring_inputs==null?{}:{scoringInputs:row.scoring_inputs as ScoringInputs}),
      reason: String(row.decision_reason), decidedBy: String(row.decided_by),
      creditEventId: row.credit_event_id == null ? null : String(row.credit_event_id),
      decidedAt: instant(row.decided_at),
    } };
}
export class OpenPayablesContributions {
  private readonly pool;
  constructor(connectionString: string) { this.pool = createPool(connectionString); }
  async close() { await this.pool.end(); }
  private async transaction<T>(work: (db: PoolClient) => Promise<T>): Promise<T> {
    const db = await this.pool.connect();
    try { await db.query("BEGIN ISOLATION LEVEL READ COMMITTED"); const result = await work(db); await db.query("COMMIT"); return result; }
    catch (error) { await db.query("ROLLBACK"); throw error; }
    finally { db.release(); }
  }
  private async requireMember(scope: ContributorScope) {
    const found = await this.pool.query("SELECT 1 FROM openpayables.project_contributors WHERE project_id=$1 AND contributor_id=$2", [project(scope), contributor(scope)]);
    if (found.rowCount !== 1) throw new Error("Contributor not found in project");
  }
  async listCategories(scope: ContributionScope): Promise<ContributionCategory[]> {
    const id = project(scope);
    if (scope.role === "contributor") await this.requireMember(scope); else operator(scope);
    const rows = await this.pool.query("SELECT code,description FROM openpayables.categories WHERE project_id=$1 ORDER BY code", [id]);
    return rows.rows.map(r => ({ code: String(r.code), description: String(r.description) }));
  }
  async submitContribution(scope: ContributorScope, input: ContributionInput): Promise<ContributionSubmission> {
    const p = project(scope), c = contributor(scope);
    const category = text(input.category, "category"), description = text(input.description, "description", 4000), evidence = text(input.evidenceRef, "evidence reference");
    await this.requireMember(scope);
    return this.transaction(async db => {
      await db.query(`INSERT INTO openpayables.contribution_submissions(id,project_id,contributor_id,category_code,description,evidence_ref)
        VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(project_id,contributor_id,evidence_ref) DO NOTHING`, [randomUUID(), p,c,category,description,evidence]);
      const found = await db.query(`${select} WHERE s.project_id=$1 AND s.contributor_id=$2 AND s.evidence_ref=$3`, [p,c,evidence]);
      if (found.rowCount !== 1) throw new Error("Submission not found");
      const result = map(found.rows[0]);
      if (result.category !== category || result.description !== description) throw new Error("Evidence already submitted with different immutable terms");
      return result;
    });
  }
  async listOwnSubmissions(scope: ContributorScope, offset = 0): Promise<ContributionSubmission[]> {
    await this.requireMember(scope);
    const rows = await this.pool.query(`${select} WHERE s.project_id=$1 AND s.contributor_id=$2 ORDER BY s.submitted_at DESC,s.id DESC LIMIT 50 OFFSET $3`, [project(scope), contributor(scope), offsetValue(offset)]);
    return rows.rows.map(map);
  }
  async listPendingSubmissions(scope: OperatorScope, offset = 0): Promise<ContributionSubmission[]> {
    const p = project(scope); operator(scope);
    const rows = await this.pool.query(`${select} WHERE s.project_id=$1 AND d.submission_id IS NULL ORDER BY s.submitted_at,s.id LIMIT 50 OFFSET $2`, [p, offsetValue(offset)]);
    return rows.rows.map(map);
  }
  async approveSubmission(scope: OperatorScope, id: string, size: AwardSize, reason: string, expectedScoringRevision?: number, scoringInputs?: ScoringInputs) {
    if (size !== "small" && size !== "medium" && size !== "large") throw new Error("Invalid award size");
    return this.decide(scope,id,size,reason,expectedScoringRevision,scoringInputs);
  }
  async rejectSubmission(scope: OperatorScope, id: string, reason: string) { return this.decide(scope,id,null,reason); }
  private async decide(scope: OperatorScope, id: string, size: AwardSize | null, reason: string, expectedScoringRevision?: number, scoringInputs?: ScoringInputs): Promise<ContributionSubmission> {
    const p = project(scope), actor = operator(scope), key = submissionId(id), why = text(reason,"decision reason",4000);
    if (expectedScoringRevision !== undefined) validateScoringRevision(expectedScoringRevision);
    return this.transaction(async db => {
      // Transaction-scoped lock avoids UPDATE privileges on immutable records.
      await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [`openpayables:submission:${key.toLowerCase()}`]);
      const rows = await db.query(`${select} WHERE s.project_id=$1 AND s.id=$2`, [p,key]);
      if (rows.rowCount !== 1) throw new Error("Submission not found in project");
      const existing = map(rows.rows[0]);
      const outcome = size === null ? "declined" : "approved";
      if (existing.decision) {
        if (existing.decision.outcome !== outcome || existing.decision.awardSize !== size || existing.decision.reason !== why || existing.decision.decidedBy !== actor || (expectedScoringRevision!==undefined&&expectedScoringRevision!==(existing.decision.scoringRevision??0)) || !sameScoringInputs(existing.decision.scoringInputs,scoringInputs)) throw new Error("Submission already decided with different immutable terms");
        return existing;
      }
      let awardId: string | null = null;
      if (size !== null) {
        const award = await insertCreditAward(db, { projectId:p, contributorId:existing.contributorId, category:existing.category, size,
          source:"submission", sourceId:existing.evidenceRef, role:"contributor", reason:why, approvedBy:actor, expectedScoringRevision, scoringInputs });
        awardId = String(award.id);
      }
      await db.query(`INSERT INTO openpayables.contribution_submission_decisions(submission_id,project_id,outcome,award_size,reason,decided_by,credit_event_id)
        VALUES($1,$2,$3,$4,$5,$6,$7)`, [key,p,outcome,size,why,actor,awardId]);
      const result = await db.query(`${select} WHERE s.project_id=$1 AND s.id=$2`, [p,key]);
      return map(result.rows[0]);
    });
  }
}
