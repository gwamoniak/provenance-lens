import assert from "node:assert/strict";
import { readFileSync as read } from "node:fs";
import { join } from "node:path";
import { sha256 } from "../package_checks.mjs";

export const vectorDirectory = "crates/provenance-core/tests/vectors";

export function expectedRows(vectors) {
  const rows = read(join(vectors, "manifest.tsv"), "utf8").trim().split(/\r?\n/).slice(1);
  assert.equal(rows.length, 12);
  const files = new Set();
  return rows.flatMap(row => {
    const [file, verdict] = row.split("\t");
    assert.match(file, /^[a-z_]+\.(jpg|svg|png)$/);
    assert.ok(!files.has(file), "duplicate fixture: " + file);
    files.add(file);
    assert.ok(["verified", "tampered", "inconclusive"].includes(verdict), "unknown fixture verdict");
    const digest = sha256(read(join(vectors, file)));
    return ["production", "test"].map(trust => {
      const actual = trust === "production" && verdict === "verified" ? "tampered" : verdict;
      return { file, sha256: digest, trust, expected: actual, actual,
        c2pa: { verified: "proof", tampered: "tamper_evidence", inconclusive: "no_signal" }[actual],
        watermark: "not_evaluated", ok: true };
    });
  });
}
