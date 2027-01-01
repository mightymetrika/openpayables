"use client";
import { useId, useState, type FormEvent } from "react";
import { AWARD_POINTS, FORMULA_ENGINE, MAX_AWARD_POINTS, type FormulaInputDefinition, type ScoringInputs, defaultScoringConfig, previewScoringPoints, validateScoringConfig, type ScoringRow, type ScoringPolicyInput, type ProjectScoringPolicy, type AwardSize, type ContributionCategory, type ContributionInput, type ContributionReviewInput, type ContributionSubmission, type ContributionDashboardData, type ReviewCreditEvidence, type GovernanceProposal, type VoteChoice, type ApprovalPolicy, type ProjectApprovalPolicy, type ApprovalPolicyInput } from "../browser/index.js";

function FormulaValues({definitions,values,onChange}:{definitions:readonly FormulaInputDefinition[];values:ScoringInputs;onChange:(values:ScoringInputs)=>void}) {
  const id=useId();
  return <fieldset><legend>Formula inputs</legend>{definitions.length===0?<p>No additional inputs required.</p>:definitions.map((d,i)=><div key={i}><label htmlFor={`${id}-${i}`}>{d.name || "Input"} ({d.min} to {d.max})</label><input id={`${id}-${i}`} type="number" step={1} min={d.min} max={d.max} value={values[d.name]??""} onChange={e=>{const next={...values};if(e.target.value==="")delete next[d.name];else next[d.name]=Number(e.target.value);onChange(next);}}/></div>)}</fieldset>;
}
function FormulaTerms({inputs,revision}:{inputs:ScoringInputs;revision?:number}){
  return <p>Formula revision {revision??"—"}{Object.entries(inputs).length>0?`: ${Object.entries(inputs).map(([name,value])=>`${name} = ${value}`).join(", ")}`:" (no additional inputs)"}</p>;
}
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
  onProposeAward?: (input: {submissionId:string; awardSize:AwardSize; reason:string; expectedScoringRevision?:number; scoringInputs?:ScoringInputs}) => Promise<unknown>;
  reservedSubmissionIds?: readonly string[];
  approvalMode?: ApprovalPolicy;
  scoringPolicy?: ProjectScoringPolicy;
  className?: string;
}
function ReviewItem({submission:s,onDecision,onProposeAward,credits,approvalMode,scoringPolicy}: {submission:ContributionSubmission;onDecision:ContributionReviewQueueProps["onDecision"];onProposeAward?:ContributionReviewQueueProps["onProposeAward"];credits?:readonly ReviewCreditEvidence[];approvalMode:ApprovalPolicy;scoringPolicy?:ProjectScoringPolicy}) {
  const id=useId();
  const [size,setSize]=useState<AwardSize|"">("");
  const [reason,setReason]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [done,setDone]=useState(false);
  const [proposed,setProposed]=useState(false);
  const [scoringInputs,setScoringInputs]=useState<ScoringInputs>({});
  const formula=scoringPolicy?.mode==="formula"?scoringPolicy.formula:undefined;
  let scores:ScoringRow|null=null;
  let scoringError="";
  try{scores=scoringPolicy?{small:previewScoringPoints(scoringPolicy,s.category,"small",formula?scoringInputs:undefined),medium:previewScoringPoints(scoringPolicy,s.category,"medium",formula?scoringInputs:undefined),large:previewScoringPoints(scoringPolicy,s.category,"large",formula?scoringInputs:undefined)}:{...AWARD_POINTS};}catch(e){scoringError=message(e);}
  const scoringRevision=scoringPolicy?{expectedScoringRevision:scoringPolicy.revision,...(formula?{scoringInputs}:{})}:{};
  const canApprove=approvalMode!=="collective_required", canPropose=approvalMode!=="operator_only"&&!!onProposeAward;
  async function propose() {
    if(!canPropose||!onProposeAward||!size||!reason.trim()||busy||done||!scores)return;
    setBusy(true);setError("");try{await onProposeAward({submissionId:s.id,awardSize:size,reason,...scoringRevision});setProposed(true);setDone(true);}catch(e){setError(message(e));}finally{setBusy(false);}
  }
  async function decide(awardSize:AwardSize|null) {
    if (busy || done || !reason.trim() || (awardSize!==null&&(!canApprove||!scores))) return;
    setBusy(true);setError("");
    try { await onDecision({submissionId:s.id,reason,awardSize,...(awardSize!==null?scoringRevision:{})});setDone(true); }
    catch(e){setError(message(e));}finally{setBusy(false);}
  }
  return <article>
    <h3>{s.displayName} — {s.category}</h3><p>{s.description}</p><p>Evidence: {s.evidenceRef}</p><p>Submitted: <time dateTime={s.submittedAt}>{s.submittedAt.slice(0,10)}</time></p>
    {credits && <details><summary>Recent credit evidence</summary>{credits.length===0?<p>No recent credit events.</p>:<ul>{credits.map(c=><li key={c.id}>{c.source}: {c.sourceId} — {c.category}, {c.pointsDelta} points ({c.reason})</li>)}</ul>}<p>Recent history is not an exhaustive duplicate check.</p></details>}
    <form onSubmit={e=>{e.preventDefault();if(size&&canApprove)void decide(size);}}>
      <fieldset disabled={busy||done}>
        <legend>Review contribution</legend>
        <p>Check the evidence and existing credit history (including GitHub and manual awards) before approving.</p>
        {formula&&<><p>Scoring formula: <code>{formula.expression}</code></p><FormulaValues definitions={formula.inputs} values={scoringInputs} onChange={setScoringInputs}/></>}
        {scoringError&&<p role="alert">{scoringError}</p>}
        <label htmlFor={`${id}-size`}>Award size</label><select id={`${id}-size`} value={size} onChange={e=>setSize(e.target.value as AwardSize|"")}>
          <option value="">Select award</option>{(Object.keys(AWARD_POINTS) as AwardSize[]).map(a=><option key={a} value={a}>{a}{scores?` — ${scores[a]} points`:""}</option>)}
        </select>
        <label htmlFor={`${id}-reason`}>Decision reason</label><textarea id={`${id}-reason`} required maxLength={4000} value={reason} onChange={e=>setReason(e.target.value)}/>
        {canApprove&&<><button type="submit" disabled={!size||!reason.trim()||!scores}>Approve award</button>{" "}</>}<button type="button" disabled={!reason.trim()} onClick={()=>void decide(null)}>Decline</button>
        {canPropose&&<> <button type="button" disabled={!size||!reason.trim()||!scores} onClick={()=>void propose()}>Open award vote</button><p>Collective voting reserves this submission until finalized or cancelled by the project lead.</p></>}
      </fieldset>
    </form>{error&&<p role="alert">{error}</p>}{done&&<p role="status">{proposed?"Award vote opened.":"Decision recorded."}</p>}
  </article>;
}
export function ContributionReviewQueue({submissions,onDecision,onProposeAward,reservedSubmissionIds,className,existingCreditsByContributor,approvalMode="flexible",scoringPolicy}:ContributionReviewQueueProps) {
  const pending=submissions.filter(s=>s.decision===null&&!reservedSubmissionIds?.includes(s.id));
  return <section className={className}><h2>Pending contribution review</h2>{approvalMode==="collective_required"&&!onProposeAward&&<p>Collective approval required; award voting is not configured.</p>}{pending.length===0?<p>No pending submissions.</p>:pending.map(s=><ReviewItem key={`${s.id}:${scoringPolicy?.revision??0}`} submission={s} approvalMode={approvalMode} scoringPolicy={scoringPolicy} onDecision={onDecision} onProposeAward={onProposeAward} credits={existingCreditsByContributor?.[s.contributorId]}/>)}</section>;
}
export function ContributorDashboard({data,className,collectiveProposals}:{data:ContributionDashboardData;className?:string;collectiveProposals?:readonly GovernanceProposal[]}) {
  return <section className={className}><h2>{data.displayName} — Contribution dashboard</h2><p><strong>{data.points} points</strong></p><p>Contribution credits are not guaranteed payments, equity or ownership.</p>
    <h3>Recent credit history</h3>{data.recentCredits.length===0?<p>No credits recorded.</p>:<ul>{data.recentCredits.map(c=><li key={c.id}>{c.category}: {c.pointsDelta>0?"+":""}{c.pointsDelta} — {c.reason} ({c.at.slice(0,10)})</li>)}</ul>}
    <h3>My submissions</h3>{data.submissions.length===0?<p>No submissions.</p>:<ul>{data.submissions.map(s=><li key={s.id}><strong>{s.description}</strong> — {s.decision?.outcome??(collectiveProposals?.some(p=>p.collective?.submissionId===s.id&&p.status==="open")?"collective voting":"pending")}{s.decision?.awardSize?` (${s.decision.awardedPoints??AWARD_POINTS[s.decision.awardSize]} points awarded)`:""}{s.decision&&<p>{s.decision.reason}</p>}{s.decision?.scoringInputs&&<FormulaTerms inputs={s.decision.scoringInputs} revision={s.decision.scoringRevision}/>}</li>)}</ul>}
  </section>;
}

export interface GovernancePanelProps {
  proposals: readonly GovernanceProposal[];
  onVote?: (id:string,choice:VoteChoice)=>Promise<unknown>;
  onFinalize?: (id:string)=>Promise<unknown>;
  onOpenAdvisory?: (title:string,description:string)=>Promise<unknown>;
  onCancelAward?: (id:string,reason:string)=>Promise<unknown>;
  className?:string;
}
function ProposalItem({p,onVote,onFinalize,onCancelAward}:{p:GovernanceProposal;onVote?:GovernancePanelProps["onVote"];onFinalize?:GovernancePanelProps["onFinalize"];onCancelAward?:GovernancePanelProps["onCancelAward"]}){
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[status,setStatus]=useState("");
  async function action(fn:()=>Promise<unknown>,success:string){if(busy)return;setBusy(true);setError("");setStatus("");try{await fn();setStatus(success);}catch(e){setError(message(e));}finally{setBusy(false);}}
  const a=p.collective,t=p.tally;
  const cancelId=useId(),[cancelReason,setCancelReason]=useState("");
  const tallyValueStyle={margin:0,textAlign:"right",fontVariantNumeric:"tabular-nums"} as const;
  return <article><h3>{p.title} — {p.cancellation?"cancelled":p.status}</h3><p>{p.description}</p>
    {a?<><p>Proposed award: <strong>{a.recipientName} — {a.proposedPoints??AWARD_POINTS[a.awardSize]} points</strong></p><p>Evidence: {a.evidenceRef}</p>{a.scoringInputs&&<FormulaTerms inputs={a.scoringInputs} revision={a.scoringRevision}/>}<p>Proposed reason: {a.reason}</p><p>Deadline: <time dateTime={a.deadline}>{a.deadline}</time></p><p>Passage requires more than half of all eligible weight to vote Yes. The recipient cannot vote. Finalization is available after all votes are cast or the deadline passes.</p>{a.outcome&&<p><strong>{a.outcome==="approved"?`Approved — ${a.proposedPoints??AWARD_POINTS[a.awardSize]} points awarded`:"Declined — no award"}</strong></p>}</>:<p>Advisory proposal — does not automatically award credits.</p>}
    {p.cancellation&&<p><strong>Cancelled — no award from this vote.</strong> {p.cancellation.reason} ({p.cancellation.cancelledBy}, <time dateTime={p.cancellation.cancelledAt}>{p.cancellation.cancelledAt}</time>)</p>}
    <dl style={{display:"grid",gridTemplateColumns:"minmax(0, 1fr) max-content",gap:"0.25rem 1.5rem",maxWidth:"18rem"}}>
      <dt>Yes</dt><dd style={tallyValueStyle}>{t.yes}</dd>
      <dt>No</dt><dd style={tallyValueStyle}>{t.no}</dd>
      <dt>Abstain</dt><dd style={tallyValueStyle}>{t.abstain}</dd>
      <dt>Uncast</dt><dd style={tallyValueStyle}>{t.uncast}</dd>
      <dt style={{fontWeight:600}}>Eligible weight</dt><dd style={{...tallyValueStyle,fontWeight:600}}>{t.eligibleWeight}</dd>
    </dl>
    {onVote&&<><p>Your frozen voting weight: {p.myWeight}. {p.myVote?`Your vote: ${p.myVote}.`:p.myWeight===0?"You are not eligible for this proposal.":!p.canVote?"Voting is closed.":"Choose one immutable ballot."}</p>{p.canVote&&<fieldset disabled={busy||!!status}><legend>Cast vote</legend>{(["yes","no","abstain"] as VoteChoice[]).map(choice=><button key={choice} type="button" onClick={()=>void action(()=>onVote(p.id,choice),"Vote recorded.")}>{choice[0]!.toUpperCase()+choice.slice(1)}</button>)}</fieldset>}</>}
    {onFinalize&&p.status==="open"&&<><button type="button" disabled={busy||!!status||!p.canFinalize} onClick={()=>void action(()=>onFinalize(p.id),"Proposal finalized.")}>{a?"Finalize award vote":"Close advisory proposal"}</button>{!p.canFinalize&&<p>Waiting for remaining votes or the deadline.</p>}</>}
    {onCancelAward&&a&&p.status==="open"&&<form onSubmit={e=>{e.preventDefault();if(cancelReason.trim())void action(()=>onCancelAward(p.id,cancelReason),"Award vote cancelled.");}}><fieldset disabled={busy||!!status}><legend>Project lead: cancel award vote</legend><p>Preserve ballots and return the submission to review. No points are awarded by this vote.</p><label htmlFor={cancelId}>Cancellation reason</label><textarea id={cancelId} required maxLength={4000} value={cancelReason} onChange={e=>setCancelReason(e.target.value)}/><button type="submit" disabled={!cancelReason.trim()}>Cancel award vote</button></fieldset></form>}
    {error&&<p role="alert">{error}</p>}{status&&<p role="status">{status}</p>}
  </article>;
}
function AdvisoryForm({onOpen}:{onOpen:NonNullable<GovernancePanelProps["onOpenAdvisory"]>}){
  const id=useId(),[title,setTitle]=useState(""),[description,setDescription]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[status,setStatus]=useState("");
  async function submit(e:FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError("");setStatus("");try{await onOpen(title,description);setTitle("");setDescription("");setStatus("Advisory proposal opened.");}catch(e){setError(message(e));}finally{setBusy(false);}}
  return <form onSubmit={submit}><fieldset disabled={busy}><legend>Open advisory proposal</legend><label htmlFor={`${id}-title`}>Title</label><input id={`${id}-title`} required maxLength={1000} value={title} onChange={e=>setTitle(e.target.value)}/><label htmlFor={`${id}-description`}>Description</label><textarea id={`${id}-description`} required maxLength={4000} value={description} onChange={e=>setDescription(e.target.value)}/><button type="submit">Open proposal</button></fieldset>{error&&<p role="alert">{error}</p>}{status&&<p role="status">{status}</p>}</form>;
}
export function GovernancePanel({proposals,onVote,onFinalize,onOpenAdvisory,onCancelAward,className}:GovernancePanelProps){return <section className={className}><h2>Governance</h2>{onOpenAdvisory&&<AdvisoryForm onOpen={onOpenAdvisory}/>} {proposals.length===0?<p>No proposals.</p>:proposals.map(p=><ProposalItem key={p.id} p={p} onVote={onVote} onFinalize={onFinalize} onCancelAward={onCancelAward}/>)}</section>;}

const policyLabels: Record<ApprovalPolicy,string>={operator_only:"Operator only",flexible:"Flexible approval",collective_required:"Collective approval required"};
export interface ProjectGovernanceSettingsProps {
  policy: ProjectApprovalPolicy;
  /** Supply only for a host-authorized project lead; omission gives a read-only policy summary. */
  onChangePolicy?: (input:ApprovalPolicyInput)=>Promise<unknown>;
  className?:string;
}
function PolicyChangeForm({policy,onChangePolicy}:{policy:ProjectApprovalPolicy;onChangePolicy:NonNullable<ProjectGovernanceSettingsProps["onChangePolicy"]>}) {
  const id=useId(),[mode,setMode]=useState<ApprovalPolicy>(policy.mode),[reason,setReason]=useState(""),[busy,setBusy]=useState(false),[status,setStatus]=useState(""),[error,setError]=useState("");
  async function submit(e:FormEvent){e.preventDefault();if(busy||mode===policy.mode||!reason.trim())return;setBusy(true);setError("");setStatus("");try{await onChangePolicy({mode,reason,expectedRevision:policy.revision});setReason("");setStatus("Policy change recorded.");}catch(e){setError(message(e));}finally{setBusy(false);}}
  return <form onSubmit={submit}><fieldset disabled={busy}><legend>Change contribution approval policy</legend><label htmlFor={`${id}-mode`}>Approval policy</label><select id={`${id}-mode`} value={mode} onChange={e=>setMode(e.target.value as ApprovalPolicy)}>{(Object.keys(policyLabels) as ApprovalPolicy[]).map(m=><option key={m} value={m}>{policyLabels[m]}</option>)}</select><label htmlFor={`${id}-reason`}>Reason for change</label><textarea id={`${id}-reason`} required maxLength={4000} value={reason} onChange={e=>setReason(e.target.value)}/><p>Changes apply to new award decisions and vote openings. Open votes remain active unless separately cancelled. Existing credits and ballots are preserved.</p><button type="submit" disabled={mode===policy.mode||!reason.trim()}>Save approval policy</button></fieldset>{error&&<p role="alert">{error}</p>}{status&&<p role="status">{status}</p>}</form>;
}
export function ProjectGovernanceSettings({policy,onChangePolicy,className}:ProjectGovernanceSettingsProps){
  return <section className={className}><h2>Project governance settings</h2><p>Current approval policy: <strong>{policyLabels[policy.mode]}</strong></p><p>{policy.mode==="operator_only"?"New awards are decided directly by authorized operators.":policy.mode==="flexible"?"Operators may award points directly or open an award vote.":"New positive credit awards require a successful collective vote. If no eligible voters exist, the lead may change policy."}</p>{onChangePolicy&&<PolicyChangeForm key={policy.revision} policy={policy} onChangePolicy={onChangePolicy}/>}<h3>Policy change history</h3>{policy.history.length===0?<p>No explicit policy changes recorded.</p>:<><ol>{policy.history.map(c=><li key={c.revision}><strong>{policyLabels[c.previousMode]} → {policyLabels[c.mode]}</strong><p>{c.reason} ({c.changedBy}, <time dateTime={c.changedAt}>{c.changedAt}</time>)</p></li>)}</ol>{policy.history.length===50&&<p>Showing the latest 50 changes.</p>}</>}</section>;
}

export interface ProjectScoringSettingsProps {
  policy: ProjectScoringPolicy;
  categories: readonly ContributionCategory[];
  /** Omit for all non-lead viewers. The trusted server must also authorize activation. */
  onChangePolicy?: (input:ScoringPolicyInput)=>Promise<unknown>;
  className?:string;
}
const scoringSizes: AwardSize[]=["small","medium","large"];
function ScoringRowInputs({row,onChange,label}:{row:ScoringRow;onChange:(row:ScoringRow)=>void;label:string}){
  const id=useId();
  return <fieldset><legend>{label}</legend>{scoringSizes.map(size=><div key={size}><label htmlFor={`${id}-${size}`}>{size[0]!.toUpperCase()+size.slice(1)} points</label><input id={`${id}-${size}`} type="number" min={1} max={MAX_AWARD_POINTS} step={1} required value={row[size]} onChange={e=>onChange({...row,[size]:Number(e.target.value)})}/></div>)}</fieldset>;
}
function ScoringChangeForm({policy,categories,onChangePolicy}:{policy:ProjectScoringPolicy;categories:readonly ContributionCategory[];onChangePolicy:NonNullable<ProjectScoringSettingsProps["onChangePolicy"]>}){
  const id=useId(),[mode,setMode]=useState(policy.mode),[defaults,setDefaults]=useState<ScoringRow>({...policy.defaultPoints}),[overrides,setOverrides]=useState<Record<string,ScoringRow>>({...policy.categoryPoints});
  const [expression,setExpression]=useState(policy.formula?.expression??"size_points * effort");
  const [definitions,setDefinitions]=useState<FormulaInputDefinition[]>(policy.formula?.inputs??[{name:"effort",min:1,max:10}]);
  const [values,setValues]=useState<ScoringInputs>(Object.fromEntries((policy.formula?.inputs??[{name:"effort",min:1,max:10}]).map(d=>[d.name,d.min])));
  const [reason,setReason]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[status,setStatus]=useState("");
  const [category,setCategory]=useState(categories[0]?.code??"");
  const draft=mode==="default"?defaultScoringConfig():mode==="formula"?{...defaultScoringConfig(),mode,formula:{engine:FORMULA_ENGINE,expression,inputs:definitions}}:{mode,defaultPoints:defaults,categoryPoints:overrides};
  const example=Object.fromEntries(definitions.map(d=>[d.name,values[d.name]??d.min]));
  function changeDefinition(i:number,patch:Partial<FormulaInputDefinition>){setDefinitions(old=>old.map((d,j)=>i===j?{...d,...patch}:d));}
  let preview:ScoringRow|null=null,validation="";
  try { const config=validateScoringConfig(draft); preview={small:previewScoringPoints(config,category,"small",mode==="formula"?example:undefined),medium:previewScoringPoints(config,category,"medium",mode==="formula"?example:undefined),large:previewScoringPoints(config,category,"large",mode==="formula"?example:undefined)}; }
  catch(e){validation=message(e);}
  function toggle(code:string,checked:boolean){setOverrides(old=>checked?{...old,[code]:{...defaults}}:Object.fromEntries(Object.entries(old).filter(([key])=>key!==code)));}
  async function submit(e:FormEvent){e.preventDefault();if(busy||!reason.trim()||validation)return;setBusy(true);setError("");setStatus("");try{await onChangePolicy({...validateScoringConfig(draft),expectedRevision:policy.revision,reason});setReason("");setStatus("Scoring policy activated.");}catch(e){setError(message(e));}finally{setBusy(false);}}
  return <form onSubmit={submit}><fieldset disabled={busy}><legend>Change contribution scoring policy</legend>
    <label htmlFor={`${id}-mode`}>Scoring policy</label><select id={`${id}-mode`} value={mode} onChange={e=>setMode(e.target.value as ProjectScoringPolicy["mode"])}><option value="default">Default (1 / 3 / 8)</option><option value="table">Custom scoring table</option><option value="formula">Mathematical expression (CEL)</option></select>
    {mode==="table"&&<><ScoringRowInputs label="Default points for all categories" row={defaults} onChange={setDefaults}/><p>Optionally override points for individual contribution categories.</p>{categories.map(c=><div key={c.code}><label><input type="checkbox" checked={Object.hasOwn(overrides,c.code)} onChange={e=>toggle(c.code,e.target.checked)}/> {c.code}</label>{Object.hasOwn(overrides,c.code)&&<ScoringRowInputs label={`${c.code} points`} row={overrides[c.code]!} onChange={row=>setOverrides(old=>({...old,[c.code]:row}))}/>}</div>)}</>}
    {mode==="formula"&&<><label htmlFor={`${id}-expression`}>CEL expression</label><textarea id={`${id}-expression`} maxLength={512} required value={expression} onChange={e=>setExpression(e.target.value)}/><p>Use size_points (1, 3, or 8), named integer inputs, arithmetic, comparisons, conditional expressions and double() for fractional arithmetic. Positive results are rounded to the nearest integer (half up). All allowed combinations must be valid; maximum 4096 combinations including the three sizes.</p><fieldset><legend>Input definitions</legend>{definitions.map((d,i)=><div key={i}><label htmlFor={`${id}-name-${i}`}>Input name</label><input id={`${id}-name-${i}`} value={d.name} maxLength={32} required onChange={e=>changeDefinition(i,{name:e.target.value})}/><label htmlFor={`${id}-min-${i}`}>Minimum</label><input id={`${id}-min-${i}`} type="number" step={1} required value={d.min} onChange={e=>changeDefinition(i,{min:Number(e.target.value)})}/><label htmlFor={`${id}-max-${i}`}>Maximum</label><input id={`${id}-max-${i}`} type="number" step={1} required value={d.max} onChange={e=>changeDefinition(i,{max:Number(e.target.value)})}/><button type="button" onClick={()=>setDefinitions(old=>old.filter((_,j)=>i!==j))}>Remove input</button></div>)}<button type="button" disabled={definitions.length>=4} onClick={()=>setDefinitions(old=>[...old,{name:`input${old.length+1}`,min:1,max:5}])}>Add input</button></fieldset><FormulaValues definitions={definitions} values={example} onChange={setValues}/></>}
    <h3>Preview</h3>{mode!=="formula"&&<><label htmlFor={`${id}-category`}>Preview category</label><select id={`${id}-category`} value={category} onChange={e=>setCategory(e.target.value)}>{categories.length===0&&<option value="">Default points</option>}{categories.map(c=><option key={c.code} value={c.code}>{c.code}</option>)}</select></>}
    {preview&&<p>Small: {preview.small} · Medium: {preview.medium} · Large: {preview.large} points</p>}{validation&&<p role="alert">{validation}</p>}
    <p>Preview creates no credits. Activating changes new award decisions and vote openings, not historical awards or open votes.</p><label htmlFor={`${id}-reason`}>Reason for change</label><textarea id={`${id}-reason`} required maxLength={4000} value={reason} onChange={e=>setReason(e.target.value)}/><button type="submit" disabled={!reason.trim()||!!validation}>Activate scoring policy</button>
  </fieldset>{error&&<p role="alert">{error}</p>}{status&&<p role="status">{status}</p>}</form>;
}
export function ProjectScoringSettings({policy,categories,onChangePolicy,className}:ProjectScoringSettingsProps){
  return <section className={className}><h2>Project scoring settings</h2><p>Current scoring policy: <strong>{policy.mode==="default"?"Default (1 / 3 / 8)":policy.mode==="formula"?"Mathematical expression":"Custom scoring table"}</strong> (revision {policy.revision})</p>{policy.formula?<><p>Expression: <code>{policy.formula.expression}</code></p><p>{policy.formula.inputs.map(d=>`${d.name}: ${d.min}–${d.max}`).join(", ")||"No additional inputs"}</p></>:<p>Default points: {policy.defaultPoints.small} / {policy.defaultPoints.medium} / {policy.defaultPoints.large}</p>}
    {Object.entries(policy.categoryPoints).length>0&&<ul>{Object.entries(policy.categoryPoints).map(([code,row])=><li key={code}>{code}: {row.small} / {row.medium} / {row.large}</li>)}</ul>}
    {onChangePolicy&&<ScoringChangeForm key={policy.revision} policy={policy} categories={categories} onChangePolicy={onChangePolicy}/>}<h3>Scoring policy history</h3>{policy.history.length===0?<p>No explicit scoring changes recorded.</p>:<ol>{policy.history.map(c=><li key={c.revision}><strong>Revision {c.revision} — {c.mode==="default"?"Default":c.mode==="formula"?"Mathematical expression":"Custom table"}</strong><p>{c.reason} ({c.changedBy}, <time dateTime={c.changedAt}>{c.changedAt}</time>)</p>{c.formula?<><p>Expression: <code>{c.formula.expression}</code></p><p>{c.formula.inputs.map(d=>`${d.name}: ${d.min}–${d.max}`).join(", ")||"No additional inputs"}</p></>:<p>Default: {c.defaultPoints.small} / {c.defaultPoints.medium} / {c.defaultPoints.large}</p>}{Object.entries(c.categoryPoints).map(([code,row])=><p key={code}>{code}: {row.small} / {row.medium} / {row.large}</p>)}</li>)}</ol>}
  </section>;
}

export { DistributionManagement } from "./distribution.js";
