// Source-grouped corpus audit + exact one-sided 95% Clopper-Pearson upper bound.
// Run plan and row format: docs/CALIBRATION.md.
// Human provenance review is still necessary: software cannot prove source independence.
import assert from "node:assert/strict";
import { closeSync, fstatSync, openSync, readFileSync, readSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
export function upper95(hits, n) {
  assert.ok(Number.isSafeInteger(n) && n > 0 && Number.isSafeInteger(hits) && hits >= 0 && hits <= n);
  if (hits === n) return 1;
  if (hits === 0) return -Math.expm1(Math.log(0.05) / n);
  const cdf = (p) => {
    let term = n * Math.log1p(-p), sum = term;
    for (let i = 1; i <= hits; i++) {
      term += Math.log(n-i+1)-Math.log(i)+Math.log(p)-Math.log1p(-p);
      const max = Math.max(sum,term); sum = max + Math.log(Math.exp(sum-max)+Math.exp(term-max));
    }
    return Math.exp(sum);
  };
  let lo = hits/n, hi = 1;
  for (let i=0;i<80;i++) { const mid=(lo+hi)/2; if(cdf(mid)>0.05) lo=mid; else hi=mid; }
  return (lo+hi)/2;
}
const digest = /^[a-f0-9]{64}$/;
export const dwt = "stable-diffusion-invisible-watermark";
export const bzh = "imatag-stable-signature-bzh";
const pinnedModel = "4f7d80027d5d7ecf5c176fabc3d86c8ccd791cc5c830d23a96114425cd1f3e57";
const maxAsset = 25 * 1024 * 1024;
const inputFailures = ["read_failed","too_large","digest_mismatch"];

function checkBytes(file) {
  // Avoid opening named pipes and bound actual bytes, not just file metadata.
  assert.ok(statSync(file).isFile(), "expected a regular file");
  const fd = openSync(file, "r");
  try {
    assert.ok(fstatSync(fd).isFile(), "expected a regular file");
    const buf = Buffer.allocUnsafe(64 * 1024), hash = createHash("sha256");
    let total = 0;
    for (let n; (n = readSync(fd, buf, 0, buf.length, null));) {
      total += n;
      if (total > maxAsset) throw new RangeError("asset exceeds 25 MiB");
      hash.update(buf.subarray(0,n));
    }
    return hash.digest("hex");
  } finally { closeSync(fd); }
}

export function audit(manifest, base, read, planSha256 = null) {
  assert.ok(Array.isArray(manifest.samples) && manifest.samples.length > 0,"samples required");
  const {run, results = []} = manifest;
  assert.ok(Array.isArray(results),"results must be rows");
  assert.ok(run || results.length === 0,"run required for results");
  if (run) {
    assert.ok([undefined,"rehearsal","clean-fpr"].includes(run.purpose),"invalid run purpose");
    if (planSha256 !== null) assert.match(planSha256,digest);
    assert.ok(typeof run.id === "string" && run.id.trim(),"run ID required");
    assert.match(run.revision,/^[a-f0-9]{40}$/,"full code revision required");
    assert.ok(run.detectors && typeof run.detectors === "object","requested detectors required");
    assert.ok(Object.hasOwn(run.detectors,dwt) && run.detectors[dwt] === null,"DWT required");
    for (const [id, model] of Object.entries(run.detectors))
      assert.ok(id === dwt || (id === bzh && model === pinnedModel),"unknown detector or unreviewed model");
  }
  const sources = new Map(), hashes = new Map(), paths = new Set(), primary = new Map();
  const inputs = new Map();
  for (const s of manifest.samples) {
    for(const field of ["path","sha256","source_id","split","source","license","clean_basis"])
      assert.ok(typeof s[field]==="string" && s[field].trim(),`missing ${field}`);
    assert.ok(["calibration","holdout"].includes(s.split),"invalid split");
    assert.match(s.sha256,digest);
    assert.ok(s.primary === undefined || typeof s.primary === "boolean","invalid primary flag");
    const file=resolve(base,s.path); assert.ok(!paths.has(file),"duplicate path"); paths.add(file);
    let observed;
    try {
      observed = read ? createHash("sha256").update(read(file)).digest("hex") : checkBytes(file);
    } catch { /* retained as an unverifiable planned input below */ }
    if (s.primary === true) {
      assert.equal(s.split,"holdout","primary must be held out");
      assert.ok(!primary.has(s.source_id),"one primary per source");
      primary.set(s.source_id,s.sha256);
      inputs.set(s.source_id,observed === s.sha256);
    }
    // Fail intake before inference. After a run, retain failed primary reads in coverage.
    if (manifest.results === undefined || s.primary !== true)
      assert.equal(observed,s.sha256,"bytes changed or could not verify");
    assert.ok(!sources.has(s.source_id) || sources.get(s.source_id)===s.split,"source crosses calibration/holdout");
    assert.ok(!hashes.has(s.sha256) || hashes.get(s.sha256)===s.source_id,"identical bytes assigned different source IDs");
    sources.set(s.source_id,s.split); hashes.set(s.sha256,s.source_id);
  }
  const holdout=[...sources.values()].filter(s=>s==="holdout").length;
  if (run) assert.ok(holdout > 0 && primary.size === holdout,"missing primary holdout file");
  const detectors = new Map(Object.keys(run?.detectors ?? {}).map(id=>[id,new Map()]));
  let dirty = false;
  for(const r of results) {
    if (run.purpose !== undefined || r.plan_sha256 !== undefined) {
      assert.ok(planSha256,"frozen plan digest required");
      assert.equal(r.plan_sha256,planSha256,"plan digest mismatch");
    }
    const rows=detectors.get(r.detector);
    assert.ok(rows,"unrequested detector");
    assert.ok(primary.has(r.source_id),"result must belong to a primary holdout source");
    assert.equal(r.sha256,primary.get(r.source_id),"result differs from prespecified digest");
    assert.equal(r.run_id,run.id,"run ID mismatch");
    assert.equal(r.revision,run.revision,"code revision mismatch");
    assert.equal(r.model_sha256,run.detectors[r.detector],"model digest differs from run plan");
    assert.ok(typeof r.source_dirty === "boolean","missing code checkout state");
    assert.ok(["hit","negative","unavailable"].includes(r.outcome),"invalid outcome");
    const failedInput=r.outcome==="unavailable" && inputFailures.includes(r.reason);
    if (!failedInput) {
      assert.equal(r.observed_sha256,r.sha256,"observed digest must match prespecified digest");
      assert.ok(inputs.get(r.source_id),"could not verify primary bytes");
    } else if (r.reason==="digest_mismatch") {
      assert.match(r.observed_sha256,digest);
      assert.notEqual(r.observed_sha256,r.sha256);
    } else assert.equal(r.observed_sha256,null);
    if (r.detector===dwt) assert.equal(r.observed_model_sha256,null,"DWT does not use a model");
    else if (r.outcome!=="unavailable" || r.reason==="probe_unavailable")
      assert.equal(r.observed_model_sha256,pinnedModel,"completed inference requires pinned model digest");
    else if (r.observed_model_sha256!==null) assert.match(r.observed_model_sha256,digest);
    if(r.outcome==="unavailable")
      assert.ok([...inputFailures,"decode_failed","model_unavailable","probe_unavailable"].includes(r.reason),"unavailable reason required");
    else assert.equal(r.reason,null,"completed result has an unavailable reason");
    assert.ok(!rows.has(r.source_id),"only one prespecified result per source and detector");
    rows.set(r.source_id,r.outcome); dirty ||= r.source_dirty;
  }
  const unverified_inputs=[...inputs.values()].filter(ok=>!ok).length;
  return { files:manifest.samples.length, independent_source_groups_claimed:sources.size, holdout_source_groups:holdout,
    run:run ?? null, plan_sha256:planSha256, source_dirty:dirty, unverified_inputs,
    warning:"Source identity, licensing, negative labels and independence need human review. Rows are unsigned observations, not proof the probe ran.",
    detectors:[...detectors].map(([detector,rows])=>{
      const outcomes=[...rows.values()];
      const hits=outcomes.filter(x=>x==="hit").length, negatives=outcomes.filter(x=>x==="negative").length;
      const completed=hits+negatives, upper=completed && run.purpose!=="rehearsal" ? upper95(hits,completed) : null;
      return {detector,hits,negatives,completed,unavailable:rows.size-completed,missing:holdout-rows.size,
        total:holdout,coverage:completed/holdout,upper_one_sided_95:upper,
        numerical_target_met:run.purpose==="clean-fpr" && !dirty && unverified_inputs===0 &&
          completed>=3000 && completed===holdout && upper<0.001};
    }) };
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const file=resolve(process.argv[2] || "corpus-manifest.json");
  const bytes=readFileSync(file);
  const manifest=JSON.parse(bytes.toString("utf8"));
  const planSha256=manifest.results===undefined ? createHash("sha256").update(bytes).digest("hex") : null;
  if (process.argv[3]) {
    assert.equal(manifest.results,undefined,"do not mix embedded and external results");
    manifest.results=readFileSync(process.argv[3],"utf8").split(/\r?\n/).filter(line=>line.trim()).map(line=>JSON.parse(line));
  }
  console.log(JSON.stringify(audit(manifest,dirname(file),undefined,planSha256),null,2));
}
