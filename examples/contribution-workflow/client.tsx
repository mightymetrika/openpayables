import { useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { ContributionSubmissionForm, ContributionReviewQueue, ContributorDashboard, GovernancePanel } from "openpayables/react";
import type { ContributionCategory, ContributionDashboardData, ContributionSubmission, ReviewCreditEvidence, GovernanceProposal } from "openpayables/browser";
type View={role:"contributor";categories:ContributionCategory[];data:ContributionDashboardData;proposals:GovernanceProposal[]}|{role:"operator";submissions:ContributionSubmission[];existingCreditsByContributor:Record<string,ReviewCreditEvidence[]>;proposals:GovernanceProposal[];reservedSubmissionIds:string[]};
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
  return <main><h1>OpenPayables contribution workflow</h1><p>Local reference · {view.role}</p><nav><button onClick={()=>{void refresh().catch(()=>{});}}>Refresh</button>{" "}<button onClick={()=>{setToken("");setView(null);setError("");}}>Switch identity</button></nav>{error&&<p role="alert">{error}</p>}{view.role==="contributor"?<><ContributionSubmissionForm categories={view.categories} onSubmit={input=>mutate("/api/submit",input)}/><ContributorDashboard data={view.data} collectiveProposals={view.proposals}/><GovernancePanel proposals={view.proposals} onVote={(proposalId,choice)=>mutate("/api/vote",{proposalId,choice})}/></>:<><ContributionReviewQueue submissions={view.submissions} existingCreditsByContributor={view.existingCreditsByContributor} reservedSubmissionIds={view.reservedSubmissionIds} onDecision={input=>mutate("/api/decision",input)} onProposeAward={input=>mutate("/api/propose-award",input)}/><GovernancePanel proposals={view.proposals} onFinalize={proposalId=>mutate("/api/finalize",{proposalId})} onOpenAdvisory={(title,description)=>mutate("/api/advisory",{title,description})}/></>}</main>;
}
const root=document.getElementById("root");if(!root)throw new Error("Missing root");createRoot(root).render(<App/>);
