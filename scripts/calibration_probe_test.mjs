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
const plan = {run:{id:"wiring-test",revision:execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim(),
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
const report=audit({...plan,results},dir);
assert.equal(report.unverified_inputs,3);
assert.deepEqual(report.detectors.map(r=>[r.hits,r.negatives,r.unavailable,r.missing,r.total,r.numerical_target_met]),
  [[1,1,5,0,7,false],[0,0,7,0,7,false]]);
const badRevision = join(dir,"wrong-revision.json");
writeFileSync(badRevision,JSON.stringify({...plan,run:{...plan.run,revision:"0".repeat(40)}}));
assert.throws(()=>execFileSync(binary,["--manifest",badRevision],{encoding:"utf8",stdio:"pipe",timeout:10_000}),
  e=>e.status===2 && e.stdout==="" && /does not match source checkout/.test(e.stderr));
console.log("Production probe → audit: hit, negative, decode, read, size, digest, dimension and model cases passed.");
