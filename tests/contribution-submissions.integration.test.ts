import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { migrate } from "../src/storage/postgres/migrate.js";
import { OpenPayablesStore, insertCreditAward } from "../src/storage/postgres/repository.js";
import { OpenPayablesContributions, type ContributorScope, type OperatorScope } from "../src/integration/contributions.js";
import { OpenPayablesReadOnly } from "../src/integration/read.js";
const url = process.env.OPENPAYABLES_TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;
suite("contribution submissions (dedicated TEST database)", () => {
  if (!url) { it.skip("requires OPENPAYABLES_TEST_DATABASE_URL",()=>{}); return; }
  const pool = new Pool({connectionString:url});
  const store = new OpenPayablesStore(pool);
  const api = new OpenPayablesContributions(url);
  const read = new OpenPayablesReadOnly(url);
  const suffix = randomUUID();
  const p = `submission-${suffix}`, other = `submission-other-${suffix}`;
  const alice: ContributorScope = {role:"contributor",projectId:p,contributorId:`alice-${suffix}`};
  const bob: ContributorScope = {role:"contributor",projectId:p,contributorId:`bob-${suffix}`};
  const op: OperatorScope = {role:"operator",projectId:p,operatorId:"test-operator"};
  const otherOp: OperatorScope = {...op,projectId:other};
  const input = (ref:string)=>({category:"development",description:"Synthetic contribution",evidenceRef:ref});
  beforeAll(async()=>{
    const check = new URL(url);
    if (check.pathname !== "/openpayables_test" || !["127.0.0.1","localhost","[::1]"].includes(check.hostname) || check.search || check.hash) throw new Error("Contribution tests require a local dedicated openpayables_test URL without query parameters");
    await migrate(pool);
    await store.createProject(p,"Contribution test","test-operator");
    await store.createProject(other,"Other project","test-operator");
    await store.createContributor(alice.contributorId,"Alice"); await store.createContributor(bob.contributorId,"Bob");
    await store.joinProject(p,alice.contributorId); await store.joinProject(p,bob.contributorId); await store.joinProject(other,bob.contributorId);
  });
  afterAll(async()=>{await api.close();await read.close();await pool.end();});
  it("exposes categories and idempotent concurrent intake, without awarding credits", async()=>{
    expect(await api.listCategories(alice)).toContainEqual({code:"development",description:"Accepted implementation and bug fixes"});
    const [a,b]=await Promise.all([api.submitContribution(alice,input("evidence-a")),api.submitContribution(alice,input("evidence-a"))]);
    expect(a.id).toBe(b.id); expect(a.decision).toBeNull();
    expect((await read.contributorView(p,alice.contributorId)).points).toBe(0);
    expect(await api.listOwnSubmissions(bob)).toEqual([]);
    expect(await api.listPendingSubmissions(otherOp)).toEqual([]);
    await expect(api.submitContribution(alice,{...input("evidence-a"),description:"Changed"})).rejects.toThrow(/different immutable terms/);
    await expect(api.submitContribution(alice,{...input("bad"),category:"unknown"})).rejects.toThrow();
    await expect(api.submitContribution({...alice,projectId:other},input("not-member"))).rejects.toThrow(/not found in project/);
    await expect(api.submitContribution(alice,input(" "))).rejects.toThrow(/evidence/);
  });
  it("atomically approves exactly once and links the decision to existing ledger", async()=>{
    const s=await api.submitContribution(alice,input("approve"));
    await expect(api.approveSubmission(otherOp,s.id,"large","no")).rejects.toThrow(/not found in project/);
    await expect(api.approveSubmission(alice as unknown as OperatorScope,s.id,"large","no")).rejects.toThrow(/Operator authorization/);
    const [a,b]=await Promise.all([api.approveSubmission(op,s.id,"medium","Accepted"),api.approveSubmission(op,s.id,"medium","Accepted")]);
    expect(a.decision).toEqual(b.decision); expect(a.decision).toMatchObject({outcome:"approved",awardSize:"medium",decidedBy:op.operatorId});
    const v=await read.contributorView(p,alice.contributorId); expect(v.points).toBe(3);expect(v.recentCredits[0]).toMatchObject({id:a.decision?.creditEventId,source:"submission",sourceId:"approve",pointsDelta:3});
    await expect(api.approveSubmission(op,s.id,"large","Accepted")).rejects.toThrow(/different immutable terms/);
    await expect(api.rejectSubmission(op,s.id,"Changed")).rejects.toThrow(/different immutable terms/);
    await expect(pool.query("UPDATE openpayables.contribution_submissions SET description='changed' WHERE id=$1",[s.id])).rejects.toThrow(/immutable/);
    await expect(pool.query("DELETE FROM openpayables.contribution_submission_decisions WHERE submission_id=$1",[s.id])).rejects.toThrow(/immutable/);
  });
  it("declines without credits and serializes conflicting decisions",async()=>{
    const s=await api.submitContribution(bob,input("decline"));
    const d=await api.rejectSubmission(op,s.id,"Insufficient evidence");expect(d.decision).toMatchObject({outcome:"declined",awardSize:null,creditEventId:null});
    expect(await api.rejectSubmission(op,s.id,"Insufficient evidence")).toEqual(d);
    expect((await read.contributorView(p,bob.contributorId)).points).toBe(0);
    const race=await api.submitContribution(bob,input("race"));
    const results=await Promise.allSettled([api.approveSubmission(op,race.id,"small","Accepted"),api.rejectSubmission(op,race.id,"Declined")]);
    expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
    const decision=(await api.listOwnSubmissions(bob)).find(x=>x.id===race.id)?.decision;
    expect((await read.contributorView(p,bob.contributorId)).points).toBe(decision?.outcome==="approved"?1:0);
  });
  it("rolls back on conflicting ledger evidence and rejects mismatched links",async()=>{
    const s=await api.submitContribution(alice,input("existing"));
    const event=await store.award({projectId:p,contributorId:alice.contributorId,category:"development",size:"small",source:"submission",sourceId:"existing",role:"contributor",reason:"Existing",approvedBy:op.operatorId});
    await expect(api.approveSubmission(op,s.id,"small","Duplicate")).rejects.toThrow();
    expect((await api.listOwnSubmissions(alice)).find(x=>x.id===s.id)?.decision).toBeNull();
    const wrong=await api.submitContribution(alice,input("wrong-link"));
    await expect(pool.query(`INSERT INTO openpayables.contribution_submission_decisions(submission_id,project_id,outcome,award_size,reason,decided_by,credit_event_id) VALUES($1,$2,'approved','small','Existing',$3,$4)`,[wrong.id,p,op.operatorId,event.id])).rejects.toThrow(/does not match/);
  });
  it("checks the deployed writer grants with a transaction-only local role",async()=>{
    const adminUrl=process.env.OPENPAYABLES_TEST_ADMIN_DATABASE_URL;
    if (!adminUrl) throw new Error("Set OPENPAYABLES_TEST_ADMIN_DATABASE_URL to the separate local TEST administrator connection for this role-grant test");
    const ordinary=new URL(url), admin=new URL(adminUrl);
    if (!["postgres:","postgresql:"].includes(admin.protocol) ||
        !["127.0.0.1","localhost","[::1]"].includes(admin.hostname) ||
        admin.hostname!==ordinary.hostname || (admin.port||"5432")!==(ordinary.port||"5432") ||
        admin.pathname!=="/openpayables_test" || admin.search || admin.hash ||
        admin.username!=="postgres" || ordinary.username==="postgres" ||
        adminUrl===url || adminUrl===process.env.OPENPAYABLES_DATABASE_URL) {
      throw new Error("Role-grant test requires separate ordinary and postgres administrator connections to the same local openpayables_test database");
    }
    const adminPool=new Pool({connectionString:adminUrl,max:1,connectionTimeoutMillis:5000});
    try {
      const identity=await adminPool.query(`SELECT current_database() AS db, current_user AS username,
        rolsuper FROM pg_roles WHERE rolname=current_user`);
      if (identity.rows[0]?.db!=="openpayables_test" || identity.rows[0]?.username!=="postgres" || !identity.rows[0]?.rolsuper) {
        throw new Error("Expected local TEST postgres administrator identity");
      }
      const s=await api.submitContribution(alice,input("restricted-writer"));
      const db=await adminPool.connect();
      const role=`op_contribution_test_${randomUUID().replaceAll("-","")}`;
      try {
        await db.query("BEGIN");
        // Reuse the actual tracked grants, without psql password prompt or commit.
        const script=await readFile(new URL("../sql/deployment/contribution_role.sql",import.meta.url),"utf8");
        const grants=script.slice(script.indexOf("CREATE ROLE"),script.indexOf("COMMIT;")).replaceAll("openpayables_contribution_writer",role);
        await db.query(grants);
        // PostgreSQL 16+ may require explicit SET membership for non-superuser admins.
        await db.query(`GRANT SELECT (scoring_revision,scoring_inputs) ON openpayables.credit_events TO ${role}`);
        await db.query(`GRANT ${role} TO CURRENT_USER`);
        await db.query(`SET LOCAL ROLE ${role}`);
        const permissions=await db.query(`SELECT
          has_table_privilege(current_user,'openpayables.contribution_submissions','INSERT') AS intake,
          has_table_privilege(current_user,'openpayables.contribution_submission_decisions','INSERT') AS decision,
          has_table_privilege(current_user,'openpayables.contribution_submissions','UPDATE') AS edit,
          has_table_privilege(current_user,'openpayables.payment_attempts','INSERT') AS payment,
          has_table_privilege(current_user,'openpayables.funding_events','INSERT') AS funding,
          has_table_privilege(current_user,'openpayables.live_pilot_approvals','INSERT') AS live,
          has_column_privilege(current_user,'openpayables.credit_events','reversal_of','INSERT') AS reversal`);
        expect(permissions.rows[0]).toEqual({intake:true,decision:true,edit:false,payment:false,funding:false,live:false,reversal:false});
        const award=await insertCreditAward(db,{projectId:p,contributorId:alice.contributorId,category:s.category,size:"small",source:"submission",sourceId:s.evidenceRef,role:"contributor",reason:"Restricted grant check",approvedBy:op.operatorId});
        await db.query(`INSERT INTO openpayables.contribution_submission_decisions(submission_id,project_id,outcome,award_size,reason,decided_by,credit_event_id) VALUES($1,$2,'approved','small','Restricted grant check',$3,$4)`,[s.id,p,op.operatorId,award.id]);
      }finally{try{await db.query("ROLLBACK");}finally{db.release();}}
      expect((await api.listOwnSubmissions(alice)).find(x=>x.id===s.id)?.decision).toBeNull();
    }finally{await adminPool.end();}
  });
});
