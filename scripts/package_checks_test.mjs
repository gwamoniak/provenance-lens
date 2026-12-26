import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { checkAnchors,checkSize,checkInventory,inventory,engineVersions } from "./package_checks.mjs";
for (const kind of ["extension", "npm"]) {
  const files = inventory(kind);
  checkInventory(kind, [...files].reverse());
  for (const extra of [".env", "pkg/.gitignore", "trust/test_ca.pem", "notes.txt", files[0]]) {
    assert.throws(() => checkInventory(kind, [...files, extra]), /inventory/);
  }
  for (const file of ["LICENSE-MIT", "LICENSE-APACHE", "build-evidence.json"]) {
    assert.throws(() => checkInventory(kind, files.filter(f => f !== file)), /inventory/);
  }
}
const lock = readFileSync("Cargo.lock", "utf8");
const versions = engineVersions(lock);
assert.deepEqual(engineVersions(lock.replace(/\r?\n/g, "\r\n")), versions);
assert.match(versions.c2pa, /^\d+\.\d+\.\d+$/);
assert.throws(() => engineVersions(lock.replace('name = "c2pa"', 'name = "other"')));
assert.throws(() => engineVersions(lock + "\n" + lock));
const prod=readFileSync("extension/trust/anchors.pem","utf8"), test=readFileSync("crates/provenance-core/tests/vectors/test_ca.pem","utf8");
assert.equal(checkAnchors(prod).reviewed_content,true);
assert.throws(()=>checkAnchors("# conformance-public\n"+test));
assert.equal(checkAnchors(test,true).reviewed_content,false);
assert.equal(checkAnchors(prod.replace(/\r?\n/g,"\r\n")).reviewed_content,true);
assert.equal(checkAnchors(prod.match(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g).reverse().join("\n")).reviewed_content,true);
const begin="-----BEGIN CERTIFICATE-----", end="-----END CERTIFICATE-----";
for (const invalid of [prod+"\n"+begin, end+"\n"+prod, begin+"\n"+prod, test+"\n"+test,
  begin+"\n"+end, begin+"\nAAAA\n"+end, prod+"\nnot a certificate"]) {
  assert.throws(()=>checkAnchors(invalid,true));
}
assert.throws(()=>checkAnchors("",true)); assert.throws(()=>checkSize(Buffer.alloc(7_000_001)));
assert.throws(()=>checkSize(randomBytes(2_500_001))); assert.equal(checkSize(Buffer.alloc(8)).raw,8);
console.log("Package gates: exact reviewed certificates, explicit development exception, raw and gzip budgets pass.");
