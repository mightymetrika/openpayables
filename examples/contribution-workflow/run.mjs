// Install the actual packed package outside this repository; never use source aliases.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, copyFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
const root = fileURLToPath(new URL("../../",import.meta.url));
const here = dirname(fileURLToPath(import.meta.url));
const url = process.env.OPENPAYABLES_TEST_DATABASE_URL;
if (!url) throw new Error("Set OPENPAYABLES_TEST_DATABASE_URL to the local dedicated openpayables_test database");
const check = new URL(url);
if (!["postgres:","postgresql:"].includes(check.protocol) || !["127.0.0.1","localhost","[::1]"].includes(check.hostname) || check.pathname!=="/openpayables_test" || check.search || check.hash) throw new Error("Only a local openpayables_test connection without query parameters is permitted");
if (url===process.env.OPENPAYABLES_DATABASE_URL) throw new Error("Development and TEST database URLs must differ");
if (!process.env.npm_execpath) throw new Error("Run via npm run example:contributions");
const smoke=process.argv.includes("--smoke");
const online=process.argv.includes("--allow-registry");
const tmp=mkdtempSync(join(tmpdir(),"openpayables-contribution-"));
const npm=(args,cwd,stdio="inherit")=>execFileSync(process.execPath,[process.env.npm_execpath,...args],{cwd,stdio});
try {
  const packed=JSON.parse(npm(["pack","--ignore-scripts","--json","--pack-destination",tmp],root,"pipe").toString())[0];
  for(const path of ["dist/browser/index.js","dist/react/index.js","dist/integration/contributions.js","sql/016_contribution_submissions.sql","sql/017_collective_approval.sql","sql/018_project_governance_policies.sql","sql/019_project_scoring_policies.sql","sql/020_formula_scoring.sql","sql/deployment/formula_role_grants.sql","sql/deployment/scoring_role_grants.sql","sql/deployment/policy_role_grants.sql","dist/integration/governance.js"]) if(!packed.files.some(f=>f.path===path)) throw new Error(`Missing package file ${path}`);
  writeFileSync(join(tmp,"package.json"),JSON.stringify({name:"contribution-reference",private:true,type:"module",version:"1.0.0"}));
  npm(["install",online?"--prefer-offline":"--offline","--ignore-scripts","--no-audit","--no-fund",join(tmp,packed.filename),"react@19.2.8","react-dom@19.2.8"],tmp);
  for(const f of ["client.tsx","server.mjs","index.html"])copyFileSync(join(here,f),join(tmp,f));
  const bundle=await build({entryPoints:[join(tmp,"client.tsx")],outfile:join(tmp,"client.js"),bundle:true,platform:"browser",format:"esm",jsx:"automatic",metafile:true,define:{"process.env.NODE_ENV":"\"production\""}});
  const normalize=p=>p.replaceAll("\\","/");
  if(Object.keys(bundle.metafile.inputs).some(p=>/openpayables\/dist\/(integration|server|storage|payments|github|operator)\//.test(normalize(p))))throw new Error("Privileged code reached browser bundle");
  console.log("Installed package browser bundle verified.");
  const entry=join(tmp,"node_modules","openpayables","dist","storage","postgres","migrate.js");
  const env={...process.env,OPENPAYABLES_DATABASE_URL:url,OPENPAYABLES_OPERATOR_ID:"reference-operator"};
  execFileSync(process.execPath,[entry],{env,stdio:"inherit",cwd:tmp});
  // Only the dedicated local test database receives synthetic fixture records.
  execFileSync(process.execPath,[join(tmp,"server.mjs"),...(smoke?["--smoke"]:[])],{env,stdio:"inherit",cwd:tmp});
} finally { rmSync(tmp,{recursive:true,force:true}); }
