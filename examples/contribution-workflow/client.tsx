import { useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { DistributionManagement, ContributionSubmissionForm, ContributionReviewQueue, ContributorDashboard, GovernancePanel, ProjectGovernanceSettings, ProjectScoringSettings } from "openpayables/react";
import type { DistributionPanel, ContributionCategory, ContributionDashboardData, ContributionSubmission, ReviewCreditEvidence, GovernanceProposal, ProjectApprovalPolicy, ProjectScoringPolicy } from "openpayables/browser";
type View={role:"contributor";categories:ContributionCategory[];data:ContributionDashboardData;proposals:GovernanceProposal[];policy:ProjectApprovalPolicy;scoringPolicy:ProjectScoringPolicy}|{role:"operator";submissions:ContributionSubmission[];existingCreditsByContributor:Record<string,ReviewCreditEvidence[]>;proposals:GovernanceProposal[];reservedSubmissionIds:string[];policy:ProjectApprovalPolicy;scoringPolicy:ProjectScoringPolicy;categories:ContributionCategory[];canManagePolicy:boolean;distribution?:DistributionPanel};
async function request(token:string,path:string,data?:unknown){
  const res=await fetch(path,{method:data===undefined?"GET":"POST",headers:{Authorization:`Bearer ${token}`,...(data===undefined?{}:{"Content-Type":"application/json"})},...(data===undefined?{}:{body:JSON.stringify(data)})});
  const result=await res.json();if(!res.ok)throw new Error(result.error??"Request failed");return result;
}
function App(){
  const [entry,setEntry]=useState("");const [token,setToken]=useState("");const [view,setView]=useState<View|null>(null);const [error,setError]=useState("");const [busy,setBusy]=useState(false);
  async function refresh(t=token){setError("");try{setView(await request(t,"/api/view"));}catch(e){setError(e instanceof Error?e.message:"Request failed");throw e;}}
  async function login(e:FormEvent){e.preventDefault();setBusy(true);setError("");try{await refresh(entry);setToken(entry);setEntry("");}catch{/* already displayed */}finally{setBusy(false);}}
  async function mutate(path:string,data:unknown){await request(token,path,data);try{await refresh();}catch{/* write already accepted; refresh can be retried */}}
  if(!token||!view)return <main><h1>OpenPayables contribution workflow</h1><p>Local reference application — synthetic project only. Paste a demonstration token from the terminal.</p><form onSubmit={login}><label htmlFor="token">Demonstration token</label><input id="token" type="password" autoComplete="off" value={entry} onChange={e=>setEntry(e.target.value)} required/><button disabled={busy}>Enter</button></form>{error&&<p role="alert">{error}</p>}</main>;
  return <main><h1>OpenPayables contribution workflow</h1><p>Local reference · {view.role==="operator"&&view.canManagePolicy?"project lead":view.role}</p><nav><button onClick={()=>{void refresh().catch(()=>{});}}>Refresh</button>{" "}<button onClick={()=>{setToken("");setView(null);setError("");}}>Switch identity</button></nav>{error&&<p role="alert">{error}</p>}<ProjectGovernanceSettings policy={view.policy} onChangePolicy={view.role==="operator"&&view.canManagePolicy?input=>mutate("/api/policy",input):undefined}/><ProjectScoringSettings policy={view.scoringPolicy} categories={view.categories} onChangePolicy={view.role==="operator"&&view.canManagePolicy?input=>mutate("/api/scoring-policy",input):undefined}/>
  {view.role==="operator"&&view.canManagePolicy&&view.distribution&&<DistributionManagement data={view.distribution} actions={{
    change:input=>mutate("/api/distribution/policy",input),
    close:input=>mutate("/api/distribution/close",input),
    review:input=>request(token,"/api/distribution/review",input),
    approve:input=>mutate("/api/distribution/approve",input),
    history:id=>request(token,"/api/distribution/history",{id}),
  }}/>}
  {view.role==="contributor"?<><ContributionSubmissionForm categories={view.categories} onSubmit={input=>mutate("/api/submit",input)}/><ContributorDashboard data={view.data} collectiveProposals={view.proposals}/><GovernancePanel proposals={view.proposals} onVote={(proposalId,choice)=>mutate("/api/vote",{proposalId,choice})}/></>:<><ContributionReviewQueue approvalMode={view.policy.mode} scoringPolicy={view.scoringPolicy} submissions={view.submissions} existingCreditsByContributor={view.existingCreditsByContributor} reservedSubmissionIds={view.reservedSubmissionIds} onDecision={input=>mutate("/api/decision",input)} onProposeAward={input=>mutate("/api/propose-award",input)}/><GovernancePanel proposals={view.proposals} onFinalize={proposalId=>mutate("/api/finalize",{proposalId})} onOpenAdvisory={(title,description)=>mutate("/api/advisory",{title,description})} onCancelAward={view.canManagePolicy?(proposalId,reason)=>mutate("/api/cancel-award",{proposalId,reason}):undefined}/></>}</main>;
}
const root=document.getElementById("root");if(!root)throw new Error("Missing root");createRoot(root).render(<App/>);
