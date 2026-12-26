// Pair two artifacts using their existing package and browser evidence.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync as read } from "node:fs";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { checkInventory, reviewedAnchors, sha256 } from "./package_checks.mjs";
import { expectedRows, vectorDirectory } from "./offline-lab/expected_rows.mjs";

export function pairEvidence(extension, npm, sourceCommit, lockDigest, readBytes = read) {
  const rows = expectedRows(vectorDirectory);
  const testCa = sha256(read(join(vectorDirectory, "test_ca.pem")));
  const anchors = JSON.parse(readBytes(join(extension, "artifact-evidence.json"))).anchors;
  assert.ok(anchors?.reviewed_content === true && anchors.certificate_content_sha256 === reviewedAnchors,
    "reviewed extension anchor evidence required");
  const packages = [[extension,"extension"],[npm,"npm"]].map(([dir,kind]) => {
    const json = name => JSON.parse(readBytes(join(dir,name)));
    const meta = json("artifact-evidence.json");
    assert.equal(meta.kind,kind);
    assert.equal(meta.development,false,"development builds are not candidates");
    assert.equal(meta.source_dirty,false,"candidate must come from clean source");
    assert.equal(meta.source_commit,sourceCommit,"candidate revision mismatch");
    assert.equal(meta.lock_sha256,lockDigest,"locked dependency snapshot mismatch");
    checkInventory(kind,Object.keys(meta.contents));
    assert.equal(meta.contents[kind === "extension" ? "pkg/provenance_wasm_bg.wasm" : "provenance_wasm_bg.wasm"],meta.wasm.sha256);
    if (kind === "extension") assert.equal(meta.contents["trust/anchors.pem"],anchors.sha256);
    else assert.equal(meta.anchors,null,"npm must not supply a trust policy");
    assert.equal(basename(meta.artifact.file),meta.artifact.file);
    assert.match(meta.artifact.file,kind === "extension" ? /\.zip$/ : /\.tgz$/);
    const bytes=readBytes(join(dir,meta.artifact.file));
    assert.equal(bytes.length,meta.artifact.bytes,"archive length mismatch");
    assert.equal(sha256(bytes),meta.artifact.sha256,"archive digest mismatch");
    assert.ok([[meta.wasm.raw,7_000_000],[meta.wasm.gzip,2_500_000]]
      .every(([bytes,limit])=>Number.isSafeInteger(bytes) && bytes>0 && bytes<=limit),"WASM budget exceeded");
    const browsers=["chromium","firefox"].map(browser=>{
      const name=browser+"-results.json";
      const raw=readBytes(join(dir,name));
      assert.ok(raw,"offline report missing: "+join(dir,name));
      const report=JSON.parse(raw);
      assert.equal(report.browser,browser);
      assert.ok(report.browser_version,"browser version required");
      assert.equal(report.source_commit,sourceCommit);
      assert.equal(report.package_kind,kind);
      assert.equal(report.archive_sha256,meta.artifact.sha256,"browser results belong to a different archive");
      assert.equal(report.wasm_sha256,meta.wasm.sha256);
      assert.equal(report.anchors_sha256,anchors.sha256);
      assert.equal(report.version,meta.version,"browser report version mismatch");
      assert.equal(report.source_dirty,meta.source_dirty,"browser report must come from clean source");
      assert.equal(report.test_ca_sha256,testCa,"browser report test certificate mismatch");
      assert.equal(report.matching,rows.length,"offline lab count mismatch");
      assert.equal(report.total,rows.length,"offline lab count mismatch");
      assert.deepEqual(report.rows,rows,"unexpected offline lab rows in "+join(dir,name));
      return {browser,version:report.browser_version,matched:report.rows.length};
    });
    const {version,engine,toolchain,wasm_pack,node,optimization,wasm,artifact}=meta;
    return {kind,version,engine,toolchain,wasm_pack,node,optimization,wasm,artifact,browsers};
  });
  const [a,b]=packages;
  for (const key of ["version","engine","toolchain","wasm_pack","node","optimization","wasm"])
    assert.deepEqual(a[key],b[key],"package pair differs in "+key);
  return {format_version:1,source_commit:sourceCommit,lock_sha256:lockDigest,anchors,packages,
    notice:"Unsigned package evidence only; not release approval. Native, advisory, fuzz and manual acceptance are recorded separately."};
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [extension,npm]=process.argv.slice(2);
  assert.ok(extension && npm,"usage: node scripts/candidate_evidence.mjs <extension-output> <npm-output>");
  const git=(...args)=>execFileSync("git",args,{encoding:"utf8"}).trim();
  assert.equal(git("status","--porcelain"),"","use a clean checkout");
  console.log(JSON.stringify(pairEvidence(extension,npm,git("rev-parse","HEAD"),sha256(read("Cargo.lock"))),null,2));
}
