import { describe, expect, it } from "vitest";
import { defaultScoringConfig, previewScoringPoints, validateScoringConfig, validateScoringRevision } from "../src/core/scoring.js";

describe("scoring configuration",()=>{
  it("preserves default 1/3/8",()=>{
    const cfg=defaultScoringConfig();
    expect(["small","medium","large"].map(s=>previewScoringPoints(cfg,"development",s as "small"|"medium"|"large"))).toEqual([1,3,8]);
  });
  it("uses exact category overrides and fallback for new categories",()=>{
    const cfg=validateScoringConfig({mode:"table",defaultPoints:{small:2,medium:5,large:10},categoryPoints:{development:{small:3,medium:24,large:30}}});
    expect(previewScoringPoints(cfg,"development","medium")).toBe(24);
    expect(previewScoringPoints(cfg,"testing","medium")).toBe(5);
    expect(previewScoringPoints(cfg,"constructor","medium")).toBe(5);
  });
  it.each([0,-1,1.5,100001,NaN,Infinity,"3",null])("rejects invalid points %s",v=>{
    expect(()=>validateScoringConfig({mode:"table",defaultPoints:{small:1,medium:v,large:8},categoryPoints:{}})).toThrow(/Invalid scoring/);
  });
  it("rejects extra or missing sizes, unknown modes and modified defaults",()=>{
    const cfg=defaultScoringConfig();
    expect(()=>validateScoringConfig({...cfg,mode:"formula"})).toThrow();
    expect(()=>validateScoringConfig({...cfg,defaultPoints:{small:1,medium:3,large:8,extra:2}})).toThrow();
    expect(()=>validateScoringConfig({...cfg,defaultPoints:{small:1,large:8}})).toThrow();
    expect(()=>validateScoringConfig({...cfg,defaultPoints:{small:2,medium:3,large:8}})).toThrow();
    expect(()=>validateScoringRevision(-1)).toThrow();
    expect(()=>validateScoringRevision("1")).toThrow();
  });
});
