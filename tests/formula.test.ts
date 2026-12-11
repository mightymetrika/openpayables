import { describe, expect, it } from "vitest";
import { compileFormulaLookup, previewFormula, validateFormula, FORMULA_ENGINE, type ScoringFormula } from "../src/core/formula.js";
import { defaultScoringConfig, previewScoringPoints } from "../src/core/scoring.js";
const formula:ScoringFormula={engine:FORMULA_ENGINE,expression:"size_points * effort",inputs:[{name:"effort",min:1,max:10}]};
describe("bounded CEL scoring",()=>{
  it("evaluates and enumerates the entire finite domain",()=>{
    const lookup=compileFormulaLookup(formula);expect(Object.keys(lookup)).toHaveLength(30);expect(lookup["medium:8"]).toBe(24);expect(lookup["large:10"]).toBe(80);
    expect(previewScoringPoints({...defaultScoringConfig(),mode:"formula",formula},"development","medium",{effort:8})).toBe(24);
    expect(compileFormulaLookup({...formula,inputs:[{name:"effort",min:1,max:1365}]})).toHaveProperty("large:1365",10920);
  });
  it("supports multiple input dimensions, parentheses, conditionals and fractional output",()=>{
    const f:ScoringFormula={...formula,expression:"effort > 2 ? double((size_points+1)*effort) * 1.5 + double(quality) : 1.0",inputs:[{name:"effort",min:1,max:4},{name:"quality",min:0,max:3}]};
    expect(compileFormulaLookup(f)["medium:3,2"]).toBe(20);
    expect(previewFormula({...formula,expression:"double(size_points)*1.5"},"medium",{effort:1})).toBe(5);
    expect(compileFormulaLookup({...formula,expression:"size_points",inputs:[]})["medium:"]).toBe(3);
  });
  it.each(["size_points + undeclared","1/0","1.0/(1.0/0.0)+1.0","size_points > 0 ? 1 : 1/0","0","-1","100001","0.1","true","timestamp(1)","size_points.foo","size_points == 1 ? 1 : 0","[1].size()","size_points // comment"])("rejects invalid or unsafe formula %s",expression=>{
    expect(()=>compileFormulaLookup({...formula,expression})).toThrow();
  });
  it.each([{}, {effort:0},{effort:11},{effort:1.5},{effort:"8"},{effort:NaN},{effort:8,extra:1},null])("rejects invalid input %j",inputs=>{
    expect(()=>previewFormula(formula,"medium",inputs)).toThrow();
  });
  it("bounds range, name, count, complexity, and engine version",()=>{
    expect(()=>validateFormula({...formula,inputs:[{name:"effort",min:1,max:1366}]})).toThrow(/4096/);
    expect(()=>validateFormula({...formula,inputs:[{name:"constructor",min:1,max:2}]})).toThrow();
    expect(()=>validateFormula({...formula,inputs:[...formula.inputs,...formula.inputs]})).toThrow();
    expect(()=>validateFormula({...formula,expression:"1+".repeat(100)+"1"})).toThrow();
    expect(()=>validateFormula({...formula,engine:"unknown"})).toThrow();
  });
});
