import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "esbuild";
import { describe, expect, it } from "vitest";
import { AWARD_POINTS } from "../src/browser/index.js";
import { ContributionSubmissionForm, ContributionReviewQueue, ContributorDashboard } from "../src/react/index.js";
describe("browser-only contribution toolkit",()=>{
  it("exports the original rubric and browser-only bundles",async()=>{
    expect(AWARD_POINTS).toEqual({small:1,medium:3,large:8});
    const result=await build({entryPoints:["src/browser/index.ts","src/react/index.tsx"],outdir:"unused",bundle:true,write:false,platform:"browser",format:"esm",metafile:true,external:["react","react/jsx-runtime"]});
    expect(Object.keys(result.metafile!.inputs).some(p=>/storage|integration|server|payments|node_modules\/pg/.test(p))).toBe(false);
  });
  it("renders accessible form, empty queue and dashboard without host framework",()=>{
    const form=renderToStaticMarkup(createElement(ContributionSubmissionForm,{categories:[{code:"development",description:"Development"}],onSubmit:async()=>{}}));
    expect(form).toContain("Evidence reference");expect(form).toContain("required");expect(form).toContain("<label");
    const queue=renderToStaticMarkup(createElement(ContributionReviewQueue,{submissions:[],onDecision:async()=>{}}));expect(queue).toContain("No pending submissions");
    const dashboard=renderToStaticMarkup(createElement(ContributorDashboard,{data:{displayName:"<Alice>",points:8,recentCredits:[],submissions:[]}}));expect(dashboard).toContain("8 points");expect(dashboard).toContain("&lt;Alice&gt;");expect(dashboard).toContain("not guaranteed payments");
  });
});
