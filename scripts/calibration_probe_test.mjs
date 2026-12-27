// End-to-end wiring test, not population calibration.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, truncateSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";
import { audit, dwt, bzh } from "./calibration_audit.mjs";

const vectors = "crates/provenance-core/tests/vectors";
const binary = resolve(process.argv[2] ?? "target/debug/examples/measure_fpr");
const model = "4f7d80027d5d7ecf5c176fabc3d86c8ccd791cc5c830d23a96114425cd1f3e57";
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
mkdirSync("target", {recursive:true});
const dir = mkdtempSync(resolve("target/calibration-probe-"));
const files = [
  ["hit.png", "watermark/wm_sdxl.png", "hit", null],
  ["negative.png", "watermark/clean_base.png", "negative", null],
  ["undecodable.svg", "plain.svg", "unavailable", "decode_failed"],
  ["missing.png", "stripped.png", "unavailable", "read_failed"],
  ["changed.png", "valid_signed.png", "unavailable", "digest_mismatch"],
  ["oversized.png", "manifest_corrupted.png", "unavailable", "too_large"],
  ["small.jpg", "plain.jpg", "unavailable", "probe_unavailable"]
];
const samples = files.map(([path, fixture, , reason], i) => {
  const source = join(vectors, fixture);
  const target = join(dir, path);
  if (reason !== "read_failed") copyFileSync(source, target);
  if (reason === "too_large") truncateSync(target, 25 * 1024 * 1024 + 1);
  if (reason === "digest_mismatch") writeFileSync(target,"substituted bytes");
  return {path,sha256:digest(readFileSync(source)),source_id:"fixture-"+i,split:"holdout",
    primary:true,source:fixture,license:"repository fixture",clean_basis:"test input only; not a clean study"};
});
const plan = {run:{id:"wiring-test",purpose:"rehearsal",revision:execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim(),
  detectors:{[dwt]:null,[bzh]:model}},samples};
const manifest=join(dir,"plan.json"), args=["--manifest",manifest];
if (process.argv.includes("--wrong-model")) {
  const wrong=join(dir,"wrong-model.onnx"); writeFileSync(wrong,"not an ONNX model");
  args.push("--model",wrong);
}
writeFileSync(manifest, JSON.stringify(plan));
const results=execFileSync(binary,args,{encoding:"utf8",timeout:60_000}).trim().split(/\r?\n/).map(line=>JSON.parse(line));
assert.equal(results.length,2*files.length);
for (const [i,[,,outcome,reason]] of files.entries()) {
  const rows=results.filter(r=>r.source_id===samples[i].source_id);
  const detector=rows.find(r=>r.detector===dwt);
  assert.deepEqual([detector?.outcome,detector?.reason],[outcome,reason]);
  const optional=rows.find(r=>r.detector===bzh);
  assert.deepEqual([optional?.outcome,optional?.reason],
    ["unavailable",outcome!=="unavailable" || reason==="probe_unavailable" ? "model_unavailable" : reason]);
  if (process.argv.includes("--wrong-model")) assert.equal(optional.observed_model_sha256,digest("not an ONNX model"));
}
const report=audit({...plan,results},dir,undefined,digest(readFileSync(manifest)));
assert.equal(report.unverified_inputs,3);
assert.deepEqual(report.detectors.map(r=>[r.hits,r.negatives,r.unavailable,r.missing,r.total,r.numerical_target_met]),
  [[1,1,5,0,7,false],[0,0,7,0,7,false]]);
const badRevision = join(dir,"wrong-revision.json");
writeFileSync(badRevision,JSON.stringify({...plan,run:{...plan.run,revision:"0".repeat(40)}}));
assert.throws(()=>execFileSync(binary,["--manifest",badRevision],{encoding:"utf8",stdio:"pipe",timeout:10_000}),
  e=>e.status===2 && e.stdout==="" && /does not match source checkout/.test(e.stderr));
console.log("Production probe → audit: hit, negative, decode, read, size, digest, dimension and model cases passed.");

// Separate intake rehearsal. The crop is a sibling, not another trial.
const intake = [
  ["watermark/clean_base.png","pattern",true,"repository fixture"],
  ["pdq/nonsquare.png","pattern",false,"repository fixture"],
  ["watermark/bzh/not_watermarked.png","vendor",true,"IMATAG MIT"]
].map(([source,source_id,primary,license])=>{
  const path=resolve(vectors,source);
  return {path,source_id,primary,license,source,split:"holdout",
    clean_basis:"test input only",sha256:digest(readFileSync(path))};
});
const trial={run:{...plan.run,id:"intake-test"},samples:intake};
const frozen=join(dir,"intake.json"), log=join(dir,"intake.ndjson");
const review=(...args)=>JSON.parse(execFileSync(process.execPath,["scripts/calibration_audit.mjs",...args],
  {encoding:"utf8",stdio:"pipe"}));
for (const path of [join(dir,"absent.png"),intake[1].path]) {
  writeFileSync(frozen,JSON.stringify({...trial,samples:[{...intake[0],path},intake[2]]}));
  assert.throws(()=>review(frozen),e=>e.status!==0 && /bytes changed or could not verify/.test(e.stderr));
}
writeFileSync(frozen,JSON.stringify(trial));
const preflight=review(frozen);
assert.equal(preflight.holdout_source_groups,2);
const localModel=process.argv.includes("--with-model") && process.env.PROVENANCE_LENS_BZH_ONNX;
if (process.argv.includes("--with-model")) assert.ok(localModel,"PROVENANCE_LENS_BZH_ONNX required");
const probe=["--manifest",frozen];
if (localModel) probe.push("--model",localModel);
writeFileSync(log,execFileSync(binary,probe,{timeout:60_000}));
const checked=review(frozen,log);
assert.equal(checked.plan_sha256,preflight.plan_sha256);
for(const r of checked.detectors) {
  assert.equal(r.total,2);
  assert.equal(r.missing,0);
  assert.equal(r.completed,(r.detector===dwt || localModel) ? 2 : 0);
  assert.equal(r.numerical_target_met,false);
  assert.equal(r.upper_one_sided_95,null);
}
if (localModel) {
  const rows=readFileSync(log,"utf8").trim().split(/\r?\n/).map(line=>JSON.parse(line));
  // Known false positive on the synthetic pattern; never count this as independent evidence.
  assert.deepEqual(rows.filter(r=>r.detector===bzh).map(r=>[r.source_id,r.outcome]),
    [["pattern","hit"],["vendor","negative"]]);
}
const altered=join(dir,"relabeled.json");
writeFileSync(altered,JSON.stringify({...trial,run:{...trial.run,purpose:"clean-fpr"}}));
assert.throws(()=>review(altered,log),e=>e.status!==0 && /plan digest mismatch/.test(e.stderr));
console.log("Rehearsal only; missing file, sibling swap and relabeling rejected.",checked.detectors);
