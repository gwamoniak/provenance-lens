// Build beside the package, never inside the extension or the npm tarball.
import assert from "node:assert/strict";
import { readFileSync as read, writeFileSync as write, mkdirSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { checkAnchors, sha256 } from "../package_checks.mjs";

const [extracted, out] = process.argv.slice(2);
const meta = JSON.parse(read(join(out, "artifact-evidence.json")));
assert.ok(["extension", "npm"].includes(meta.kind));
assert.equal(sha256(read(join(out, meta.artifact.file))), meta.artifact.sha256, "archive digest");
assert.equal(meta.lock_sha256, sha256(read("Cargo.lock")), "dependency snapshot");
function asset(name) {
  const b = read(join(extracted, name));
  assert.equal(sha256(b), meta.contents[name], name);
  return b;
}
const ext = meta.kind === "extension";
const pkg = ext ? "pkg/" : "";
const wasm = asset(pkg + "provenance_wasm_bg.wasm");
const glue = asset(pkg + "provenance_wasm.js").toString();
assert.equal(sha256(wasm), meta.wasm.sha256);
assert.doesNotMatch(glue, /<\/script/i);
// npm supplies the verifier, not a trust list. Use the reviewed extension policy.
const production = (ext ? asset("trust/anchors.pem") : read("extension/trust/anchors.pem")).toString();
const anchors = checkAnchors(production).sha256;
if (ext) assert.equal(anchors, meta.anchors.sha256);
const vectors = "crates/provenance-core/tests/vectors";
const test = read(join(vectors, "test_ca.pem"), "utf8");
const rows = read(join(vectors, "manifest.tsv"), "utf8").trim().split(/\r?\n/).slice(1);
assert.equal(rows.length, 12);
const output = join(out, "offline-lab");
mkdirSync(output);
mkdirSync(join(output, "samples"));
copyFileSync(join(vectors, "manifest.tsv"), join(output, "samples", "manifest.tsv"));
copyFileSync("scripts/serve_testpage.mjs", join(output, "serve_testpage.mjs"));
copyFileSync("docs/P4_TESTING.md", join(output, "P4_TESTING.md"));
const cases = rows.map(row => {
  const [name, expected] = row.split("\t");
  assert.match(name, /^[a-z_]+\.(jpg|svg|png)$/);
  assert.ok(["verified", "inconclusive", "tampered"].includes(expected));
  const bytes = read(join(vectors, name));
  write(join(output, "samples", name), bytes);
  return { name, expected, sha: sha256(bytes), data: bytes.toString("base64") };
});
assert.equal(new Set(cases.map(c => c.name)).size, rows.length);
const payload = {
  cases, production, test, anchors, testCa: sha256(test), wasm: wasm.toString("base64"),
  sha: meta.wasm.sha256, version: meta.version, archive: meta.artifact.sha256,
  kind: meta.kind, source: meta.source_commit, dirty: meta.source_dirty
};
const page = read(new URL("template.html", import.meta.url), "utf8")
  .replace("/* PAYLOAD */", () => JSON.stringify(payload).replaceAll("<", "\\u003c"))
  .replace("/* ENGINE */", () => glue);
write(join(output, "START.html"), page);
for (const name of ["LICENSE-MIT", "LICENSE-APACHE"]) copyFileSync(name, join(output, name));
for (const name of ["serve.mjs", "cli-check.mjs", "TEST-DESIGN.md", "READ-ME.txt"]) {
  copyFileSync(new URL(name, import.meta.url), join(output, name));
}
console.log("Offline lab:", meta.kind, meta.version, payload.sha);
