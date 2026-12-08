import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { migrate } from "../src/storage/postgres/migrate.js";
import { OpenPayablesStore, insertProposal, insertCreditAward } from "../src/storage/postgres/repository.js";
import { OpenPayablesContributions, type ContributorScope, type OperatorScope } from "../src/integration/contributions.js";
import { OpenPayablesGovernance } from "../src/integration/governance.js";
const url = process.env.OPENPAYABLES_TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;
suite("embeddable governance (dedicated TEST database)", () => {
    if (!url) {
        it.skip("requires OPENPAYABLES_TEST_DATABASE_URL", () => { });
        return;
    }
    const pool = new Pool({ connectionString: url }), store = new OpenPayablesStore(pool), api = new OpenPayablesContributions(url), gov = new OpenPayablesGovernance(url);
    beforeAll(async () => { const u = new URL(url); if (!["postgres:", "postgresql:"].includes(u.protocol) || !["127.0.0.1", "localhost", "[::1]"].includes(u.hostname) || u.pathname !== "/openpayables_test" || u.search || u.hash || url === process.env.OPENPAYABLES_DATABASE_URL)
        throw new Error("Dedicated local TEST database required"); await migrate(pool); });
    afterAll(async () => { await Promise.all([gov.close(), api.close(), pool.end()]); });
    async function fixture(weights: readonly ("small" | "medium" | "large" | null)[] = ["large", "medium", "medium"]) {
        const p = `governance-${randomUUID()}`, op: OperatorScope = { role: "operator", projectId: p, operatorId: "test-operator" };
        await store.createProject(p, "Synthetic governance", op.operatorId);
        const scopes: ContributorScope[] = [];
        for (const [i, size] of weights.entries()) {
            const c: ContributorScope = { role: "contributor", projectId: p, contributorId: `${p}-${i}` };
            scopes.push(c);
            await store.createContributor(c.contributorId, `Contributor ${i}`);
            await store.joinProject(p, c.contributorId);
            if (size)
                await award(c, size);
        }
        const [recipient, bob, carol] = scopes;
        if (!recipient)
            throw new Error("Missing recipient");
        return { p, op, recipient, bob: bob!, carol: carol!, submit: (ref: string) => api.submitContribution(recipient, { category: "development", description: "Synthetic work", evidenceRef: ref }) };
    }
    async function award(c: ContributorScope, size: "small" | "medium" | "large") { return store.award({ projectId: c.projectId, contributorId: c.contributorId, category: "development", size, source: "fixture", sourceId: randomUUID(), role: "contributor", reason: "Seed", approvedBy: "test-operator" }); }
    it("reuses advisory voting while preserving project isolation and legacy closure", async () => {
        const f = await fixture();
        const other = await fixture([null]);
        const p = await gov.openAdvisoryProposal(f.op, "Advisory", "Discuss priorities");
        expect(p.tally.eligibleWeight).toBe(14);
        expect(p.collective).toBeNull();
        await expect(gov.castVote(other.recipient, p.id, "yes")).rejects.toThrow(/not found/);
        await expect(gov.listProposals({ ...other.recipient, projectId: f.p })).rejects.toThrow(/not found in project/);
        await expect(gov.finalizeProposal(other.op, p.id)).rejects.toThrow(/not found/);
        const voted = await gov.castVote(f.bob, p.id, "yes");
        expect(voted.myVote).toBe("yes");
        expect(voted.tally.yes).toBe(3);
        expect((await gov.castVote(f.bob, p.id, "yes")).myVote).toBe("yes");
        await expect(gov.castVote(f.bob, p.id, "no")).rejects.toThrow(/not permitted/);
        await store.closeProposal(p.id, f.op.operatorId);
        expect((await gov.listProposals(f.op))[0]?.status).toBe("closed");
        const legacy = await store.openProposal(f.p, "Legacy", "", f.op.operatorId);
        await store.castVote(String(legacy.id), f.bob.contributorId, "no", f.op.operatorId);
        expect((await store.tallyProposal(String(legacy.id))).tally.no).toBe(3);
        await store.closeProposal(String(legacy.id), f.op.operatorId);
        const closed = await gov.openAdvisoryProposal(f.op, "Browser close", "Advisory only");
        expect((await gov.finalizeProposal(f.op, closed.id)).status).toBe("closed");
    });
    it("freezes eligible weights, excludes recipient, and prevents operator bypass", async () => {
        const f = await fixture();
        const s = await f.submit("binding");
        const [a, b] = await Promise.all([gov.openAwardProposal(f.op, s.id, "large", "Collective terms"), gov.openAwardProposal(f.op, s.id, "large", "Collective terms")]);
        expect(a.id).toBe(b.id);
        expect(a.tally.eligibleWeight).toBe(6);
        expect(a.tally.uncast).toBe(6);
        expect(await gov.listOpenAwardSubmissionIds(f.op)).toEqual([s.id]);
        await expect(gov.openAwardProposal(f.op, s.id, "small", "Changed")).rejects.toThrow(/different terms/);
        await award(f.bob, "large");
        expect((await gov.listProposals(f.bob))[0]?.myWeight).toBe(3);
        await expect(gov.castVote(f.recipient, a.id, "yes")).rejects.toThrow(/not permitted/);
        await expect(store.castVote(a.id, f.bob.contributorId, "yes", f.op.operatorId)).rejects.toThrow(/identify the voter/);
        await expect(pool.query("INSERT INTO openpayables.proposal_weights(proposal_id,contributor_id,weight) VALUES($1,$2,1)", [a.id, f.recipient.contributorId])).rejects.toThrow(/frozen/);
        await expect(api.approveSubmission(f.op, s.id, "large", "Collective terms")).rejects.toThrow(/collective finalization/);
        await expect(api.rejectSubmission(f.op, s.id, "Decline")).rejects.toThrow(/collective finalization/);
        await expect(store.closeProposal(a.id, f.op.operatorId)).rejects.toThrow(/atomic finalization/);
        await expect(gov.finalizeProposal(f.op, a.id)).rejects.toThrow(/not ready/);
        expect((await store.balances(f.p)).find(x => x.contributorId === f.recipient.contributorId)?.points).toBe(8);
    });
    it("finalizes majority exactly once, with an immutable linked award", async () => {
        const f = await fixture();
        const s = await f.submit("passed");
        const p = await gov.openAwardProposal(f.op, s.id, "medium", "Accepted collectively");
        await gov.castVote(f.bob, p.id, "yes");
        await gov.castVote(f.carol, p.id, "yes");
        await expect(pool.query("INSERT INTO openpayables.contribution_submission_decisions(submission_id,project_id,outcome,reason,decided_by,governance_proposal_id) VALUES($1,$2,'declined','Accepted collectively',$3,$4)", [s.id, f.p, f.op.operatorId, p.id])).rejects.toThrow(/does not match collective outcome/);
        const [a, b] = await Promise.all([gov.finalizeProposal(f.op, p.id), gov.finalizeProposal(f.op, p.id)]);
        expect(a.collective?.outcome).toBe("approved");
        expect(a.collective?.creditEventId).toBe(b.collective?.creditEventId);
        expect(a.status).toBe("closed");
        const d = (await api.listOwnSubmissions(f.recipient))[0]?.decision;
        expect(d).toMatchObject({ outcome: "approved", awardSize: "medium", creditEventId: a.collective?.creditEventId });
        const events = (await store.creditHistory(f.p)).filter(e => e.source === "submission");
        expect(events).toHaveLength(1);
        expect(events[0]?.points_delta).toBe(3);
        expect(await gov.listOpenAwardSubmissionIds(f.op)).toEqual([]);
        await expect(pool.query("UPDATE openpayables.collective_award_proposals SET reason='rewrite' WHERE proposal_id=$1", [p.id])).rejects.toThrow(/immutable/);
        await expect(gov.castVote(f.bob, p.id, "no")).rejects.toThrow(/not permitted/);
    });
    it("rejects a tie or abstention without awarding points", async () => {
        const f = await fixture();
        for (const choice of ["no", "abstain"] as const) {
            const s = await f.submit(`tie-${choice}`);
            const p = await gov.openAwardProposal(f.op, s.id, "large", "Vote terms");
            await gov.castVote(f.bob, p.id, "yes");
            await gov.castVote(f.carol, p.id, choice);
            expect((await gov.finalizeProposal(f.op, p.id)).collective).toMatchObject({ outcome: "declined", creditEventId: null });
        }
        expect((await store.creditHistory(f.p)).filter(e => e.source === "submission")).toHaveLength(0);
    });
    it("handles no eligible voters without reserving a submission", async () => {
        const f = await fixture(["large", null]);
        const s = await f.submit("solo");
        await expect(gov.openAwardProposal(f.op, s.id, "small", "No other voter")).rejects.toThrow(/without approved contribution points/);
        expect(await gov.listProposals(f.op)).toEqual([]);
        expect((await api.approveSubmission(f.op, s.id, "small", "Direct")).decision?.outcome).toBe("approved");
    });
    it("rejects expired ballots and finalizes with uncast eligible weight in the denominator", async () => {
        const f = await fixture([null, "small", "large"]);
        const s = await f.submit("expired");
        // Synthetic fixture: adjust only a new, unbound proposal, never a bound deadline.
        const db = await pool.connect();
        let id = "";
        try {
            await db.query("BEGIN");
            const p = await insertProposal(db, f.p, "Expired fixture", "Synthetic", f.op.operatorId, f.recipient.contributorId);
            id = String(p.id);
            await db.query("UPDATE openpayables.proposals SET opened_at=clock_timestamp()-interval '169 hours' WHERE id=$1", [id]);
            await db.query(`INSERT INTO openpayables.collective_award_proposals(proposal_id,project_id,submission_id,award_size,reason,deadline) SELECT id,project_id,$2,'small','Expired terms',opened_at+interval '168 hours' FROM openpayables.proposals WHERE id=$1`, [id, s.id]);
            await db.query("COMMIT");
        }
        catch (e) {
            await db.query("ROLLBACK");
            throw e;
        }
        finally {
            db.release();
        }
        await expect(gov.castVote(f.bob, id, "yes")).rejects.toThrow(/not permitted/);
        await expect(pool.query("INSERT INTO openpayables.ballots(proposal_id,contributor_id,choice,cast_by) VALUES($1,$2,'yes',$2)", [id, f.bob.contributorId])).rejects.toThrow(/closed/);
        const result = await gov.finalizeProposal(f.op, id);
        expect(result.tally.uncast).toBe(9);
        expect(result.collective?.outcome).toBe("declined");
    });
    it("rolls back finalization on duplicate ledger evidence and serializes opening against direct decisions", async () => {
        const f = await fixture();
        const s = await f.submit("conflict");
        const p = await gov.openAwardProposal(f.op, s.id, "small", "Terms");
        await gov.castVote(f.bob, p.id, "yes");
        await gov.castVote(f.carol, p.id, "yes");
        await store.award({ projectId: f.p, contributorId: f.recipient.contributorId, category: "development", size: "small", source: "submission", sourceId: s.evidenceRef, role: "contributor", reason: "Existing evidence", approvedBy: f.op.operatorId });
        await expect(gov.finalizeProposal(f.op, p.id)).rejects.toThrow();
        expect((await gov.listProposals(f.op))[0]?.status).toBe("open");
        expect((await api.listOwnSubmissions(f.recipient))[0]?.decision).toBeNull();
        const race = await f.submit("race");
        const results = await Promise.allSettled([gov.openAwardProposal(f.op, race.id, "small", "Terms"), api.approveSubmission(f.op, race.id, "small", "Direct")]);
        expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1);
    });
    it("validates opt-in governance grants and atomic closure under a rollback-only restricted role", async () => {
        const admin = process.env.OPENPAYABLES_TEST_ADMIN_DATABASE_URL;
        if (!admin)
            throw new Error("Separate local TEST administrator connection required");
        const a = new URL(admin), o = new URL(url);
        if (!["postgres:", "postgresql:"].includes(a.protocol) || a.username !== "postgres" || a.hostname !== o.hostname || (a.port || "5432") !== (o.port || "5432") || a.pathname !== "/openpayables_test" || a.search || a.hash || admin === url || admin === process.env.OPENPAYABLES_DATABASE_URL)
            throw new Error("Unexpected TEST administrator connection");
        const f = await fixture();
        const s = await f.submit("role");
        const p = await gov.openAwardProposal(f.op, s.id, "small", "Role terms");
        await gov.castVote(f.bob, p.id, "yes");
        await gov.castVote(f.carol, p.id, "yes");
        const ap = new Pool({ connectionString: admin, max: 1 });
        const db = await ap.connect();
        const role = `op_gov_test_${randomUUID().replaceAll("-", "")}`;
        try {
            const identity = (await db.query("SELECT current_database() AS db,current_user AS username,rolsuper FROM pg_roles WHERE rolname=current_user")).rows[0];
            expect(identity).toMatchObject({ db: "openpayables_test", username: "postgres", rolsuper: true });
            await db.query("BEGIN");
            const base = await readFile(new URL("../sql/deployment/contribution_role.sql", import.meta.url), "utf8"), extension = await readFile(new URL("../sql/deployment/collective_role_grants.sql", import.meta.url), "utf8");
            await db.query(base.slice(base.indexOf("CREATE ROLE"), base.indexOf("COMMIT;")).replaceAll("openpayables_contribution_writer", role));
            await db.query(extension.slice(extension.indexOf("GRANT SELECT"), extension.indexOf("COMMIT;")).replaceAll("openpayables_contribution_writer", role));
            await db.query(`SET LOCAL ROLE ${role}`);
            expect((await db.query(`SELECT has_column_privilege(current_user,'openpayables.proposals','status','UPDATE') AS close,has_column_privilege(current_user,'openpayables.proposals','title','UPDATE') AS rewrite,has_table_privilege(current_user,'openpayables.payment_attempts','INSERT') AS payments,has_table_privilege(current_user,'openpayables.collective_award_proposals','UPDATE') AS binding_edit`)).rows[0]).toEqual({ close: true, rewrite: false, payments: false, binding_edit: false });
            await insertProposal(db, f.p, "Role advisory", "Synthetic", f.op.operatorId);
            const award = await insertCreditAward(db, { projectId: f.p, contributorId: f.recipient.contributorId, category: s.category, size: "small", source: "submission", sourceId: s.evidenceRef, role: "contributor", reason: "Role terms", approvedBy: f.op.operatorId });
            await db.query("INSERT INTO openpayables.contribution_submission_decisions(submission_id,project_id,outcome,award_size,reason,decided_by,credit_event_id,governance_proposal_id) VALUES($1,$2,'approved','small','Role terms',$3,$4,$5)", [s.id, f.p, f.op.operatorId, award.id, p.id]);
            await db.query("UPDATE openpayables.proposals SET status='closed',closed_at=clock_timestamp(),closed_by=$2 WHERE id=$1", [p.id, f.op.operatorId]);
            await db.query("SET CONSTRAINTS ALL IMMEDIATE");
        }
        finally {
            try {
                await db.query("ROLLBACK");
            }
            finally {
                db.release();
                await ap.end();
            }
        }
        expect((await gov.listProposals(f.op))[0]?.status).toBe("open");
    });
});
