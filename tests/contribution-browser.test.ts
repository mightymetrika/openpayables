import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "esbuild";
import { describe, expect, it } from "vitest";
import { AWARD_POINTS } from "../src/browser/index.js";
import { ContributionSubmissionForm, ContributionReviewQueue, ContributorDashboard, GovernancePanel } from "../src/react/index.js";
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
    const recipient=renderToStaticMarkup(createElement(GovernancePanel,{proposals:[{...p,myWeight:0,canVote:false}],onVote:async()=>{}}));expect(recipient).toContain("not eligible");expect(recipient).not.toContain("Cast vote");
  });
  it("renders accessible form, empty queue and dashboard without host framework",()=>{
    const form=renderToStaticMarkup(createElement(ContributionSubmissionForm,{categories:[{code:"development",description:"Development"}],onSubmit:async()=>{}}));
    expect(form).toContain("Evidence reference");expect(form).toContain("required");expect(form).toContain("<label");
    const queue=renderToStaticMarkup(createElement(ContributionReviewQueue,{submissions:[],onDecision:async()=>{}}));expect(queue).toContain("No pending submissions");
    const dashboard=renderToStaticMarkup(createElement(ContributorDashboard,{data:{displayName:"<Alice>",points:8,recentCredits:[],submissions:[]}}));expect(dashboard).toContain("8 points");expect(dashboard).toContain("&lt;Alice&gt;");expect(dashboard).toContain("not guaranteed payments");
  });
});
