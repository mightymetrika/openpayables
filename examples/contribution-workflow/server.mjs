// Reference-only loopback server. Random ephemeral bearer tokens map to fixed host scopes.
// No hosted authentication, public registration, or real-project access is provided.
import { createServer } from "node:http";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import { OpenPayablesContributions } from "openpayables/contributions";
import { OpenPayablesReadOnly } from "openpayables/read";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const url=process.env.OPENPAYABLES_DATABASE_URL;
if(!url)throw new Error("Missing local TEST database URL");
const parsed=new URL(url);
if(!["postgres:","postgresql:"].includes(parsed.protocol)||!["127.0.0.1","localhost","[::1]"].includes(parsed.hostname)||parsed.pathname!=="/openpayables_test"||parsed.search||parsed.hash)throw new Error("Reference server requires a dedicated local TEST database");
const projectId=`reference-${randomUUID()}`;
const contributorId=`alice-${randomUUID()}`;
const operatorId="reference-operator";
const cli=new URL("./node_modules/openpayables/dist/cli/index.js",import.meta.url);
const cliPath=await import("node:url").then(m=>m.fileURLToPath(cli));
const invoke=(args)=>execFileSync(process.execPath,[cliPath,...args],{stdio:"ignore"});
invoke(["project","create",projectId,"Synthetic contribution reference"]);
invoke(["contributor","create",contributorId,"Synthetic Alice"]);
invoke(["project","join",projectId,contributorId]);
const contributor={role:"contributor",projectId,contributorId};
const operator={role:"operator",projectId,operatorId};
const contributorToken=randomBytes(32).toString("hex"),operatorToken=randomBytes(32).toString("hex");
const sessions=new Map([[contributorToken,contributor],[operatorToken,operator]]);
// Local synthetic fixture only: owner URL is used to avoid provisioning credentials in a demo.
// Real adopters must use the restricted contribution writer and independent read-only login.
const api=new OpenPayablesContributions(url),reader=new OpenPayablesReadOnly(url);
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
    if(req.method==="GET"&&req.url==="/api/view"){
      if(scope.role==="contributor"){
        const [categories,submissions,view]=await Promise.all([api.listCategories(scope),api.listOwnSubmissions(scope),reader.contributorView(scope.projectId,scope.contributorId)]);
        return json(res,200,{role:scope.role,categories,data:{displayName:view.displayName,points:view.points,recentCredits:view.recentCredits,submissions}});
      }
      const submissions=await api.listPendingSubmissions(scope);
      const ids=[...new Set(submissions.map(s=>s.contributorId))];
      const existingCreditsByContributor=Object.fromEntries(await Promise.all(ids.map(async id=>[id,(await reader.contributorView(scope.projectId,id)).recentCredits])));
      return json(res,200,{role:scope.role,submissions,existingCreditsByContributor});
    }
    if(req.method==="POST"&&req.url==="/api/submit"){
      if(scope.role!=="contributor")return json(res,403,{error:"Contributor access required"});
      const {category,description,evidenceRef}=await body(req);
      return json(res,200,await api.submitContribution(scope,{category,description,evidenceRef}));
    }
    if(req.method==="POST"&&req.url==="/api/decision"){
      if(scope.role!=="operator")return json(res,403,{error:"Operator access required"});
      const {submissionId,awardSize,reason}=await body(req);
      return json(res,200,awardSize===null?await api.rejectSubmission(scope,submissionId,reason):await api.approveSubmission(scope,submissionId,awardSize,reason));
    }
    return json(res,404,{error:"Not found"});
  }catch(error){
    // Never expose PostgreSQL details, secrets, or stack traces to browsers.
    const msg=error instanceof Error?error.message:"Request failed";
    const safe=/^(Invalid |Evidence already submitted|Submission already decided|Submission not found|Contributor not found)/.test(msg)?msg:"Request failed; verify the submission or review input.";
    if(!res.headersSent)json(res,400,{error:safe});else res.end();
  }
});
server.listen(0,"127.0.0.1");await once(server,"listening");origin=`http://127.0.0.1:${server.address().port}`;
async function close(){await new Promise(resolve=>server.close(resolve));await Promise.all([api.close(),reader.close()]);}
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
  }finally{await close();}
}else{
  console.log(`Reference application: ${origin}\nContributor token: ${contributorToken}\nOperator token: ${operatorToken}\nSynthetic project: ${projectId}\nPress Ctrl+C to stop.`);
  process.once("SIGINT",()=>{void close();});process.once("SIGTERM",()=>{void close();});
}
