"use client";
import { useId, useState, type FormEvent } from "react";
import { AWARD_POINTS, type AwardSize, type ContributionCategory, type ContributionInput, type ContributionReviewInput, type ContributionSubmission, type ContributionDashboardData, type ReviewCreditEvidence } from "../browser/index.js";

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
  className?: string;
}
function ReviewItem({submission:s,onDecision,credits}: {submission:ContributionSubmission;onDecision:ContributionReviewQueueProps["onDecision"];credits?:readonly ReviewCreditEvidence[]}) {
  const id=useId();
  const [size,setSize]=useState<AwardSize|"">("");
  const [reason,setReason]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [done,setDone]=useState(false);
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
      </fieldset>
    </form>{error&&<p role="alert">{error}</p>}{done&&<p role="status">Decision recorded.</p>}
  </article>;
}
export function ContributionReviewQueue({submissions,onDecision,className,existingCreditsByContributor}:ContributionReviewQueueProps) {
  const pending=submissions.filter(s=>s.decision===null);
  return <section className={className}><h2>Pending contribution review</h2>{pending.length===0?<p>No pending submissions.</p>:pending.map(s=><ReviewItem key={s.id} submission={s} onDecision={onDecision} credits={existingCreditsByContributor?.[s.contributorId]}/>)}</section>;
}
export function ContributorDashboard({data,className}:{data:ContributionDashboardData;className?:string}) {
  return <section className={className}><h2>{data.displayName} — Contribution dashboard</h2><p><strong>{data.points} points</strong></p><p>Contribution credits are not guaranteed payments, equity or ownership.</p>
    <h3>Recent credit history</h3>{data.recentCredits.length===0?<p>No credits recorded.</p>:<ul>{data.recentCredits.map(c=><li key={c.id}>{c.category}: {c.pointsDelta>0?"+":""}{c.pointsDelta} — {c.reason} ({c.at.slice(0,10)})</li>)}</ul>}
    <h3>My submissions</h3>{data.submissions.length===0?<p>No submissions.</p>:<ul>{data.submissions.map(s=><li key={s.id}><strong>{s.description}</strong> — {s.decision?.outcome??"pending"}{s.decision?.awardSize?` (${AWARD_POINTS[s.decision.awardSize]} points awarded)`:""}{s.decision&&<p>{s.decision.reason}</p>}</li>)}</ul>}
  </section>;
}
