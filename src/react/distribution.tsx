import { useId, useState, type FormEvent, type ReactNode } from "react";
import type { DistributionActions, DistributionPanel, DistributionPolicy, DistributionResult } from "../browser/index.js";

const usd=(n:number)=>(n<0?'-$':'$')+Math.floor(Math.abs(n)/100).toLocaleString('en-US')+'.'+String(Math.abs(n)%100).padStart(2,'0')
const desc=(p:DistributionPolicy)=>p.mode==='lifetime'?'Lifetime credits':p.historicalBps/100+'% historical · '+(10000-p.historicalBps)/100+'% recent · '+p.recentPeriods+' period'+(p.recentPeriods===1?'':'s')
const title=(n:number)=>'Period '+n
const pageSize=10
function Records<T>({summary,rows,searchText,render}:{
 summary:string; rows:readonly T[]; searchText:(item:T)=>string; render:(item:T)=>ReactNode
}){
 const [query,setQuery]=useState(''),[page,setPage]=useState(0),[open,setOpen]=useState(false)
 const filter=query.trim().toLowerCase()
 const matches=!open?[]:filter?rows.filter(row=>searchText(row).toLowerCase().includes(filter)):rows
 const pages=Math.ceil(matches.length/pageSize),index=Math.min(page,Math.max(0,pages-1))
 const start=index*pageSize
 return <details onToggle={e=>{if(e.target===e.currentTarget)setOpen(e.currentTarget.open)}}>
 <summary>{summary}</summary>
 {open&&<>
 {(rows.length>pageSize||query)&&<label>Search<input type="search" value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}}/></label>}
 {(pages>1||query)&&<p role="status">{matches.length? (start+1)+'–'+Math.min(start+pageSize,matches.length)+' of '+matches.length:'No matches'}</p>}
 {pages>1&&<><button type="button" disabled={!index} onClick={()=>setPage(index-1)}>Previous</button>{' '}<button type="button" disabled={index+1>=pages} onClick={()=>setPage(index+1)}>Next</button></>}
 {matches.slice(start,start+pageSize).map(render)}
 </>}</details>
}
function Breakdown({r}:{r:DistributionResult}){
 const split=r.mode==='split'
 return <><p>{usd(r.poolCents)} · {r.totalPoints} eligible points</p>
 {split&&<p>Historical through period {r.historicalThrough||'—'} · {usd(r.historicalCents)}<br/>Recent periods {r.recentFrom}–{r.period} · {usd(r.recentCents)}</p>}
 {split&&r.fallback&&<p>No {r.fallback==='no-history'?'historical':'recent'} points. </p>}
 <Records<DistributionResult["allocations"][number]> summary={r.allocations.length+" contributors"} rows={r.allocations} searchText={a=>a.displayName+" "+a.contributorId+" "+usd(a.amountCents)} render={a=><p key={a.contributorId}>{a.displayName} — <strong>{usd(a.amountCents)}</strong>{'historicalCents' in a?' ('+usd(a.historicalCents)+' historical, '+usd(a.recentCents)+' recent)':' ('+a.points+' points)'}</p>}/></>
}
function HistoryEntry({entry,actions}:{entry:DistributionPanel["history"][number] & {number:number}; actions:DistributionActions}) {
 const [result,setResult]=useState<DistributionResult>(),[error,setError]=useState(""),[busy,setBusy]=useState(false)
 return <details onToggle={async e=>{
   if(e.target!==e.currentTarget||!e.currentTarget.open||busy||result)return
   setBusy(true);setError("")
   try{setResult(await actions.history(entry.id))}catch{setError("Could not load this distribution. Reopen to retry.")}
   finally{setBusy(false)}
 }}>
 <summary>#{entry.number} · {entry.label} · {usd(entry.poolCents)} · {entry.status}</summary>
 {error&&<p role="alert">{error}</p>}
 {busy&&<p role="status">Loading…</p>}
 {result&&<><p>{result.policyRevision!==null && "Revision "+result.policyRevision+" — "}{desc(result)}</p>
 <Breakdown r={result}/></>}
 </details>
}

/** Only mount in a host-authorized lead and TEST operator context. */
export function DistributionManagement({data,actions}:{data:DistributionPanel;actions:DistributionActions}){
 const {current:active,nextPeriod:n,availableCents:funds,periods:closed,policies}=data
 const p=active.policy, id=useId()
 const records=data.history.map((item,index)=>({...item,number:data.history.length-index}))
 const [mode,setMode]=useState(p.mode),[pct,setPct]=useState(p.mode==="split"?String(p.historicalBps/100):"40")
 const [count,setCount]=useState(p.mode==="split"?String(p.recentPeriods):"4"),[why,setWhy]=useState("")
 const [status,setStatus]=useState("revenue"),[label,setLabel]=useState(title(n))
 const [target,setTarget]=useState(p.mode==="lifetime"?"current":""),[amount,setAmount]=useState("")
 const [draft,setDraft]=useState<Awaited<ReturnType<DistributionActions["review"]>>>()
 const [feedback,setFeedback]=useState<{policy?:string;close?:string;review?:string}>({})
 const [busy,setBusy]=useState(false),[failure,setFailure]=useState({step:"",text:""})
 const [confirmation,setConfirmation]=useState("")
 // A host refresh can bring in a close or policy change from another lead.
 const [seen,setSeen]=useState({period:n,revision:active.revision})
 if(seen.period!==n||seen.revision!==active.revision){
   setSeen({period:n,revision:active.revision})
   setConfirmation("");setDraft(undefined)
   if(seen.period!==n && label===title(seen.period))setLabel(title(n))
   if(seen.revision!==active.revision){
     setMode(p.mode);setWhy("")
     if(p.mode==="split"){
       setPct(String(p.historicalBps/100));setCount(String(p.recentPeriods))
       if(target==="current")setTarget("")
     }
   }
 }
 const stamp=[n,data.pendingEvents,active.revision,label,status].join("/")
 const confirmed=confirmation===stamp
 const split=mode==="split",bps=Math.round(Number(pct)*100),k=Number(count)
 const proposed:DistributionPolicy=split?{mode:"split",historicalBps:bps,recentPeriods:k}:{mode:"lifetime"}
 const valid=!split||(/^\d{1,3}(\.\d{1,2})?$/.test(pct)&&bps<=10000&&/^[1-9]\d*$/.test(count)&&k<=2147483647)
 const dirty=!valid||desc(proposed)!==desc(p)
 const chosen=closed.find(x=>String(x.period)===target&&x.revenueStatus==="revenue")
 const chosenPolicy=policies.find(x=>x.revision===chosen?.policyRevision)?.policy
 const current=target==="current"&&p.mode==="lifetime"
 const cents=/^\d{1,7}(\.\d{1,2})?$/.test(amount)?Math.round(Number(amount)*100):0
 const message=(step:keyof typeof feedback)=>failure.step===step?<p role="alert">{failure.text}</p>:
   feedback[step]?<p role="status">{feedback[step]}</p>:null
 async function run(step:string,task:()=>Promise<void>){
   if(busy)return
   setBusy(true);setFailure({step:"",text:""});setFeedback({})
   try{await task()}catch(err){setFailure({step,text:err instanceof Error?err.message:"Refresh and check the result."})}
   finally{setBusy(false)}
 }
 function invalidate(){
   setDraft(undefined);setFailure({step:"",text:""});setFeedback(draft?{review:"Inputs changed. Review again."}:{})
 }
 function save(e:FormEvent){
   e.preventDefault();if(!dirty||!valid||!why.trim())return
   void run("policy",async()=>{
     await actions.change({expectedRevision:active.revision,policy:proposed,reason:why.trim()})
     setWhy("");setConfirmation("");setDraft(undefined)
     if(target==="current"&&split)setTarget("")
     setFeedback({policy:"Policy saved for period "+n+"."})
   })
 }
 function close(e:FormEvent){
   e.preventDefault();if(!confirmed||!label.trim())return
   void run("close",async()=>{
     setConfirmation("")
     const revenue=status==="revenue"
     await actions.close({expectedRevision:active.revision,expectedPeriod:n,expectedEvents:data.pendingEvents,
       label:label.trim(),revenueStatus:revenue?"revenue":"no_revenue"})
     setDraft(undefined);setLabel(title(n+1));setTarget(revenue?String(n):"")
     setFeedback({close:title(n)+(revenue?" closed.":" closed without revenue.")})
   })
 }
 function review(e:FormEvent){
   e.preventDefault();if(draft||!cents||cents>funds||(!chosen&&!current))return
   void run("review",async()=>setDraft(await actions.review({poolCents:cents,period:chosen?.period})))
 }
 function approve(){
   if(!draft||draft.ticket.poolCents!==cents||cents>funds||draft.ticket.period!==chosen?.period||(!chosen&&!current))return
   void run("review",async()=>{
     setDraft(undefined)
     await actions.approve(draft.ticket)
     setAmount("");setFeedback({review:"Approved · Held"})
   })
 }
 return <><section id={id}><details><summary><strong>Project distribution settings</strong></summary>
 {dirty&&<p>Active: {desc(p)}</p>}
 <form onSubmit={save}><fieldset disabled={busy} aria-label="Change distribution policy">
 <label htmlFor={id+"-mode"}>Distribution policy</label><select id={id+"-mode"} value={mode} onChange={e=>{setMode(e.target.value==="split"?"split":"lifetime");setFeedback({})}}><option value="lifetime">Lifetime credits</option><option value="split">Historical and recent</option></select>
 {split&&<><label htmlFor={id+"-pct"}>Historical share (%)</label><input id={id+"-pct"} type="number" min="0" max="100" step=".01" value={pct} required onChange={e=>setPct(e.target.value)}/>
 <label htmlFor={id+"-look"}>Recent periods</label><input id={id+"-look"} type="number" min="1" max="2147483647" required value={count} onChange={e=>setCount(e.target.value)}/>{valid&&<p>Recent share: {(10000-bps)/100}%</p>}</>}
 {!valid&&<p role="alert">{!/^\d{1,3}(\.\d{1,2})?$/.test(pct)||bps>10000?'Enter 0–100% with up to two decimals.':'Enter a positive whole period count.'}</p>}
 <label htmlFor={id+"-why"}>Reason for change</label><textarea id={id+"-why"} maxLength={4000} required value={why} onChange={e=>setWhy(e.target.value)}/>
 <button type="submit" disabled={!dirty||!valid||!why.trim()}>Save distribution policy</button></fieldset></form>
 {message("policy")}
 {policies.length>1&&<Records rows={policies.slice(0,-1)} summary="Policy history" searchText={x=>'revision '+x.revision+' '+desc(x.policy)+' '+x.reason} render={x=><p key={x.revision}>Revision {x.revision} — {desc(x.policy)}<br/>{x.reason}</p>}/>}</details>
 <details><summary><strong>Contribution periods</strong></summary><p>Current period: {n}<br/>Approved contributions: {data.approvedCount.toLocaleString('en-US')}<br/>Total points: {data.pendingPoints.toLocaleString('en-US')}</p>
 {dirty&&<p role="status">Unsaved policy changes are excluded.</p>}
 <form onSubmit={close}><fieldset disabled={busy} aria-label="Close contribution period">
 <label htmlFor={id+"-label"}>Period label</label><input id={id+"-label"} required maxLength={200} value={label} onChange={e=>{setLabel(e.target.value);setConfirmation("");setFeedback({})}}/>
 <label htmlFor={id+"-revenue"}>Revenue status</label><select id={id+"-revenue"} value={status} onChange={e=>{setStatus(e.target.value);setConfirmation("")}}><option value="revenue">With revenue</option><option value="no">No revenue</option></select>

 {confirmed?<><p>Close {label} {status==='no'?'without':'with'} revenue under revision {active.revision}?</p><button type="submit">Confirm close</button>{' '}<button type="button" onClick={()=>setConfirmation("")}>Cancel</button></>:<button type="button" disabled={!label.trim()} onClick={()=>setConfirmation(stamp)}>Close period</button>}</fieldset></form>
 {message("close")}
 <Records rows={closed} summary={'Closed periods ('+closed.length+')'} searchText={x=>x.period+' '+x.label+' '+(x.revenueStatus==="revenue"?'with revenue':'no revenue')+' revision '+x.policyRevision} render={x=><p key={x.period}>{x.period}. {x.label} — {x.revenueStatus==="revenue"?'with revenue':'no revenue'} · Revision {x.policyRevision} · {x.points} points</p>}/></details>
 <details><summary><strong>Distribution review</strong></summary><p>Available balance<br/><strong>{usd(funds)}</strong></p>
 <form onSubmit={review}><fieldset disabled={busy} aria-label="Review a distribution">
 <label htmlFor={id+"-cut"}>Credit cutoff</label><select id={id+"-cut"} value={target} onChange={e=>{invalidate();setTarget(e.target.value)}}><option disabled value="">Select a cutoff</option>{p.mode==='lifetime'&&<option value="current">Current lifetime balances</option>}{closed.filter(x=>x.revenueStatus==="revenue").map(x=><option key={x.period} value={x.period}>{title(x.period)} · Revision {x.policyRevision}</option>)}</select>
 {chosenPolicy&&<p>{desc(chosenPolicy)}</p>}
 <label htmlFor={id+"-pool"}>Contributor pool (USD)</label><input id={id+"-pool"} required inputMode="decimal" value={amount} onChange={e=>{invalidate();setAmount(e.target.value)}}/>
 {amount&&(!cents||cents>funds)&&<p role="alert">{cents>funds?'Insufficient funds.':'Enter a positive amount in dollars and cents.'}</p>}
 <button type="submit" disabled={(!current&&!chosen)||!cents||cents>funds||!!draft}>Review allocation</button></fieldset></form>
 {message("review")}
 {draft&&<article><h3>{chosen?.label??"Current lifetime"} — revision {draft.result.policyRevision}</h3><Breakdown r={draft.result}/><button disabled={busy||cents>funds} onClick={approve}>Approve {usd(cents)}</button></article>}
 <Records key={records.length} rows={records} summary={'Distribution history ('+records.length+')'}
   searchText={x=>'#'+x.number+' '+x.label+' '+usd(x.poolCents)+' revision '+x.revision}
   render={x=><HistoryEntry key={x.id} entry={x} actions={actions}/>}/>
 </details></section></>
}
