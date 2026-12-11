import { AWARD_POINTS, type AwardSize } from "./credits.js";

import { validateFormula, previewFormula, type ScoringFormula, type ScoringInputs } from "./formula.js";

export const MAX_AWARD_POINTS = 100_000;
export type ScoringRow = Record<AwardSize, number>;
export type ScoringPolicyConfig = {
  mode: "default" | "table" | "formula";
  formula?: ScoringFormula;
  defaultPoints: ScoringRow;
  categoryPoints: Record<string, ScoringRow>;
};
export interface ScoringPolicyChange extends ScoringPolicyConfig {
  revision: number;
  changedBy: string;
  reason: string;
  changedAt: string;
}
export interface ProjectScoringPolicy extends ScoringPolicyConfig {
  revision: number;
  history: ScoringPolicyChange[];
}
export interface ScoringPolicyInput extends ScoringPolicyConfig {
  expectedRevision: number;
  reason: string;
}
export function defaultScoringConfig(): ScoringPolicyConfig {
  return { mode: "default", defaultPoints: {...AWARD_POINTS}, categoryPoints: {} };
}
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) throw new Error("Invalid scoring table");
  return value as Record<string, unknown>;
}
function scoringRow(value: unknown): ScoringRow {
  const row=object(value);
  if (Object.keys(row).length!==3 || !["small","medium","large"].every(k=>Object.hasOwn(row,k) && typeof row[k]==="number" && Number.isSafeInteger(row[k]) && (row[k] as number)>=1 && (row[k] as number)<=MAX_AWARD_POINTS)) throw new Error("Invalid scoring points: use whole numbers from 1 to 100000");
  return {small:row.small as number,medium:row.medium as number,large:row.large as number};
}
/** Validate and copy untrusted JSON. The database repeats these checks before activation. */
export function validateScoringConfig(value: unknown): ScoringPolicyConfig {
  const cfg=object(value);
  if (cfg.mode!=="default" && cfg.mode!=="table" && cfg.mode!=="formula") throw new Error("Invalid scoring policy mode");
  const defaultPoints=scoringRow(cfg.defaultPoints);
  const entries=Object.entries(object(cfg.categoryPoints));
  if (entries.length>100 || entries.some(([k])=>!k.trim() || k.includes("\0"))) throw new Error("Invalid scoring category overrides");
  const categoryPoints=Object.fromEntries(entries.map(([k,v])=>[k,scoringRow(v)]));
  if ((cfg.mode==="default"||cfg.mode==="formula") && (entries.length || defaultPoints.small!==1 || defaultPoints.medium!==3 || defaultPoints.large!==8)) throw new Error("Invalid default scoring policy");
  if(cfg.mode!=="formula"&&cfg.formula!=null)throw new Error("Formula is only allowed in formula mode");
  return {mode:cfg.mode,defaultPoints,categoryPoints,...(cfg.mode==="formula"?{formula:validateFormula(cfg.formula)}:{})};
}
/** Browser preview only; the database resolves and freezes actual award points. */
export function previewScoringPoints(config: ScoringPolicyConfig, category: string, size: AwardSize, inputs?: ScoringInputs): number {
  if (!Object.hasOwn(AWARD_POINTS,size)) throw new Error("Invalid award size");
  const policy=validateScoringConfig(config);
  if(policy.mode==="formula")return previewFormula(policy.formula!,size,inputs);
  return (Object.hasOwn(policy.categoryPoints,category)?policy.categoryPoints[category]!:policy.defaultPoints)[size];
}
export function validateScoringRevision(revision: unknown): number {
  if (typeof revision!=="number" || !Number.isInteger(revision) || revision<0 || revision>2147483647) throw new Error("Invalid scoring revision");
  return revision;
}
