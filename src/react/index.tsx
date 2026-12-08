"use client";
import { useId, useState, type FormEvent } from "react";
import { AWARD_POINTS, type AwardSize, type ContributionCategory, type ContributionInput, type ContributionReviewInput, type ContributionSubmission, type ContributionDashboardData, type ReviewCreditEvidence, type GovernanceProposal, type VoteChoice } from "../browser/index.js";

function message(error: unknown): string { return error instanceof Error ? error.message : "Request failed. Please try again."; }
export interface ContributionSubmissionFormProps {
  categories: readonly ContributionCategory[];
  onSubmit: (input: ContributionInput) => Promise<unknown>;
  className?: string;
}
export function ContributionSubmissionForm({categories,onSubmit,className}: ContributionSubmissionFormProps) {
  const id = useId();
  const [category,setCategory] = useState("");
  const [description,setDescription] = useState("");
  const [evidenceRef,setEvidenceRef] = useState("");
  const [busy,setBusy] = useState(false);
  const [status,setStatus] = useState("");
  const [failed,setFailed] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    setBusy(true); setStatus(""); setFailed(false);
    try { await onSubmit({category,description,evidenceRef}); setDescription(""); setEvidenceRef(""); setStatus("Contribution submitted for review."); }
    catch (error) { setFailed(true); setStatus(message(error)); } finally { setBusy(false); }
  }
  return <form className={className} onSubmit={submit}>
    <h2>Submit a contribution</h2>
    <fieldset disabled={busy}>
      <label htmlFor={`${id}-category`}>Category</label>
      <select id={`${id}-category`} required value={category} onChange={e=>setCategory(e.target.value)}>
        <option value="">Choose a category</option>{categories.map(c=><option key={c.code} value={c.code}>{c.code} — {c.description}</option>)}
      </select>
      <label htmlFor={`${id}-description`}>Description</label>
      <textarea id={`${id}-description`} required maxLength={4000} value={description} onChange={e=>setDescription(e.target.value)}/>
      <label htmlFor={`${id}-evidence`}>Evidence reference</label>
      <input id={`${id}-evidence`} required maxLength={1000} value={evidenceRef} onChange={e=>setEvidenceRef(e.target.value)} />
      <p>Use a stable reference for this contribution. Submission does not award credits.</p>
      <button type="submit" disabled={!categories.length}>{busy?"Submitting…":"Submit contribution"}</button>
    </fieldset>
    {status && <p role={failed?"alert":"status"}>{status}</p>}
  </form>;
}
export interface ContributionReviewQueueProps {
  submissions: readonly ContributionSubmission[];
  existingCreditsByContributor?: Readonly<Record<string, readonly ReviewCreditEvidence[]>>;
  onDecision: (input: ContributionReviewInput) => Promise<unknown>;
  onProposeAward?: (input: {submissionId:string; awardSize:AwardSize; reason:string}) => Promise<unknown>;
  reservedSubmissionIds?: readonly string[];
  className?: string;
}
function ReviewItem({submission:s,onDecision,onProposeAward,credits}: {submission:ContributionSubmission;onDecision:ContributionReviewQueueProps["onDecision"];onProposeAward?:ContributionReviewQueueProps["onProposeAward"];credits?:readonly ReviewCreditEvidence[]}) {
  const id=useId();
  const [size,setSize]=useState<AwardSize|"">("");
  const [reason,setReason]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [done,setDone]=useState(false);
  const [proposed,setProposed]=useState(false);
  async function propose() {
    if(!onProposeAward||!size||!reason.trim()||busy||done)return;
    setBusy(true);setError("");try{await onProposeAward({submissionId:s.id,awardSize:size,reason});setProposed(true);setDone(true);}catch(e){setError(message(e));}finally{setBusy(false);}
  }
  async function decide(awardSize:AwardSize|null) {
    if (busy || done || !reason.trim()) return;
    setBusy(true);setError("");
    try { await onDecision({submissionId:s.id,reason,awardSize});setDone(true); }
    catch(e){setError(message(e));}finally{setBusy(false);}
  }
  return <article>
    <h3>{s.displayName} — {s.category}</h3><p>{s.description}</p><p>Evidence: {s.evidenceRef}</p><p>Submitted: <time dateTime={s.submittedAt}>{s.submittedAt.slice(0,10)}</time></p>
    {credits && <details><summary>Recent credit evidence</summary>{credits.length===0?<p>No recent credit events.</p>:<ul>{credits.map(c=><li key={c.id}>{c.source}: {c.sourceId} — {c.category}, {c.pointsDelta} points ({c.reason})</li>)}</ul>}<p>Recent history is not an exhaustive duplicate check.</p></details>}
    <form onSubmit={e=>{e.preventDefault();if(size)void decide(size);}}>
      <fieldset disabled={busy||done}>
        <legend>Review contribution</legend>
        <p>Check the evidence and existing credit history (including GitHub and manual awards) before approving.</p>
        <label htmlFor={`${id}-size`}>Award size</label><select id={`${id}-size`} value={size} onChange={e=>setSize(e.target.value as AwardSize|"")}>
          <option value="">Select award</option>{(Object.keys(AWARD_POINTS) as AwardSize[]).map(a=><option key={a} value={a}>{a} — {AWARD_POINTS[a]} points</option>)}
        </select>
        <label htmlFor={`${id}-reason`}>Decision reason</label><textarea id={`${id}-reason`} required maxLength={4000} value={reason} onChange={e=>setReason(e.target.value)}/>
        <button type="submit" disabled={!size||!reason.trim()}>Approve award</button>{" "}<button type="button" disabled={!reason.trim()} onClick={()=>void decide(null)}>Decline</button>
        {onProposeAward&&<> <button type="button" disabled={!size||!reason.trim()} onClick={()=>void propose()}>Open award vote</button><p>Collective voting reserves this submission until the vote is finalized.</p></>}
      </fieldset>
    </form>{error&&<p role="alert">{error}</p>}{done&&<p role="status">{proposed?"Award vote opened.":"Decision recorded."}</p>}
  </article>;
}
export function ContributionReviewQueue({submissions,onDecision,onProposeAward,reservedSubmissionIds,className,existingCreditsByContributor}:ContributionReviewQueueProps) {
  const pending=submissions.filter(s=>s.decision===null&&!reservedSubmissionIds?.includes(s.id));
  return <section className={className}><h2>Pending contribution review</h2>{pending.length===0?<p>No pending submissions.</p>:pending.map(s=><ReviewItem key={s.id} submission={s} onDecision={onDecision} onProposeAward={onProposeAward} credits={existingCreditsByContributor?.[s.contributorId]}/>)}</section>;
}
export function ContributorDashboard({data,className,collectiveProposals}:{data:ContributionDashboardData;className?:string;collectiveProposals?:readonly GovernanceProposal[]}) {
  return <section className={className}><h2>{data.displayName} — Contribution dashboard</h2><p><strong>{data.points} points</strong></p><p>Contribution credits are not guaranteed payments, equity or ownership.</p>
    <h3>Recent credit history</h3>{data.recentCredits.length===0?<p>No credits recorded.</p>:<ul>{data.recentCredits.map(c=><li key={c.id}>{c.category}: {c.pointsDelta>0?"+":""}{c.pointsDelta} — {c.reason} ({c.at.slice(0,10)})</li>)}</ul>}
    <h3>My submissions</h3>{data.submissions.length===0?<p>No submissions.</p>:<ul>{data.submissions.map(s=><li key={s.id}><strong>{s.description}</strong> — {s.decision?.outcome??(collectiveProposals?.some(p=>p.collective?.submissionId===s.id&&p.status==="open")?"collective voting":"pending")}{s.decision?.awardSize?` (${AWARD_POINTS[s.decision.awardSize]} points awarded)`:""}{s.decision&&<p>{s.decision.reason}</p>}</li>)}</ul>}
  </section>;
}

export interface GovernancePanelProps {
  proposals: readonly GovernanceProposal[];
  onVote?: (id:string,choice:VoteChoice)=>Promise<unknown>;
  onFinalize?: (id:string)=>Promise<unknown>;
  onOpenAdvisory?: (title:string,description:string)=>Promise<unknown>;
  className?:string;
}
function ProposalItem({p,onVote,onFinalize}:{p:GovernanceProposal;onVote?:GovernancePanelProps["onVote"];onFinalize?:GovernancePanelProps["onFinalize"]}){
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[status,setStatus]=useState("");
  async function action(fn:()=>Promise<unknown>,success:string){if(busy)return;setBusy(true);setError("");setStatus("");try{await fn();setStatus(success);}catch(e){setError(message(e));}finally{setBusy(false);}}
  const a=p.collective,t=p.tally;
  const tallyValueStyle={margin:0,textAlign:"right",fontVariantNumeric:"tabular-nums"} as const;
  return <article><h3>{p.title} — {p.status}</h3><p>{p.description}</p>
    {a?<><p>Proposed award: <strong>{a.recipientName} — {AWARD_POINTS[a.awardSize]} points</strong></p><p>Evidence: {a.evidenceRef}</p><p>Proposed reason: {a.reason}</p><p>Deadline: <time dateTime={a.deadline}>{a.deadline}</time></p><p>Passage requires more than half of all eligible weight to vote Yes. The recipient cannot vote. Finalization is available after all votes are cast or the deadline passes.</p>{a.outcome&&<p><strong>{a.outcome==="approved"?`Approved — ${AWARD_POINTS[a.awardSize]} points awarded`:"Declined — no award"}</strong></p>}</>:<p>Advisory proposal — does not automatically award credits.</p>}
    <dl style={{display:"grid",gridTemplateColumns:"minmax(0, 1fr) max-content",gap:"0.25rem 1.5rem",maxWidth:"18rem"}}>
      <dt>Yes</dt><dd style={tallyValueStyle}>{t.yes}</dd>
      <dt>No</dt><dd style={tallyValueStyle}>{t.no}</dd>
      <dt>Abstain</dt><dd style={tallyValueStyle}>{t.abstain}</dd>
      <dt>Uncast</dt><dd style={tallyValueStyle}>{t.uncast}</dd>
      <dt style={{fontWeight:600}}>Eligible weight</dt><dd style={{...tallyValueStyle,fontWeight:600}}>{t.eligibleWeight}</dd>
    </dl>
    {onVote&&<><p>Your frozen voting weight: {p.myWeight}. {p.myVote?`Your vote: ${p.myVote}.`:p.myWeight===0?"You are not eligible for this proposal.":!p.canVote?"Voting is closed.":"Choose one immutable ballot."}</p>{p.canVote&&<fieldset disabled={busy||!!status}><legend>Cast vote</legend>{(["yes","no","abstain"] as VoteChoice[]).map(choice=><button key={choice} type="button" onClick={()=>void action(()=>onVote(p.id,choice),"Vote recorded.")}>{choice[0]!.toUpperCase()+choice.slice(1)}</button>)}</fieldset>}</>}
    {onFinalize&&p.status==="open"&&<><button type="button" disabled={busy||!!status||!p.canFinalize} onClick={()=>void action(()=>onFinalize(p.id),"Proposal finalized.")}>{a?"Finalize award vote":"Close advisory proposal"}</button>{!p.canFinalize&&<p>Waiting for remaining votes or the deadline.</p>}</>}
    {error&&<p role="alert">{error}</p>}{status&&<p role="status">{status}</p>}
  </article>;
}
function AdvisoryForm({onOpen}:{onOpen:NonNullable<GovernancePanelProps["onOpenAdvisory"]>}){
  const id=useId(),[title,setTitle]=useState(""),[description,setDescription]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[status,setStatus]=useState("");
  async function submit(e:FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError("");setStatus("");try{await onOpen(title,description);setTitle("");setDescription("");setStatus("Advisory proposal opened.");}catch(e){setError(message(e));}finally{setBusy(false);}}
  return <form onSubmit={submit}><fieldset disabled={busy}><legend>Open advisory proposal</legend><label htmlFor={`${id}-title`}>Title</label><input id={`${id}-title`} required maxLength={1000} value={title} onChange={e=>setTitle(e.target.value)}/><label htmlFor={`${id}-description`}>Description</label><textarea id={`${id}-description`} required maxLength={4000} value={description} onChange={e=>setDescription(e.target.value)}/><button type="submit">Open proposal</button></fieldset>{error&&<p role="alert">{error}</p>}{status&&<p role="status">{status}</p>}</form>;
}
export function GovernancePanel({proposals,onVote,onFinalize,onOpenAdvisory,className}:GovernancePanelProps){return <section className={className}><h2>Governance</h2>{onOpenAdvisory&&<AdvisoryForm onOpen={onOpenAdvisory}/>} {proposals.length===0?<p>No proposals.</p>:proposals.map(p=><ProposalItem key={p.id} p={p} onVote={onVote} onFinalize={onFinalize}/>)}</section>;}
