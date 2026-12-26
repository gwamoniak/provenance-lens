// From the repo root: node <path-to-kit>/cli-check.mjs <path-to-lens>
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {resolve} from "node:path";
import assert from "node:assert/strict";
const root="crates/provenance-core/tests/vectors/";
const codes={verified:0,indicated:10,inconclusive:20,tampered:30};
const rows=readFileSync(root+"manifest.tsv","utf8").trim().split(/\r?\n/).slice(1);
assert.equal(rows.length,12);
assert.ok(process.argv[2], "expected a path to the lens binary");
let n=0;
function check(file,expected,trust){
  const args=["verify","--json"];
  if(trust)args.push("--trust-anchors",trust);
  const result=spawnSync(resolve(process.argv[2]),[...args,root+file],{encoding:"utf8",timeout:20000});
  if(result.error)throw result.error;
  assert.equal(result.status,codes[expected],file+" "+result.stderr+result.stdout);
  assert.equal(JSON.parse(result.stdout).verdict,expected,file);
  n++;
}
for(const row of rows){
  const [name,verdict]=row.split("\t");
  check(name,verdict,root+"test_ca.pem");
  check(name,verdict==="verified"?"tampered":verdict,"extension/trust/anchors.pem");
}
check("watermark/clean_base.png","inconclusive");
check("watermark/wm_sdv1.png","indicated");
check("watermark/wm_sdxl.png","indicated");
console.log(n+" CLI verdicts and exit codes matched.");
