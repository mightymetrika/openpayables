import { spawnSync } from "node:child_process";
import { OpenPayablesContributorReview } from "../src/operator/review.js";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { migrate } from "../src/storage/postgres/migrate.js";
import { OpenPayablesStore } from "../src/storage/postgres/repository.js";
import { OpenPayablesGovernance, type ProjectLeadScope } from "../src/integration/governance.js";
import { previewDistribution } from "../src/core/distribution-policy.js";

const url = process.env.OPENPAYABLES_TEST_DATABASE_URL;
describe.skipIf(!url)("distribution policies and independent contribution periods", () => {
  if (!url) return;
  const pool = new Pool({ connectionString: url });
  const store = new OpenPayablesStore(pool), gov = new OpenPayablesGovernance(url);
  beforeAll(async () => {
    const u = new URL(url);
    if (!["postgres:", "postgresql:"].includes(u.protocol) || !["127.0.0.1","localhost","[::1]"].includes(u.hostname)
      || u.pathname !== "/openpayables_test" || u.search || u.hash || url === process.env.OPENPAYABLES_DATABASE_URL)
      throw new Error("Use the dedicated local TEST database");
    await migrate(pool);
  });
  afterAll(async () => { await Promise.all([gov.close(), pool.end()]); });

  async function fixture(): Promise<ProjectLeadScope> {
    const projectId = "period-" + randomUUID();
    await store.createProject(projectId, "Synthetic project", "owner");
    return { role:"lead", projectId, leadId:"test-lead" };
  }
  async function award({projectId}: ProjectLeadScope, person: string) {
    const contributorId = projectId + person;
    await store.createContributor(contributorId,person);
    await store.joinProject(projectId,contributorId);
    return store.award({projectId,contributorId,category:"development",size:"large",source:"fixture",
      sourceId:randomUUID(),role:"author",reason:"Synthetic",approvedBy:"operator"});
  }
  const change = { policy:{mode:"split" as const,historicalBps:4000,recentPeriods:2},
    expectedRevision:0,reason:"Recognize recent contributions" };
  const close = (expectedPeriod:number,expectedEvents:number,expectedRevision=0) => ({
    expectedPeriod,expectedRevision,expectedEvents,label:"Period "+expectedPeriod,revenueStatus:"no_revenue" as const
  });

  it("defaults to lifetime, isolates projects and pins each close to its own revision",async()=>{
    const lead=await fixture(), other=await fixture();
    expect(await gov.getDistributionState(lead)).toMatchObject({current:{revision:0,policy:{mode:"lifetime"}},nextPeriod:1,pendingEvents:0});
    await gov.closeContributionPeriod(lead,close(1,0));
    expect(await gov.changeDistributionPolicy(lead,change)).toMatchObject({revision:1,policy:change.policy,changedBy:lead.leadId});
    await expect(gov.closeContributionPeriod(lead,close(2,0))).rejects.toThrow(/Stale/);
    await gov.closeContributionPeriod(lead,close(2,0,1));
    await gov.changeDistributionPolicy(lead,{expectedRevision:1,policy:{mode:"lifetime"},reason:"Restore lifetime"});
    expect((await gov.listContributionPeriods(lead)).map(c=>c.policyRevision)).toEqual([1,0]);
    expect((await gov.listDistributionPolicies(lead)).map(r=>r.revision)).toEqual([2,1,0]);
    expect(await gov.listContributionPeriods(other)).toEqual([]);
    expect((await gov.getDistributionState(other)).current.revision).toBe(0);
  });

  it("counts no-revenue work and quiet periods, with no financial side effects",async()=>{
    const l=await fixture(), projectId=l.projectId;
    await gov.changeDistributionPolicy(l,change);
    await award(l,"A");
    await expect(gov.closeContributionPeriod(l,close(1,0,1))).rejects.toThrow(/count changed/);
    expect(await gov.listContributionPeriods(l)).toEqual([]);
    await gov.closeContributionPeriod(l,close(1,1,1));
    await gov.closeContributionPeriod(l,close(2,0,1));
    await award(l,"B");
    await gov.closeContributionPeriod(l,{...close(3,1,1),revenueStatus:"revenue"});
    expect((await gov.listContributionPeriods(l)).map(c=>[c.revenueStatus,c.eventCount]))
      .toEqual([["revenue",1],["no_revenue",0],["no_revenue",1]]);
    const events=(await pool.query(`SELECT e.id,e.project_id AS "projectId",e.contributor_id AS "contributorId",
      e.points_delta AS "pointsDelta",m.period FROM openpayables.contribution_period_events m
      JOIN openpayables.credit_events e ON e.id=m.event_id WHERE m.project_id=$1`,[projectId])).rows;
    const result=previewDistribution({projectId,period:3,poolCents:10000,policy:change.policy,events});
    expect(result.allocations.map(a=>a.amountCents)).toEqual([4000,6000]);
    for(const table of ["funding_events","distribution_periods","distribution_obligations","live_pilot_approvals"])
      expect((await pool.query("SELECT 1 FROM openpayables."+table+" WHERE project_id=$1",[projectId])).rowCount).toBe(0);
  });

  it("rejects a second simultaneous close or policy change and blocks replays",async()=>{
    const l=await fixture();
    const edits=await Promise.allSettled([gov.changeDistributionPolicy(l,change),gov.changeDistributionPolicy(l,change)]);
    expect(edits.filter(r=>r.status==="fulfilled")).toHaveLength(1);
    const results=await Promise.allSettled([gov.closeContributionPeriod(l,close(1,0,1)),gov.closeContributionPeriod(l,close(1,0,1))]);
    expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
    await expect(gov.closeContributionPeriod(l,close(1,0,1))).rejects.toThrow(/Stale/);
    await expect(gov.closeContributionPeriod(l,{...close(2,0,1),label:"Period 1"})).rejects.toThrow();
    expect((await gov.getDistributionState(l)).nextPeriod).toBe(2);
  });

  it("preserves original membership after a reversal and protects historical rows",async()=>{
    const l=await fixture(), original=await award(l,"A");
    await gov.closeContributionPeriod(l,close(1,1));
    await store.reverseAward(original.id,"Correction","operator");
    expect((await gov.getDistributionState(l)).pendingEvents).toBe(1);
    await gov.closeContributionPeriod(l,close(2,1));
    const rows=await pool.query("SELECT period,event_id FROM openpayables.contribution_period_events WHERE project_id=$1 ORDER BY period",[l.projectId]);
    expect(rows.rows[0]).toMatchObject({event_id:original.id,period:1});
    expect(rows.rows[1].period).toBe(2);
    for(const table of ["distribution_policy_revisions","contribution_periods","contribution_period_events"])
      await expect(pool.query("DELETE FROM openpayables."+table+" WHERE project_id=$1",[l.projectId])).rejects.toThrow(/immutable/);
  });

  it("rejects non-leads and malformed settings and rechecks constraints in SQL",async()=>{
    const l=await fixture(), op={...l,role:"operator"} as unknown as ProjectLeadScope;
    await expect(gov.changeDistributionPolicy(op,change)).rejects.toThrow(/lead/);
    await expect(gov.closeContributionPeriod(op,close(1,0))).rejects.toThrow(/lead/);
    await expect(gov.getDistributionState(op)).rejects.toThrow(/lead/);
    await expect(gov.changeDistributionPolicy(l,{...change,reason:" "})).rejects.toThrow();
    await expect(gov.changeDistributionPolicy(l,{...change,policy:{...change.policy,recentPeriods:0}})).rejects.toThrow();
    await expect(pool.query("SELECT * FROM openpayables.change_distribution_policy($1,'test',0,'split',10001,1,'invalid')",[l.projectId])).rejects.toThrow();
    expect(await gov.listDistributionPolicies(l)).toHaveLength(1);
  });

  it("assigns work committed after a close to the next ordinal despite an earlier transaction time",async()=>{
    const l=await fixture(), original=await award(l,"A");
    const db=await pool.connect();
    try {
      await db.query("BEGIN");
      await db.query(`INSERT INTO openpayables.credit_events
        (id,project_id,contributor_id,category_code,event_type,size,points_delta,source,source_id,role,reason,approved_by)
        VALUES($1,$2,$3,'development','award','medium',NULL,'fixture',$4,'author','Delayed commit','operator')`,
        [randomUUID(),l.projectId,original.contributor_id,randomUUID()]);
      await gov.closeContributionPeriod(l,close(1,1));
      await db.query("COMMIT");
    } catch (error) { await db.query("ROLLBACK"); throw error; }
    finally { db.release(); }
    expect((await gov.getDistributionState(l)).pendingEvents).toBe(1);
    await gov.closeContributionPeriod(l,close(2,1));
    expect((await gov.listContributionPeriods(l)).map(p=>p.eventCount)).toEqual([1,1]);
  });

  it("restricts lead functions to explicitly granted trusted writers",async()=>{
    const admin=process.env.OPENPAYABLES_TEST_ADMIN_DATABASE_URL;
    if(!admin) throw new Error("Separate local TEST administrator required for rollback-only grant test");
    const a=new URL(admin),u=new URL(url);
    if(a.hostname!==u.hostname || (a.port||"5432")!==(u.port||"5432") || a.pathname!==u.pathname ||
       a.username!=="postgres" || a.search || a.hash || admin===url || admin===process.env.OPENPAYABLES_DATABASE_URL)
      throw new Error("Expected separate local TEST administrator");
    const l=await fixture(), role="period_test_"+randomUUID().replaceAll("-","");
    const grants=(await readFile("sql/deployment/distribution_role_grants.sql","utf8"))
      .replace(/^\\set.*$|^BEGIN;|^COMMIT;/gm,"").replaceAll("openpayables_contribution_writer",role);
    const adminPool=new Pool({connectionString:admin}),db=await adminPool.connect();
    try {
      const identity=await db.query("SELECT current_database() AS db,current_user AS username,rolsuper FROM pg_roles WHERE rolname=current_user");
      expect(identity.rows[0]).toMatchObject({db:"openpayables_test",username:"postgres",rolsuper:true});
      await db.query("BEGIN");
      await db.query("CREATE ROLE "+role+" NOLOGIN");
      await db.query("GRANT USAGE ON SCHEMA openpayables TO "+role);
      const canCall=async()=> (await db.query(`SELECT has_function_privilege($1,oid,'EXECUTE') AS ok
        FROM pg_proc WHERE pronamespace='openpayables'::regnamespace AND proname IN ('change_distribution_policy','close_contribution_period')`,[role])).rows;
      expect(await canCall()).toEqual([{ok:false},{ok:false}]);
      await db.query(grants);
      expect(await canCall()).toEqual([{ok:true},{ok:true}]);
      await db.query("SET LOCAL ROLE "+role);
      await db.query("SELECT * FROM openpayables.change_distribution_policy($1,'lead',0,'split',4000,4,'pilot')",[l.projectId]);
      await db.query("SELECT * FROM openpayables.close_contribution_period($1,'lead',1,1,'quiet','no_revenue',0)",[l.projectId]);
      for(const table of ["distribution_policy_revisions","contribution_periods","contribution_period_events","distribution_obligations","funding_events"])
        expect((await db.query("SELECT has_table_privilege(current_user,$1,'INSERT,UPDATE,DELETE') AS allowed",["openpayables."+table])).rows[0].allowed).toBe(false);
    } finally { await db.query("ROLLBACK"); db.release(); await adminPool.end(); }
  });

  const review = new OpenPayablesContributorReview(pool);
  it("keeps default lifetime balances current and closed lifetime allocations fixed", async () => {
    const lead = await fixture(), id = lead.projectId;
    await award(lead, "A");
    await gov.closeContributionPeriod(lead, close(1, 1));
    const fixed = await review.previewClosedPeriod(id, 101, 1);
    expect(fixed).toMatchObject({ mode:"lifetime", policyRevision:0, allocatedCents:101 });
    expect(fixed.allocations).toEqual((await review.preview(id, 101)).allocations);
    await gov.changeDistributionPolicy(lead, change);
    await award(lead, "B");
    expect((await review.preview(id, 101)).allocations.map(a=>a.amountCents)).toEqual([51,50]);
    expect(await review.previewClosedPeriod(id, 101, 1)).toEqual(fixed);
  });

  it("uses the pinned split across four recent closes including quiet periods and excludes later events", async () => {
    const lead = await fixture(), id = lead.projectId;
    await award(lead, "A");
    await gov.closeContributionPeriod(lead, close(1, 1));
    await gov.changeDistributionPolicy(lead, {...change, policy:{...change.policy,recentPeriods:4}});
    await award(lead, "B");
    await gov.closeContributionPeriod(lead, close(2, 1, 1));
    for (const n of [3,4]) await gov.closeContributionPeriod(lead, close(n, 0, 1));
    await award(lead, "C");
    await gov.closeContributionPeriod(lead, {...close(5, 1, 1), revenueStatus:"revenue"});
    await gov.changeDistributionPolicy(lead,{expectedRevision:1,policy:{mode:"lifetime"},reason:"Restore"});
    await award(lead, "D");
    await gov.closeContributionPeriod(lead, close(6, 1, 2));
    await award(lead, "E");
    const result = await review.previewClosedPeriod(id, 10001, 5);
    expect(result).toMatchObject({mode:"split", policyRevision:1, period:5, label:"Period 5", revenueStatus:"revenue",
      recentFrom:2, historicalThrough:1, historicalCents:4000, recentCents:6001, allocatedCents:10001,
      fallback:null, hypothetical:true, fundingVerified:false, creditsConsumed:false, paymentObligationsCreated:0});
    expect(result.allocations).toMatchObject([
      {displayName:"A",historicalCents:4000,recentCents:0,amountUsd:"40.00"},
      {displayName:"B",historicalCents:0,recentCents:3001,amountUsd:"30.01"},
      {displayName:"C",historicalCents:0,recentCents:3000,amountUsd:"30.00"},
    ]);
    expect((await review.preview(id, 10001)).allocations).toHaveLength(5);
    expect(await gov.getDistributionState(lead)).toMatchObject({nextPeriod:7,pendingEvents:1});
    for (const table of ["funding_events","distribution_periods","distribution_obligations","live_pilot_approvals"])
      expect((await pool.query("SELECT 1 FROM openpayables."+table+" WHERE project_id=$1",[id])).rowCount).toBe(0);
  });

  it("counts empty no-revenue closes and cancels only reversals inside the cutoff", async () => {
    const lead = await fixture(), id = lead.projectId;
    await gov.changeDistributionPolicy(lead, change);
    const original = await award(lead,"A");
    await gov.closeContributionPeriod(lead, close(1, 1, 1));
    for (const n of [2,3]) await gov.closeContributionPeriod(lead, close(n, 0, 1));
    await store.reverseAward(original.id,"Correction","operator");
    await award(lead,"B");
    await gov.closeContributionPeriod(lead, close(4, 2, 1));
    expect(await review.previewClosedPeriod(id, 1, 3)).toMatchObject({fallback:"no-recent",
      revenueStatus:"no_revenue", allocations:[{displayName:"A",amountCents:1}]});
    expect(await review.previewClosedPeriod(id, 1, 4)).toMatchObject({fallback:"no-history",
      allocations:[{displayName:"B",amountCents:1}]});
  });

  it("rejects missing, foreign, invalid and credit-free periods without substituting lifetime", async () => {
    const lead = await fixture(), other = await fixture(), id = lead.projectId;
    await gov.closeContributionPeriod(lead, close(1, 0));
    await award(other,"B");
    await award(lead,"A");
    await expect(review.previewClosedPeriod(id, 100, 1)).rejects.toThrow(/positive safe total/);
    await expect(review.previewClosedPeriod(other.projectId, 100, 1)).rejects.toThrow(/not found/);
    await expect(review.previewClosedPeriod(id, 100, 2)).rejects.toThrow(/not found/);
    await expect(review.previewClosedPeriod(id, 0, 1)).rejects.toThrow(/pool/);
    for (const n of [0, -1, 1.5, 2147483648])
      await expect(review.previewClosedPeriod(id, 100, n)).rejects.toThrow(/period number/);
  });

  it("routes CLI previews explicitly and rejects malformed selectors", async () => {
    const lead = await fixture();
    await gov.changeDistributionPolicy(lead, change);
    await award(lead,"A");
    await gov.closeContributionPeriod(lead, close(1, 1, 1));
    const cli = (...args:string[]) => spawnSync(process.execPath,
      ["--import","tsx","src/cli/index.ts","distribution","preview",lead.projectId,"99",...args],
      { encoding:"utf8", env:{...process.env, OPENPAYABLES_DATABASE_URL:url}, timeout:10000 });
    const current = cli(), closed = cli("--period","1");
    expect(current.status).toBe(0);
    expect(JSON.parse(current.stdout)).toEqual(await review.preview(lead.projectId,99));
    expect(closed.status).toBe(0);
    expect(JSON.parse(closed.stdout)).toMatchObject({mode:"split",period:1,allocatedCents:99});
    const bad = cli("--period","1e0");
    expect(bad.status).toBe(1);
    expect(bad.stderr).toContain("Expected --period");
  }, 35000);
});
