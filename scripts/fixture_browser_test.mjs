// Page workload, not extension installation: use actual packaged JS + WASM in the page.
import assert from "node:assert/strict";
import { once } from "node:events";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { resolve, join } from "node:path";
import { fixtureServer } from "./serve_testpage.mjs";
// Optional Windows working-set sampler for this disposable browser only.
function sample(pid) {
  const command = `
    $ids = @(${pid})
    for ($depth=0; $depth -lt 3; $depth++) {
      $filter = ($ids | ForEach-Object { "ParentProcessId = $_" }) -join " OR "
      $ids = @($ids + @(Get-CimInstance Win32_Process -Filter $filter | Select-Object -ExpandProperty ProcessId) | Sort-Object -Unique)
    }
    while ($true) {
      (Get-Process -Id $ids -ErrorAction SilentlyContinue | Measure-Object WorkingSet64 -Sum).Sum
      Start-Sleep -Milliseconds 15
    }`;
  const proc = spawn("powershell.exe", ["-NoProfile", "-Command", command], { windowsHide: true });
  const values = [];
  const lines = createInterface({input: proc.stdout});
  lines.on("line", line => values.push(Number(line)));
  return { values, proc, lines };
}
const { chromium, firefox } = createRequire(import.meta.url)("playwright");
const root = resolve(process.argv[2]);
const site = fixtureServer(0);
await once(site, "listening");
const origin = "http://localhost:" + site.address().port;
const resources = ["lib/engine.js", "lib/digest.js", "lib/page_blob.js", "lib/scan_support.js",
  "pkg/provenance_wasm.js", "pkg/provenance_wasm_bg.wasm", "trust/anchors.pem", "manifest.json"];
try {
  assert.notDeepEqual(await (await fetch(origin + "/same.png")).arrayBuffer(), await (await fetch(origin + "/same.png")).arrayBuffer());
  assert.equal((await fetch(origin + "/nocors/valid_signed.jpg")).headers.get("access-control-allow-origin"), null);
  assert.equal((await fetch(origin + "/test_ca.pem")).status, 404);
  for (const type of process.env.PROVENANCE_TEST_BROWSER ? [chromium] : [chromium, firefox]) {
    const server = await type.launchServer({ executablePath: process.env.PROVENANCE_TEST_BROWSER });
    const browser = await type.connect(server.wsEndpoint());
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      page.setDefaultTimeout(15000);
      for (const name of resources) await page.route(origin + "/" + name, route =>
        route.fulfill({ path: join(root, name) }));
      await page.goto(origin);
      assert.match(await page.locator("figure").filter({hasText:"valid_signed.png"}).innerText(), /Production: Tampered\s+Test trust: Verified/);
      await page.goto(origin + "/lifecycle");
      await page.click("#blob");
      await page.waitForFunction(() => document.querySelector("#subject").src.startsWith("blob:"));
      await page.locator("#subject").evaluate(img => img.decode());
      await page.click("#revoke");
      assert.ok(await page.evaluate(() => fetch(document.querySelector("#subject").src).then(() => false, () => true)));
      await page.goto(origin + "/load");
      await page.waitForLoadState("networkidle");
      await page.evaluate(async () => {
        const { loadVerifier } = await import("/lib/engine.js");
        window.verifier = await loadVerifier();
      });
      console.log(type.name(), browser.version(), "fixture controls passed");
      for (const id of ["many", "large"]) {
        const memory = process.platform === "win32" ? sample(server.process().pid) : null;
        try {
          if (memory) await once(memory.lines, "line", { signal: AbortSignal.timeout(10000) });
          const result = await page.evaluate(async id => {
            const { fetchPageBlob } = await import("/lib/page_blob.js");
            const { makeLimiter, fetchBytes } = await import("/lib/scan_support.js");
            // Same page instead of IPC; the packaged transport and verifier still run.
            const api = { tabs: {get: async () => ({url: location.href})},
              scripting: { executeScript: async ({func,args}) => [{ frameId: 0, result: await func(...args) }] } };
            const start = performance.now();
            document.getElementById(id).click();
            const images = [...document.images];
            await Promise.all(images.map(img => img.decode()));
            const limit = makeLimiter(2);
            const results = await Promise.all(images.map(img => limit(async () => {
              const { bytes, mediaType } = id === "large"
                ? await fetchPageBlob(api, img.src, { tabId: 1, frameId: 0, pageUrl: location.href })
                : await fetchBytes(img.src);
              if (id === "large" && bytes.length !== 24*1024*1024) throw Error("unexpected blob size");
              return window.verifier.verify(bytes, mediaType).verdict;
            }).catch(err => { if (/queue is full/.test(err.message)) return "overflow"; throw err; })));
            return { visible: images.filter(img => img.getBoundingClientRect().bottom <= innerHeight).length,
              checked: results.filter(r => r === "inconclusive").length, overflow: results.filter(r => r === "overflow").length,
              ms: Math.round(performance.now()-start) };
          }, id);
          assert.equal(result.visible, id === "large" ? 2 : 60);
          assert.equal(result.checked, id === "large" ? 2 : 52);
          assert.equal(result.overflow, id === "large" ? 0 : 8);
          console.log(id, result, memory ? { startMiB: Math.round(memory.values[0]/1048576),
            peakMiB: Math.round(Math.max(...memory.values)/1048576), samples: memory.values.length } : "");
        } finally { memory?.proc.kill(); }
      }
      await page.click("#recover");
      await page.waitForFunction(() => document.images.length === 1 && document.images[0].naturalWidth);
    } finally { await browser.close(); await server.close(); }
  }
} finally { site.closeAllConnections(); site.close(); }
