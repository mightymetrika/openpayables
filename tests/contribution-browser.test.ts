import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "esbuild";
import { describe, expect, it } from "vitest";
import { AWARD_POINTS, FORMULA_ENGINE, defaultScoringConfig } from "../src/browser/index.js";
import { DistributionManagement, ContributionSubmissionForm, ContributionReviewQueue, ContributorDashboard, GovernancePanel, ProjectGovernanceSettings, ProjectScoringSettings } from "../src/react/index.js";
describe("browser-only contribution toolkit",()=>{
  it("exports the original rubric and browser-only bundles",async()=>{
    expect(AWARD_POINTS).toEqual({small:1,medium:3,large:8});
    const result=await build({entryPoints:["src/browser/index.ts","src/react/index.tsx"],outdir:"unused",bundle:true,write:false,platform:"browser",format:"esm",metafile:true,external:["react","react/jsx-runtime"]});
    expect(Object.keys(result.metafile!.inputs).some(p=>/storage|integration|server|payments|node_modules\/pg/.test(p))).toBe(false);
  });
  it("renders scoped governance controls and frozen weights",()=>{
    const p={id:"p",title:"Award",description:"Evidence",status:"open" as const,openedAt:"2026-12-08T00:00:00Z",closedAt:null,tally:{yes:0,no:0,abstain:0,uncast:3,eligibleWeight:3,castWeight:0,voterCount:0},myWeight:3,myVote:null,collective:{submissionId:"s",recipientName:"Alice",evidenceRef:"demo",awardSize:"medium" as const,reason:"Terms",deadline:"2026-12-15T00:00:00Z",outcome:null,creditEventId:null},canVote:true,canFinalize:false};
    const voting=renderToStaticMarkup(createElement(GovernancePanel,{proposals:[p],onVote:async()=>{}}));expect(voting).toContain("Cast vote");expect(voting).toContain("recipient cannot vote");expect(voting).not.toContain("Finalize award vote");
    expect(voting).toContain("display:grid;grid-template-columns:minmax(0, 1fr) max-content");
    expect(voting).toContain("margin:0;text-align:right;font-variant-numeric:tabular-nums");
    expect(voting).toMatch(/<dt>Uncast<\/dt><dd[^>]*>3<\/dd>/);
    expect(voting).toMatch(/<dt[^>]*>Eligible weight<\/dt><dd[^>]*>3<\/dd>/);
    const manager=renderToStaticMarkup(createElement(GovernancePanel,{proposals:[{...p,canVote:false}],onFinalize:async()=>{}}));expect(manager).toContain("Finalize award vote");expect(manager).toContain("disabled");expect(manager).not.toContain("Cast vote");
    const lead=renderToStaticMarkup(createElement(GovernancePanel,{proposals:[p],onCancelAward:async()=>{}}));expect(lead).toContain("Cancel award vote");expect(manager).not.toContain("Cancel award vote");
    const cancelled=renderToStaticMarkup(createElement(GovernancePanel,{proposals:[{...p,status:"closed",canVote:false,cancellation:{cancelledBy:"Lead",reason:"Technical recovery",cancelledAt:"2026-12-09T00:00:00Z"}}],onCancelAward:async()=>{},onFinalize:async()=>{}}));expect(cancelled).toContain("Technical recovery");expect(cancelled).not.toContain("Cancel award vote");expect(cancelled).not.toContain("Finalize award vote");
    const recipient=renderToStaticMarkup(createElement(GovernancePanel,{proposals:[{...p,myWeight:0,canVote:false}],onVote:async()=>{}}));expect(recipient).toContain("not eligible");expect(recipient).not.toContain("Cast vote");
  });
  it("renders accessible form, empty queue and dashboard without host framework",()=>{
    const form=renderToStaticMarkup(createElement(ContributionSubmissionForm,{categories:[{code:"development",description:"Development"}],onSubmit:async()=>{}}));
    expect(form).toContain("Evidence reference");expect(form).toContain("required");expect(form).toContain("<label");
    const queue=renderToStaticMarkup(createElement(ContributionReviewQueue,{submissions:[],onDecision:async()=>{}}));expect(queue).toContain("No pending submissions");
    const dashboard=renderToStaticMarkup(createElement(ContributorDashboard,{data:{displayName:"<Alice>",points:8,recentCredits:[],submissions:[]}}));expect(dashboard).toContain("8 points");expect(dashboard).toContain("&lt;Alice&gt;");expect(dashboard).toContain("not guaranteed payments");
  });
  it("renders policy-specific review controls and project-lead-only settings",()=>{
    const submission={id:"s",projectId:"p",contributorId:"c",displayName:"Alice",category:"development",description:"Work",evidenceRef:"demo",submittedAt:"2026-12-09T00:00:00Z",decision:null};
    const props={submissions:[submission],onDecision:async()=>{},onProposeAward:async()=>{}};
    const operator=renderToStaticMarkup(createElement(ContributionReviewQueue,{...props,approvalMode:"operator_only"}));expect(operator).toContain("Approve award");expect(operator).not.toContain("Open award vote");
    const flexible=renderToStaticMarkup(createElement(ContributionReviewQueue,{...props,approvalMode:"flexible"}));expect(flexible).toContain("Approve award");expect(flexible).toContain("Open award vote");
    const collective=renderToStaticMarkup(createElement(ContributionReviewQueue,{...props,approvalMode:"collective_required"}));expect(collective).not.toContain("Approve award");expect(collective).toContain("Open award vote");expect(collective).toContain("Decline");
    const policy={mode:"operator_only" as const,revision:1,history:[{revision:1,previousMode:"flexible" as const,mode:"operator_only" as const,changedBy:"Lead",reason:"Fallback",changedAt:"2026-12-09T00:00:00Z"}]};
    const reader=renderToStaticMarkup(createElement(ProjectGovernanceSettings,{policy}));expect(reader).toContain("Fallback");expect(reader).not.toContain("Save approval policy");
    const lead=renderToStaticMarkup(createElement(ProjectGovernanceSettings,{policy,onChangePolicy:async()=>{}}));expect(lead).toContain("Save approval policy");expect(lead).toContain("Reason for change");
  });
  it("shows table preview, actual award points, and lead-only activation",()=>{
    const policy={mode:"table" as const,revision:1,defaultPoints:{small:2,medium:5,large:10},categoryPoints:{development:{small:4,medium:24,large:32}},history:[]};
    const categories=[{code:"development",description:"Development"}];
    const lead=renderToStaticMarkup(createElement(ProjectScoringSettings,{policy,categories,onChangePolicy:async()=>{}}));
    expect(lead).toContain("Activate scoring policy");expect(lead).toContain("Preview");
    const reader=renderToStaticMarkup(createElement(ProjectScoringSettings,{policy,categories}));expect(reader).not.toContain("Activate scoring policy");
    const s={id:"s",projectId:"p",contributorId:"c",displayName:"Alice",category:"development",description:"Work",evidenceRef:"demo",submittedAt:"2026-12-09T00:00:00Z",decision:null};
    const queue=renderToStaticMarkup(createElement(ContributionReviewQueue,{submissions:[s],scoringPolicy:policy,onDecision:async()=>{}}));expect(queue).toContain("medium — 24 points");
    const approved={...s,decision:{outcome:"approved" as const,awardSize:"medium" as const,awardedPoints:24,reason:"Accepted",decidedBy:"operator",creditEventId:"e",decidedAt:s.submittedAt}};
    const dashboard=renderToStaticMarkup(createElement(ContributorDashboard,{data:{displayName:"Alice",points:24,recentCredits:[],submissions:[approved]}}));expect(dashboard).toContain("24 points awarded");
  });
  it("renders formula settings and operator inputs without trusting a browser score",()=>{
    const policy={...defaultScoringConfig(),mode:"formula" as const,revision:1,history:[],formula:{engine:FORMULA_ENGINE,expression:"size_points * effort",inputs:[{name:"effort",min:1,max:10}]}};
    const categories=[{code:"development",description:"Development"}];
    const lead=renderToStaticMarkup(createElement(ProjectScoringSettings,{policy,categories,onChangePolicy:async()=>{}}));expect(lead).toContain("CEL expression");expect(lead).toContain("Input definitions");
    const reader=renderToStaticMarkup(createElement(ProjectScoringSettings,{policy,categories}));expect(reader).toContain("size_points * effort");expect(reader).not.toContain("Activate scoring policy");
    const s={id:"s",projectId:"p",contributorId:"c",displayName:"Alice",category:"development",description:"Work",evidenceRef:"demo",submittedAt:"2026-12-09T00:00:00Z",decision:null};
    const queue=renderToStaticMarkup(createElement(ContributionReviewQueue,{submissions:[s],scoringPolicy:policy,onDecision:async()=>{}}));expect(queue).toContain("Formula inputs");expect(queue).toContain("effort (1 to 10)");expect(queue).not.toContain("medium — 3 points");
  });

  it("keeps closure aggregate-only at scale and starts with management sections collapsed",()=>{
    const current={policy:{mode:"lifetime" as const},revision:0,reason:"Default"};
    const unused=async()=>{throw new Error("Unexpected action")};
    const html=renderToStaticMarkup(createElement(DistributionManagement,{
      data:{current,policies:[current],nextPeriod:10,pendingEvents:500,approvedCount:500,
        pendingPoints:1250,periods:[],availableCents:250000,history:[]},
      actions:{change:unused,close:unused,review:unused,approve:unused,history:unused}
    }));
    expect(html.match(/<details>/g)).toHaveLength(5);
    expect(html).toContain("Approved contributions: 500");
    expect(html).toContain("Total points: 1,250");
    expect(html).not.toMatch(/<details open|type="search"|Previous|Next|Blair|Casey|Demo/);
  });
});
