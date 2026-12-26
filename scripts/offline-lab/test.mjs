// Run from the repo root: node scripts/offline-lab/test.mjs <package output directory>
import assert from "node:assert/strict";
import { readFileSync as read, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { once } from "node:events";
import { sha256 } from "../package_checks.mjs";

const { chromium, firefox } = createRequire(import.meta.url)("playwright");
const out = resolve(process.argv[2]);
const dir = join(out, "offline-lab");
const meta = JSON.parse(read(join(out, "artifact-evidence.json")));
const vectors = "crates/provenance-core/tests/vectors";
const rows = read(join(vectors, "manifest.tsv"), "utf8").trim().split(/\r?\n/).slice(1);
assert.deepEqual(read(join(dir, "samples", "manifest.tsv")), read(join(vectors, "manifest.tsv")));
assert.deepEqual(read(join(dir, "P4_TESTING.md")), read("docs/P4_TESTING.md"));
const { fixtureServer } = await import(pathToFileURL(join(dir, "serve_testpage.mjs")));
const fixture = fixtureServer(0);
try {
  await once(fixture, "listening");
  const base = "http://127.0.0.1:" + fixture.address().port;
  assert.deepEqual(Buffer.from(await (await fetch(base + "/valid_signed.jpg")).arrayBuffer()), read(join(vectors, "valid_signed.jpg")));
  assert.equal((await fetch(base + "/test_ca.pem")).status, 404);
  assert.match(await (await fetch(base + "/load")).text(), /60 delayed checks/);
} finally { fixture.closeAllConnections(); fixture.close(); }
const expected = rows.flatMap(row => {
  const [file, verdict] = row.split("\t");
  const bytes = read(join(vectors, file));
  assert.deepEqual(read(join(dir, "samples", file)), bytes, file);
  return ["production", "test"].map(trust => {
    const actual = trust === "production" && verdict === "verified" ? "tampered" : verdict;
    return { file, sha256: sha256(bytes), trust, expected: actual, actual,
      c2pa: { verified: "proof", tampered: "tamper_evidence", inconclusive: "no_signal" }[actual],
      watermark: "not_evaluated", ok: true };
  });
});
assert.equal(expected.length, 24);
const origin = "http://127.0.0.1:8917/";
const { server } = await import(pathToFileURL(join(dir, "serve.mjs")));
try {
  if (!server.listening) await once(server, "listening");
  for (const type of [chromium, firefox]) {
    const browser = await type.launch();
    try {
      const ctx = await browser.newContext({ offline: true });
      const page = await ctx.newPage();
      page.setDefaultTimeout(15_000);
      const errors = [], requests = [];
      page.on("pageerror", e => errors.push(e.message));
      page.on("request", r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });
      await page.goto(pathToFileURL(join(dir, "START.html")).href);
      await page.locator("#run").click();
      await page.waitForFunction(() => /matched|incomplete/.test(document.querySelector("#score").textContent));
      assert.equal(await page.locator("#score").innerText(), "24 / 24 matched",
        await page.locator("#details").innerText() + "\n" + await page.locator("#matrix").innerText());
      assert.equal(await page.locator("#matrix tr").count(), 12);
      assert.ok(await page.locator("#revoke").isDisabled());
      async function download(button) {
        const pending = page.waitForEvent("download");
        await button.click();
        return read(await (await pending).path());
      }
      const report = JSON.parse(await download(page.locator("#save")));
      assert.deepEqual(report.rows, expected);
      assert.equal(report.wasm_sha256, meta.wasm.sha256);
      assert.equal(report.archive_sha256, sha256(read(join(out, meta.artifact.file))));
      assert.equal(report.anchors_sha256, sha256(read("extension/trust/anchors.pem")));
      assert.equal(report.test_ca_sha256, sha256(read(join(vectors, "test_ca.pem"))));
      assert.equal(report.source_commit, meta.source_commit);
      assert.equal(report.package_kind, meta.kind);
      for (const file of ["valid_signed.png", "stripped.png"]) {
        assert.deepEqual(await download(page.getByText("Save " + file, { exact: true })), read(join(vectors, file)));
      }
      assert.deepEqual(requests, []);
      // Only the optional blob exercise gets a loopback connection.
      await ctx.route("**/*", route => route.request().url() === origin ? route.continue() : route.abort());
      await ctx.setOffline(false);
      await page.goto(origin);
      const preview = page.locator("#pair img").last();
      const first = await preview.getAttribute("src");
      assert.ok(first.startsWith("blob:" + origin));
      await preview.evaluate(img => img.decode());
      await page.locator("#revoke").click();
      await page.locator("#restore").click();
      await preview.evaluate(img => img.decode());
      assert.notEqual(first, await preview.getAttribute("src"));
      assert.deepEqual(requests, [origin]);
      assert.deepEqual(errors, []);
      const name = type.name();
      writeFileSync(join(out, name + "-results.json"), JSON.stringify({
        browser: name, browser_version: browser.version(), ...report
      }, null, 2) + "\n");
      console.log(name, browser.version(), "24/24 offline, downloads and loopback preview passed");
    } finally { await browser.close(); }
  }
} finally { server.close(); }
