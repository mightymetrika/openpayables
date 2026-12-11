import { Environment, type ASTNode, type ParseResult } from "@marcbachmann/cel-js";
import { AWARD_POINTS, type AwardSize } from "./credits.js";

export const FORMULA_ENGINE = "cel-js@8.0.0";
export const MAX_FORMULA_COMBINATIONS = 4096;
export interface FormulaInputDefinition { name: string; min: number; max: number }
export interface ScoringFormula { expression: string; inputs: FormulaInputDefinition[]; engine: typeof FORMULA_ENGINE }
export type ScoringInputs = Record<string, number>;
export type FormulaLookup = Record<string, number>;
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value) || ![Object.prototype,null].includes(Object.getPrototypeOf(value))) throw new Error("Expected a formula input object");
  return value as Record<string, unknown>;
}
const reserved = new Set(["size_points","double","true","false","null","int","uint","string","bool","bytes","list","map","dyn","in","as","break","const","continue","else","for","function","if","import","let","loop","package","namespace","return","var","void","while","constructor","prototype","__proto__"]);
export function validateFormula(value: unknown): ScoringFormula {
  const f=record(value);
  if(f.engine!==FORMULA_ENGINE || typeof f.expression!=="string" || !f.expression.trim() || f.expression.length>512 || !/^[a-zA-Z0-9_+*/%().<>=!&|?: \t\r\n-]+$/.test(f.expression) || /\/\/|\/\*/.test(f.expression)) throw new Error("Invalid formula expression or evaluator version");
  if(!Array.isArray(f.inputs)||f.inputs.length>4)throw new Error("Formula supports up to four named integer inputs");
  const names=new Set<string>();let count=3;
  const inputs=f.inputs.map((raw:unknown)=>{const d=record(raw);if(typeof d.name!=="string"||!/^[a-z][a-z0-9_]{0,31}$/.test(d.name)||reserved.has(d.name)||names.has(d.name)||typeof d.min!=="number"||typeof d.max!=="number"||!Number.isInteger(d.min)||!Number.isInteger(d.max)||d.min < -1000000||d.max > 1000000||d.min>d.max)throw new Error("Invalid formula input name or integer range");names.add(d.name);count*=d.max-d.min+1;return {name:d.name,min:d.min,max:d.max};});
  if(count>MAX_FORMULA_COMBINATIONS)throw new Error("Formula exceeds 4096 input/size combinations; narrow the permitted ranges");
  const result={expression:f.expression.trim(),inputs,engine:FORMULA_ENGINE} as const;
  compile(result); // Check actual CEL AST, not only the character whitelist.
  return result;
}
function compile(f: ScoringFormula){
  const names=new Set(["size_points",...f.inputs.map(d=>d.name)]);
  const env=new Environment({limits:{maxAstNodes:96,maxDepth:32,maxCallArguments:1,maxListElements:1,maxMapEntries:1}});
  for(const name of names)env.registerVariable(name,"int");
  const fn=env.parse(f.expression);let count=0;
  const checkedNodes: ASTNode[]=[];
  function visit(n:ASTNode,depth:number){
    if(++count>96||depth>16)throw new Error("Formula is too complex");
    switch(n.op){
      case "id":if(!names.has(n.args))throw new Error(`Unknown formula input: ${n.args}`);return;
      case "value":if(typeof n.args!=="number"&&typeof n.args!=="bigint"&&typeof n.args!=="boolean")throw new Error("Only numeric and boolean literals are permitted");if(typeof n.args==="number"&&!Number.isFinite(n.args))throw new Error("Non-finite literal");return;
      case "call":if(n.args[0]!=="double"||n.args[1].length!==1)throw new Error("Only double() conversion is permitted");visit(n.args[1][0]!,depth+1);checkedNodes.push(n);return;
      case "-_":visit(n.args,depth+1);checkedNodes.push(n);return;
      case "!_":visit(n.args,depth+1);return;
      case "+":case "-":case "*":case "/":case "%":
        // Independently check arithmetic subexpressions, even in unused branches.
        // Prevent a non-finite intermediate from being hidden by comparisons/conditionals.
        checkedNodes.push(n);
        for(const child of n.args)visit(child,depth+1);return;
      case "==":case "!=":case "<":case "<=":case ">":case ">=":case "&&":case "||":case "?:":for(const child of n.args)visit(child,depth+1);return;
      default:throw new Error(`Formula operation not permitted: ${n.op}`);
    }
  }
  visit(fn.ast,0);
  const check=fn.check();if(!check.valid)throw new Error(check.error?.message??"Invalid formula types");
  if(check.type!=="int"&&check.type!=="double")throw new Error("Formula must return a number");
  // CEL source ranges omit outer parentheses. Render only the already allow-listed AST,
  // fully parenthesized, preserving floating-point literals exactly. CEL evaluates every node.
  function render(n:ASTNode):string {
    switch(n.op){
      case "id":return n.args;
      case "value": {const v=n.args;if(typeof v==="number"){const text=String(v);return /[.eE]/.test(text)?text:`${text}.0`;}return String(v);}
      case "call":return `double(${render(n.args[1][0]!)})`;
      case "-_":return `(-${render(n.args)})`;
      case "!_":return `(!${render(n.args)})`;
      case "?:":return `(${render(n.args[0])} ? ${render(n.args[1])} : ${render(n.args[2])})`;
      case "+":case "-":case "*":case "/":case "%":case "==":case "!=":case "<":case "<=":case ">":case ">=":case "&&":case "||":return `(${render(n.args[0])} ${n.op} ${render(n.args[1])})`;
      default:throw new Error("Formula operation not permitted");
    }
  }
  const numericalChecks:ParseResult[]=checkedNodes.map(n=>env.parse(render(n)));
  return (context:Record<string,bigint>)=>{
    for(const check of numericalChecks){const x:unknown=check(context);if(typeof x!=="bigint"&&(typeof x!=="number"||!Number.isFinite(x)))throw new Error("Invalid or non-finite arithmetic result");}
    const value:unknown=fn(context);if(typeof value!=="number"&&typeof value!=="bigint")throw new Error("Formula must return a number");
    const raw=Number(value);const points=Math.round(raw);
    if(!Number.isFinite(raw)||raw<=0||raw>100000||points<1||points>100000)throw new Error("Formula must produce positive points within 1–100000 after rounding (raw result cannot exceed 100000)");
    return points;
  };
}
export function validateFormulaInputs(formula:ScoringFormula,values:unknown):ScoringInputs{
  const data=record(values);if(Object.keys(data).length!==formula.inputs.length)throw new Error("Supply exactly the defined formula inputs");
  return Object.fromEntries(formula.inputs.map(d=>{const v=data[d.name];if(!Object.hasOwn(data,d.name)||typeof v!=="number"||!Number.isInteger(v)||v<d.min||v>d.max)throw new Error(`Invalid formula input ${d.name}: expected integer ${d.min}–${d.max}`);return [d.name,v];}));
}
export function previewFormula(formula:ScoringFormula,size:AwardSize,values:unknown):number{
  const f=validateFormula(formula),inputs=validateFormulaInputs(f,values);
  if(!Object.hasOwn(AWARD_POINTS,size))throw new Error("Invalid award size");
  return compile(f)(Object.fromEntries([["size_points",BigInt(AWARD_POINTS[size])],...f.inputs.map(d=>[d.name,BigInt(inputs[d.name]!)])]));
}
/** All permitted combinations are evaluated by the trusted host at activation; SQL resolves them exactly. */
export function compileFormulaLookup(formula:ScoringFormula):FormulaLookup{
  const f=validateFormula(formula),evaluate=compile(f),lookup:FormulaLookup={};
  function recurse(size:AwardSize,values:number[],context:Record<string,bigint>){
    const d=f.inputs[values.length];
    if(!d){lookup[`${size}:${values.join(",")}`]=evaluate(context);return;}
    for(let v=d.min;v<=d.max;v++)recurse(size,[...values,v],{...context,[d.name]:BigInt(v)});
  }
  for(const size of Object.keys(AWARD_POINTS) as AwardSize[])recurse(size,[],{size_points:BigInt(AWARD_POINTS[size])});
  return lookup;
}
export function sameScoringInputs(a:unknown,b:unknown):boolean {
  if(a==null||b==null)return a==null&&b==null;
  const left=record(a),right=record(b);return Object.keys(left).length===Object.keys(right).length&&Object.keys(left).every(k=>Object.hasOwn(right,k)&&left[k]===right[k]);
}
