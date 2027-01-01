// Reference-only loopback server. Random ephemeral bearer tokens map to fixed host scopes.
// No hosted authentication, public registration, or real-project access is provided.
import { createServer } from "node:http";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import { OpenPayablesContributions } from "openpayables/contributions";
import { OpenPayablesGovernance } from "openpayables/governance";
import { OpenPayablesReadOnly } from "openpayables/read";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const url=process.env.OPENPAYABLES_DATABASE_URL;
if(!url)throw new Error("Missing local TEST database URL");
const parsed=new URL(url);
if(!["postgres:","postgresql:"].includes(parsed.protocol)||!["127.0.0.1","localhost","[::1]"].includes(parsed.hostname)||parsed.pathname!=="/openpayables_test"||parsed.search||parsed.hash)throw new Error("Reference server requires a dedicated local TEST database");
const projectId=`reference-${randomUUID()}`;
const contributorId=`alice-${randomUUID()}`;
const voterId=`bob-${randomUUID()}`;
const operatorId="reference-operator";
const cli=new URL("./node_modules/openpayables/dist/cli/index.js",import.meta.url);
const cliPath=await import("node:url").then(m=>m.fileURLToPath(cli));
const invoke=(args)=>execFileSync(process.execPath,[cliPath,...args],{stdio:"ignore"});
invoke(["project","create",projectId,"Synthetic contribution reference"]);
invoke(["contributor","create",contributorId,"Synthetic Alice"]);
invoke(["project","join",projectId,contributorId]);
invoke(["contributor","create",voterId,"Synthetic Bob"]);
invoke(["project","join",projectId,voterId]);
invoke(["credit","award",projectId,voterId,"development","large","reference","seed-bob","contributor","Synthetic voting eligibility"]);
// Synthetic local TEST attestation only. The browser cannot attest or send funds.
invoke(["fund","add",projectId,"250000","reference-"+projectId]);
const voter={role:"contributor",projectId,contributorId:voterId};
const voterToken=randomBytes(32).toString("hex");
const contributor={role:"contributor",projectId,contributorId};
const operator={role:"operator",projectId,operatorId};
const contributorToken=randomBytes(32).toString("hex"),operatorToken=randomBytes(32).toString("hex");
const leadToken=randomBytes(32).toString("hex");
const lead={role:"lead",projectId,leadId:"reference-project-lead"};
// The lead also has operator rights in this fixture; the ordinary operator cannot change policy.
const sessions=new Map([[contributorToken,contributor],[operatorToken,operator],[voterToken,voter],[leadToken,{...operator,operatorId:lead.leadId}]]);
// Local synthetic fixture only: owner URL is used to avoid provisioning credentials in a demo.
// Real adopters must use the restricted contribution writer and independent read-only login.
const api=new OpenPayablesContributions(url),reader=new OpenPayablesReadOnly(url),governance=new OpenPayablesGovernance(url);
const html=readFileSync(new URL("./index.html",import.meta.url)),js=readFileSync(new URL("./client.js",import.meta.url));
const json=(res,status,data)=>{res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});res.end(JSON.stringify(data));};
async function body(req){
  if(req.headers["content-type"]!=="application/json")throw new Error("Expected JSON");
  let total=0;const chunks=[];for await(const chunk of req){total+=chunk.length;if(total>24000)throw new Error("Request too large");chunks.push(chunk);}return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
let origin;
const server=createServer(async(req,res)=>{
  try{
    if(req.headers.host!==new URL(origin).host || (req.headers.origin && req.headers.origin!==origin))return json(res,403,{error:"Forbidden origin"});
    if(req.method==="GET"&&["/","/client.js"].includes(req.url)){
      res.writeHead(200,{"Content-Type":req.url==="/"?"text/html; charset=utf-8":"text/javascript; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"});return res.end(req.url==="/"?html:js);
    }
    const auth=req.headers.authorization;
    const scope=typeof auth==="string"&&auth.startsWith("Bearer ")?sessions.get(auth.slice(7)):undefined;
    if(!scope)return json(res,401,{error:"Valid demonstration token required"});
    const canManagePolicy=auth===`Bearer ${leadToken}`;
    if(req.method==="GET"&&req.url==="/api/view"){
      if(scope.role==="contributor"){
        const [categories,submissions,view,proposals,policy,scoringPolicy]=await Promise.all([api.listCategories(scope),api.listOwnSubmissions(scope),reader.contributorView(scope.projectId,scope.contributorId),governance.listProposals(scope),governance.getApprovalPolicy(scope),governance.getScoringPolicy(scope)]);
        return json(res,200,{role:scope.role,categories,proposals,policy,scoringPolicy,data:{displayName:view.displayName,points:view.points,recentCredits:view.recentCredits,submissions}});
      }
      const submissions=await api.listPendingSubmissions(scope);
      const ids=[...new Set(submissions.map(s=>s.contributorId))];
      const existingCreditsByContributor=Object.fromEntries(await Promise.all(ids.map(async id=>[id,(await reader.contributorView(scope.projectId,id)).recentCredits])));
      const [proposals,reservedSubmissionIds,policy,scoringPolicy,categories]=await Promise.all([governance.listProposals(scope),governance.listOpenAwardSubmissionIds(scope),governance.getApprovalPolicy(scope),governance.getScoringPolicy(scope),api.listCategories(scope)]);
      const distribution=canManagePolicy ? await governance.distributionPanel(lead,scope) : undefined;
      return json(res,200,{role:scope.role,submissions,existingCreditsByContributor,proposals,reservedSubmissionIds,policy,scoringPolicy,categories,canManagePolicy,distribution});
    }
    if(req.method==="POST"&&req.url.startsWith("/api/distribution/")){
      if(!canManagePolicy||scope.role!=="operator")return json(res,403,{error:"Project lead access required"});
      const input=await body(req);
      switch(req.url){
        case "/api/distribution/policy":return json(res,200,await governance.changeDistributionPolicy(lead,input));
        case "/api/distribution/close":return json(res,200,await governance.closeContributionPeriod(lead,input));
        case "/api/distribution/review":return json(res,200,await governance.reviewDistribution(lead,scope,input.poolCents,input.period));
        case "/api/distribution/approve":
          await governance.approveDistribution(lead,scope,input);
          return json(res,200,{approved:true});
        case "/api/distribution/history":return json(res,200,await governance.distributionHistoryEntry(lead,scope,input.id));
        default:return json(res,404,{error:"Not found"});
      }
    }
    if(req.method==="POST"&&["/api/policy","/api/scoring-policy","/api/cancel-award"].includes(req.url)){
      if(!canManagePolicy)return json(res,403,{error:"Project lead access required"});
      const input=await body(req);
      if(req.url==="/api/policy")return json(res,200,await governance.changeApprovalPolicy(lead,{mode:input.mode,expectedRevision:input.expectedRevision,reason:input.reason}));
      if(req.url==="/api/scoring-policy")return json(res,200,await governance.changeScoringPolicy(lead,input));
      return json(res,200,await governance.cancelAwardProposal(lead,input.proposalId,input.reason));
    }
    if(req.method==="POST"&&req.url==="/api/submit"){
      if(scope.role!=="contributor")return json(res,403,{error:"Contributor access required"});
      const {category,description,evidenceRef}=await body(req);
      return json(res,200,await api.submitContribution(scope,{category,description,evidenceRef}));
    }
    if(req.method==="POST"&&req.url==="/api/decision"){
      if(scope.role!=="operator")return json(res,403,{error:"Operator access required"});
      const {submissionId,awardSize,reason,expectedScoringRevision,scoringInputs}=await body(req);
      return json(res,200,awardSize===null?await api.rejectSubmission(scope,submissionId,reason):await api.approveSubmission(scope,submissionId,awardSize,reason,expectedScoringRevision,scoringInputs));
    }
    if(req.method==="POST"&&["/api/propose-award","/api/advisory","/api/finalize","/api/vote"].includes(req.url)){
      if(req.url==="/api/vote"){
        if(scope.role!=="contributor")return json(res,403,{error:"Contributor access required"});
        const {proposalId,choice}=await body(req);return json(res,200,await governance.castVote(scope,proposalId,choice));
      }
      if(scope.role!=="operator")return json(res,403,{error:"Operator access required"});
      const input=await body(req);
      if(req.url==="/api/propose-award")return json(res,200,await governance.openAwardProposal(scope,input.submissionId,input.awardSize,input.reason,input.expectedScoringRevision,input.scoringInputs));
      if(req.url==="/api/advisory")return json(res,200,await governance.openAdvisoryProposal(scope,input.title,input.description));
      return json(res,200,await governance.finalizeProposal(scope,input.proposalId));
    }
    return json(res,404,{error:"Not found"});
  }catch(error){
    // Never expose PostgreSQL details, secrets, or stack traces to browsers.
    const msg=error instanceof Error?error.message:"Request failed";
    if(req.url.startsWith("/api/distribution/")){
      const reason=/^Insufficient/.test(msg)?"Insufficient funds.":
        /positive safe total|without positive/.test(msg)?"No eligible credits.":
        /duplicate key.*label/.test(msg)?"Label already used.":
        /Stale|count changed/.test(msg)?"Inputs changed. Refresh and review again.":
        "Refresh and check the result before retrying.";
      return json(res,400,{error:reason});
    }
    const safe=/^(Invalid |Evidence already submitted|Submission already decided|Submission not found|Contributor not found|Collective proposal|Submission requires collective|Vote not permitted|Cannot open a vote|Proposal not found|Approval policy|Scoring policy|Scoring award|Project not found)/.test(msg)?msg:"Request failed; verify the submission or review input.";
    if(!res.headersSent)json(res,400,{error:safe});else res.end();
  }
});
server.listen(0,"127.0.0.1");await once(server,"listening");origin=`http://127.0.0.1:${server.address().port}`;
async function close(){await new Promise(resolve=>server.close(resolve));await Promise.all([api.close(),reader.close(),governance.close()]);}
if(process.argv.includes("--smoke")){
  const request=(token,path,method="GET",data)=>fetch(origin+path,{method,headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},...(data?{body:JSON.stringify(data)}:{})});
  try{
    assert.equal((await request("invalid","/api/view")).status,401);
    const input={category:"development",description:"Synthetic browser contribution",evidenceRef:"example:implementation",projectId:"forged",contributorId:"forged"};
    assert.equal((await request(operatorToken,"/api/submit","POST",input)).status,403);
    const response=await request(contributorToken,"/api/submit","POST",input);assert.equal(response.status,200);
    const s=await response.json();assert.equal(s.projectId,projectId);assert.equal(s.contributorId,contributorId);assert.equal(s.decision,null);
    const approve={submissionId:s.id,awardSize:"medium",reason:"Accepted synthetic work"};
    assert.equal((await request(contributorToken,"/api/decision","POST",approve)).status,403);
    const queue=await(await request(operatorToken,"/api/view")).json();assert.equal(queue.submissions[0].id,s.id);
    const [a,b]=await Promise.all([request(operatorToken,"/api/decision","POST",approve),request(operatorToken,"/api/decision","POST",approve)]);
    assert.equal(a.status,200);assert.equal(b.status,200);assert.deepEqual((await a.json()).decision,(await b.json()).decision);
    const view=await(await request(contributorToken,"/api/view")).json();assert.equal(view.data.points,3);assert.equal(view.data.submissions[0].decision.outcome,"approved");assert.equal(view.data.recentCredits.length,1);
    assert.equal((await(await request(operatorToken,"/api/view")).json()).submissions.length,0);
    console.log("Installed package HTTP contribution workflow PASS (scope, concurrent approval, dashboard).");
    const next=await(await request(contributorToken,"/api/submit","POST",{...input,evidenceRef:"example:collective"})).json();
    const terms={submissionId:next.id,awardSize:"large",reason:"Collectively reviewed"};
    assert.equal((await request(contributorToken,"/api/propose-award","POST",terms)).status,403);
    const opened=await request(operatorToken,"/api/propose-award","POST",terms);assert.equal(opened.status,200);const proposal=await opened.json();
    assert.equal(proposal.tally.eligibleWeight,8);
    assert.equal((await request(operatorToken,"/api/decision","POST",terms)).status,400);
    assert.equal((await request(contributorToken,"/api/vote","POST",{proposalId:proposal.id,choice:"yes"})).status,400);
    assert.equal((await request(operatorToken,"/api/finalize","POST",{proposalId:proposal.id})).status,400);
    assert.equal((await request(voterToken,"/api/vote","POST",{proposalId:proposal.id,choice:"yes"})).status,200);
    const results=await Promise.all([request(operatorToken,"/api/finalize","POST",{proposalId:proposal.id}),request(operatorToken,"/api/finalize","POST",{proposalId:proposal.id})]);
    assert.ok(results.every(r=>r.status===200));const [x,y]=await Promise.all(results.map(r=>r.json()));assert.equal(x.collective.creditEventId,y.collective.creditEventId);
    const finalView=await(await request(contributorToken,"/api/view")).json();assert.equal(finalView.data.points,11);assert.equal(finalView.data.submissions.find(s=>s.id===next.id).decision.outcome,"approved");
    console.log("Installed package HTTP collective governance PASS (eligibility, bypass rejection, concurrent finalization, dashboard).");
    const change={mode:"collective_required",expectedRevision:0,reason:"Enable collective review"};
    assert.equal((await request(operatorToken,"/api/policy","POST",change)).status,403);
    assert.equal((await request(contributorToken,"/api/policy","POST",change)).status,403);
    assert.equal((await request(leadToken,"/api/policy","POST",change)).status,200);
    const third=await(await request(contributorToken,"/api/submit","POST",{...input,evidenceRef:"example:policy"})).json();
    const thirdTerms={submissionId:third.id,awardSize:"small",reason:"New award"};
    assert.equal((await request(operatorToken,"/api/decision","POST",thirdTerms)).status,400);
    const thirdVote=await(await request(operatorToken,"/api/propose-award","POST",thirdTerms)).json();
    assert.ok(thirdVote.id);
    assert.equal((await request(voterToken,"/api/vote","POST",{proposalId:thirdVote.id,choice:"no"})).status,200);
    assert.equal((await request(leadToken,"/api/policy","POST",{mode:"operator_only",expectedRevision:1,reason:"Temporary fallback"})).status,200);
    assert.equal((await request(operatorToken,"/api/decision","POST",thirdTerms)).status,400);
    const cancel={proposalId:thirdVote.id,reason:"Voting recovery"};
    assert.equal((await request(operatorToken,"/api/cancel-award","POST",cancel)).status,403);
    const cancelled=await request(leadToken,"/api/cancel-award","POST",cancel);assert.equal(cancelled.status,200);
    const cancellation=await cancelled.json();assert.equal(cancellation.tally.no,8);assert.equal(cancellation.cancellation.reason,cancel.reason);
    assert.equal((await request(operatorToken,"/api/propose-award","POST",thirdTerms)).status,400);
    assert.equal((await request(operatorToken,"/api/decision","POST",thirdTerms)).status,200);
    const policyView=await(await request(contributorToken,"/api/view")).json();
    assert.equal(policyView.data.points,12);assert.equal(policyView.policy.mode,"operator_only");assert.equal(policyView.policy.history.length,2);
    const scoring={mode:"table",defaultPoints:{small:2,medium:5,large:10},categoryPoints:{development:{small:4,medium:24,large:32}},expectedRevision:0,reason:"Synthetic scoring table"};
    assert.equal((await request(operatorToken,"/api/scoring-policy","POST",scoring)).status,403);
    assert.equal((await request(contributorToken,"/api/scoring-policy","POST",scoring)).status,403);
    assert.equal((await request(leadToken,"/api/scoring-policy","POST",scoring)).status,200);
    const fourth=await(await request(contributorToken,"/api/submit","POST",{...input,evidenceRef:"example:scoring"})).json();
    const fourthTerms={submissionId:fourth.id,awardSize:"medium",reason:"Custom scoring",expectedScoringRevision:1};
    assert.equal((await request(operatorToken,"/api/decision","POST",{...fourthTerms,expectedScoringRevision:0})).status,400);
    const fourthResponse=await request(operatorToken,"/api/decision","POST",fourthTerms);assert.equal(fourthResponse.status,200);assert.equal((await fourthResponse.json()).decision.awardedPoints,24);
    const scoringView=await(await request(contributorToken,"/api/view")).json();assert.equal(scoringView.data.points,36);assert.equal(scoringView.scoringPolicy.revision,1);
    console.log("Installed package HTTP table scoring PASS (lead scope, stale revision rejection, 24-point award).");
    const formula={mode:"formula",defaultPoints:{small:1,medium:3,large:8},categoryPoints:{},formula:{engine:"cel-js@8.0.0",expression:"size_points * effort",inputs:[{name:"effort",min:1,max:10}]},expectedRevision:1,reason:"Synthetic formula"};
    assert.equal((await request(operatorToken,"/api/scoring-policy","POST",formula)).status,403);
    assert.equal((await request(leadToken,"/api/scoring-policy","POST",{...formula,formula:{...formula.formula,expression:"size_points / (effort - 2)"}})).status,400);
    assert.equal((await request(leadToken,"/api/scoring-policy","POST",formula)).status,200);
    const fifth=await(await request(contributorToken,"/api/submit","POST",{...input,evidenceRef:"example:formula"})).json();
    const formulaTerms={submissionId:fifth.id,awardSize:"medium",reason:"Formula award",expectedScoringRevision:2,scoringInputs:{effort:8}};
    assert.equal((await request(operatorToken,"/api/decision","POST",{...formulaTerms,scoringInputs:{effort:11}})).status,400);
    const formulaResponse=await request(operatorToken,"/api/decision","POST",formulaTerms);assert.equal(formulaResponse.status,200);assert.equal((await formulaResponse.json()).decision.awardedPoints,24);
    assert.equal((await request(leadToken,"/api/policy","POST",{mode:"flexible",expectedRevision:2,reason:"Formula vote"})).status,200);
    const sixth=await(await request(contributorToken,"/api/submit","POST",{...input,evidenceRef:"example:formula-vote"})).json();
    const voteResponse=await request(operatorToken,"/api/propose-award","POST",{...formulaTerms,submissionId:sixth.id,scoringInputs:{effort:6}});assert.equal(voteResponse.status,200);const formulaVote=await voteResponse.json();assert.equal(formulaVote.collective.proposedPoints,18);
    assert.equal((await request(leadToken,"/api/scoring-policy","POST",{mode:"default",defaultPoints:{small:1,medium:3,large:8},categoryPoints:{},expectedRevision:2,reason:"Restore"})).status,200);
    assert.equal((await request(voterToken,"/api/vote","POST",{proposalId:formulaVote.id,choice:"yes"})).status,200);
    assert.equal((await request(operatorToken,"/api/finalize","POST",{proposalId:formulaVote.id})).status,200);
    const formulaFinalView=await(await request(contributorToken,"/api/view")).json();assert.equal(formulaFinalView.data.points,78);assert.equal(formulaFinalView.data.submissions.find(s=>s.id===sixth.id).decision.scoringInputs.effort,6);
    const distribution="/api/distribution/";
    for(const token of [operatorToken,contributorToken]){
      assert.equal((await (await request(token,"/api/view")).json()).distribution,undefined);
      for(const action of ["policy","close","review","approve","history"])
        assert.equal((await request(token,distribution+action,"POST",{})).status,403);
    }
    const panel=(await (await request(leadToken,"/api/view")).json()).distribution;
    const post=(action,data)=>request(leadToken,distribution+action,"POST",data);
    assert.equal((await post("policy",{expectedRevision:0,policy:{mode:"split",historicalBps:4000,recentPeriods:4},reason:"TEST"})).status,200);
    const closing={expectedRevision:1,expectedPeriod:1,expectedEvents:panel.pendingEvents,label:"One",revenueStatus:"revenue"};
    assert.equal((await post("close",closing)).status,200);
    assert.equal((await post("close",closing)).status,400);
    const reviewed=await (await post("review",{poolCents:101,period:1,projectId:"forged"})).json();
    assert.equal(reviewed.result.poolCents,101);
    assert.equal((await post("approve",{...reviewed.ticket,poolCents:102})).status,400);
    assert.equal((await post("approve",reviewed.ticket)).status,200);
    assert.equal((await post("approve",reviewed.ticket)).status,400);
    assert.deepEqual(await (await post("history",{id:reviewed.ticket.id})).json(),reviewed.result);
    console.log("Installed package HTTP distribution review PASS.");
    console.log("Installed package HTTP formula scoring PASS (lead scope, exhaustive validation, inputs, frozen vote across policy change).");
    console.log("Installed package HTTP policy transitions PASS (lead scope, mandatory vote, fallback, audited cancellation, direct recovery).");
  }finally{await close();}
}else{
  console.log(`Reference application: ${origin}\nContributor token: ${contributorToken}\nVoter token (Synthetic Bob): ${voterToken}\nOperator token: ${operatorToken}\nProject lead token: ${leadToken}\nSynthetic project: ${projectId}\nPress Ctrl+C to stop.`);
  process.once("SIGINT",()=>{void close();});process.once("SIGTERM",()=>{void close();});
}
