import assert from "node:assert/strict";
import { inspectFile, fileHint, compareReports, compareObservations } from "../extension/inspect/evidence.js";
import { credentialLines, canCompare, findingLines } from "../extension/lib/report_view.js";
const report = { verdict: "inconclusive", findings: [{ layer: "c2pa", status: "no_signal" }] };
const verifier = { verify: () => report, identity: { wasm_sha256: "test-only" }, anchors: { sha256: "test-only" }, checks: { pixel_watermarks: "not_compiled" } };
const receipt = await inspectFile(new File(["abc"], "C:\\private\\sample.SVG"), verifier);
assert.equal(receipt.asset.sha256, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
assert.equal(receipt.asset.name, "sample.SVG");
assert.deepEqual(receipt.asset.mime_hint, { value: "image/svg+xml", source: "filename-extension" });
assert.equal(receipt.asset.byte_length, 3);
assert.ok(!JSON.stringify(receipt).includes("private"));
assert.equal(receipt.format_version, 1);
assert.match(receipt.notice, /Unsigned/);
assert.deepEqual(fileHint({ name: "unknown", type: "" }), { value: null, source: "none" });
assert.equal(fileHint({ name: "text.txt", type: "text/plain" }).value, "text/plain");
for (const name of ["svg", "dir.svg/svg", "C:\\folder.jpg\\png", "file.constructor"]) {
  assert.deepEqual(fileHint({ name, type: "text/plain" }), { value: "text/plain", source: "file-type" });
}
assert.equal(fileHint({ name: "svg", type: "image/svg+xml" }).source, "file-type");
await assert.rejects(inspectFile({ size: 25 * 1024 * 1024 + 1, slice() { assert.fail("oversize must not read"); } }, verifier), /25 MiB/);
const trusted = { verdict: "verified", findings: [{ layer: "c2pa", status: "proof" }], credentials: {
  declared_watermark: { action_labels: ["c2pa.watermarked"], algorithms: ['<img src=x onerror="alert(1)">'], note: "not independently detected" } } };
assert.ok(compareReports(trusted, report).some((s) => s.includes("present in A, absent in B")));
assert.ok(compareReports(trusted, report).some((s) => s.includes("does not prove")));
assert.ok(compareReports(null, report)[0].includes("unavailable"));
assert.equal(credentialLines({ ...trusted, verdict: "tampered" }).length, 0);
assert.ok(credentialLines(trusted).some(([label]) => label.includes("not necessarily the watermark")));
const web = { ...receipt, srcUrl: "https://private.example/?key=secret", observationId: crypto.randomUUID(),
  retrievedAt: receipt.examined_at, evidenceScope: "fetched-file", engine: { wasm_sha256: "a".repeat(64) },
  trust_anchors: { sha256: "b".repeat(64) }, report: trusted };
assert.equal(canCompare(web), true);
for (const missing of ["report", "engine", "asset", "retrievedAt", "trust_anchors", "observationId"]) {
  assert.equal(canCompare({ ...web, [missing]: undefined }), false);
}
assert.equal(canCompare({ ...web, observationId: web.srcUrl }), false);
const local = { ...web, asset: { ...web.asset, mime_hint: { ...web.asset.mime_hint, source: "file-type" } } };
assert.deepEqual(compareObservations(web, local).redacted.different_settings, []);
assert.equal(compareObservations(web, { ...local, report: { credentials: trusted.credentials,
  findings: trusted.findings, verdict: trusted.verdict } }).redacted.same_report, true);
const mismatch = compareObservations(web, { ...local, report });
assert.match(mismatch.lines.join(" "), /reproducibility/);
assert.deepEqual(mismatch.redacted.c2pa, { A: "proof", B: "no_signal" });
for (const secret of [web.observationId, web.srcUrl, web.asset.name, web.asset.sha256, web.retrievedAt,
  web.engine.wasm_sha256, web.trust_anchors.sha256, "onerror"]) assert.ok(!JSON.stringify(mismatch.redacted).includes(secret));
const changed = compareObservations(web, { ...receipt, enabled_checks: {}, asset: {
  ...receipt.asset, mime_hint: { value: "text/plain", source: "file-type" } } });
assert.deepEqual(changed.redacted.different_settings, ["media type", "engine", "trust anchors", "enabled checks"]);
assert.doesNotMatch(changed.lines.join(" "), /reproducibility/);
assert.match(compareObservations(web, { ...local, asset: { ...local.asset, sha256: "c".repeat(64) } }).lines[0], /relationship is unknown/);
assert.equal(compareObservations(web, null).redacted, undefined);
assert.match(findingLines({ findings: [{ layer: "c2pa", status: "not_evaluated", detail: "unsupported" }] })[0][1], /unavailable.*unsupported/);
console.log("local evidence tests: bounded reads, exact digest, MIME source, privacy, comparison, signed context passed");
