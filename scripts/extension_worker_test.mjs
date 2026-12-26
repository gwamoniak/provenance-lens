// Install the real extension in a disposable Chromium/Brave profile. No import,
// messaging, verifier or browser-API substitutes. Production anchors stay intact.
// Usage: node scripts/extension_worker_test.mjs <wasm-pkg> [extension-directory]
// Optional: PROVENANCE_TEST_BROWSER=<Brave executable>.
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { resolve, join, relative, sep } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const source = resolve(process.argv[3] || "extension"), pkg = resolve(process.argv[2] || "target/ci-wasm");
mkdirSync("target", { recursive: true });
const stage = mkdtempSync(resolve("target/worker-test-")), extension = join(stage, "extension");
cpSync(source, extension, { recursive: true, filter: (path) => relative(source, path).split(sep)[0] !== "pkg" });
cpSync(pkg, join(extension, "pkg"), { recursive: true });
const image = readFileSync("crates/provenance-core/tests/vectors/stripped.png");
const signed = readFileSync("crates/provenance-core/tests/vectors/valid_signed.png");
const jpeg = readFileSync("crates/provenance-core/tests/vectors/valid_signed.jpg");
let networkReads = 0;
let releaseSlow;
const server = createServer((req, res) => {
  networkReads++;
  res.setHeader("cache-control", "no-store");
  // Public fixture permits explicit verification before a host grant.
  res.setHeader("access-control-allow-origin", "*");
  if (req.url === "/") {
    res.writeHead(200, { "content-type": "text/html" });
    res.end('<!doctype html><img src="/plain.png" width="128" height="128" alt="test image">');
  } else if (req.url.startsWith("/signed.jpg")) {
    res.writeHead(200, { "content-type": "image/jpeg; charset=binary" }); res.end(jpeg);
  } else if (req.url === "/slow.png") {
    releaseSlow = () => { res.writeHead(200, { "content-type": "image/png" }); res.end(signed); };
  } else { res.writeHead(200, { "content-type": "image/png" }); res.end(req.url === "/signed.png" ? signed : image); }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
let context;
try {
  context = await chromium.launchPersistentContext(join(stage, "profile"), {
    headless: true, channel: "chromium",
    ...(process.env.PROVENANCE_TEST_BROWSER ? { executablePath: process.env.PROVENANCE_TEST_BROWSER } : {}),
    args: ["--enable-unsafe-extension-debugging",
      `--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
  });
  const worker = context.serviceWorkers()[0] || await context.waitForEvent("serviceworker", { timeout: 15_000 });
  // WHATWG URL.origin is "null" for chrome-extension: URLs in Node.
  const base = `chrome-extension://${new URL(worker.url()).host}`;
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const cdp = await context.browser().newBrowserCDPSession();
  const pageCdp = await context.newCDPSession(page);
  const versions = new Map();
  pageCdp.on("ServiceWorker.workerVersionUpdated", ({ versions: updates }) => {
    for (const version of updates) versions.set(version.versionId, version);
  });
  await pageCdp.send("ServiceWorker.enable");
  const tabs = await cdp.send("Target.getTargets", { filter: [{ type: "tab" }] });
  const targetInfo = tabs.targetInfos.find((t) => t.url === page.url());
  assert.ok(targetInfo, "fixture tab must exist");
  await cdp.send("Extensions.triggerAction", { id: new URL(worker.url()).host, targetId: targetInfo.targetId });
  let popupTarget;
  for (let attempt = 0; attempt < 100 && !popupTarget; attempt++) {
    const { targetInfos } = await cdp.send("Target.getTargets");
    popupTarget = targetInfos.find((t) => t.url === `${base}/popup/popup.html`);
    if (!popupTarget) await new Promise((done) => setTimeout(done, 50));
  }
  assert.ok(popupTarget, "toolbar action must open the actual popup");
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId: popupTarget.targetId });
  let sequence = 0;
  const evaluate = (expression) => new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => { cdp.off("Target.receivedMessageFromTarget", receive); reject(new Error("popup evaluation timed out")); }, 15_000);
    function receive(event) {
      if (event.sessionId !== sessionId) return;
      const response = JSON.parse(event.message);
      if (response.id !== id) return;
      clearTimeout(timer); cdp.off("Target.receivedMessageFromTarget", receive);
      if (response.error || response.result?.exceptionDetails) reject(new Error(JSON.stringify(response)));
      else resolve(response.result.result.value);
    }
    cdp.on("Target.receivedMessageFromTarget", receive);
    cdp.send("Target.sendMessageToTarget", { sessionId, message: JSON.stringify({ id, method: "Runtime.evaluate",
      params: { expression, awaitPromise: true, returnByValue: true, userGesture: true } }) }).catch((error) => {
      clearTimeout(timer); cdp.off("Target.receivedMessageFromTarget", receive); reject(error);
    });
  });
  const url = `http://127.0.0.1:${server.address().port}/plain.png?private=hidden`;
  const pageUrl = page.url();
  const tabId = await evaluate(`chrome.tabs.query({}).then(tabs => tabs.find(t => t.url === ${JSON.stringify(pageUrl)}).id)`);
  // Seed the selection normally supplied by the browser's native menu.
  const selectImage = async (srcUrl, owner) => {
    const observationId = crypto.randomUUID();
    const pageContext = srcUrl.startsWith("blob:") ? { tabId, frameId: 0, pageUrl } : undefined;
    await evaluate(`chrome.storage.session.set(${JSON.stringify({ lastResult: { observationId,
      srcUrl, tabId, pageContext, owner } })})`);
    return observationId;
  };
  const verify = observationId => evaluate(`chrome.runtime.sendMessage(${JSON.stringify({ type: "pl-reverify", observationId })})`);
  const last = () => evaluate('chrome.storage.session.get("lastResult").then(s => s.lastResult)');
  const result = await verify(await selectImage(url));
  assert.equal(result.error, undefined, JSON.stringify(result));
  assert.equal(result.report?.verdict, "inconclusive");
  assert.equal(result.anchorsLoaded, true);
  assert.ok(result.retrievedAt);
  assert.equal(await evaluate('document.querySelector("#report-url").textContent'), new URL(url).origin);
  assert.equal(await evaluate('document.body.textContent.includes("private=hidden")'), false);
  async function startSlowRetry() {
    releaseSlow = undefined;
    const id = await selectImage(new URL("/slow.png", pageUrl).href);
    await evaluate('globalThis.pendingRetry = document.getElementById("verify-again").onclick(); true');
    for (let i = 0; i < 100 && !releaseSlow; i++) await new Promise(done => setTimeout(done, 25));
    assert.ok(releaseSlow, "popup must start a real HTTP retry");
    return id;
  }
  const slowId = await startSlowRetry();
  const winner = await verify(await selectImage(url));
  assert.equal(winner.report.verdict, "inconclusive");
  const winnerId = (await last()).observationId;
  assert.notEqual(winnerId, slowId);
  releaseSlow();
  await evaluate("globalThis.pendingRetry");
  assert.equal((await verify(slowId)).notFetched, true, "an old observation cannot retry the current selection");
  assert.equal((await last()).observationId, winnerId);
  assert.equal(await evaluate('document.getElementById("report-phrase").classList.contains("inconclusive")'), true);
  assert.equal(await evaluate('chrome.action.getBadgeText({})'), "INC");
  const untrusted = await verify(await selectImage(new URL("/signed.png", pageUrl).href));
  assert.equal(untrusted.error, undefined, JSON.stringify(untrusted));
  assert.equal(untrusted.report?.verdict, "tampered", "production anchors must not trust the synthetic test signer");
  assert.equal(untrusted.report.credentials, undefined);
  const makeBlob = async (path = "/plain.png", oversize = false) => page.evaluate(async ({ path, oversize }) => {
    const bytes = oversize ? new Uint8Array(25 * 1024 * 1024 + 1) : await (await fetch(path)).arrayBuffer();
    const url = URL.createObjectURL(new Blob([bytes], { type: path.endsWith(".jpg") ? "image/jpeg" : "image/png" }));
    document.querySelector("img").src = url;
    return url;
  }, { path, oversize });
  const plainBlob = await makeBlob();
  const firstId = await selectImage(plainBlob);
  const networkBefore = networkReads;
  const blobResult = await verify(firstId);
  assert.equal(blobResult.error, undefined, JSON.stringify(blobResult));
  assert.deepEqual(blobResult.report, result.report, "same encoded bytes must produce the same report through blob transport");
  assert.equal(blobResult.evidenceScope, "page-local-blob");
  assert.ok((await last()).pageContext.documentToken);
  assert.equal((await last()).pageContext.pageUrl, undefined);
  assert.equal(await evaluate('document.body.textContent.includes("blob:")'), false);
  assert.equal(networkReads, networkBefore, "reading a blob must not upload or refetch an HTTP image");
  assert.equal((await verify((await last()).observationId)).report.verdict, "inconclusive", "Verify again retains original document binding");
  const signedBlob = await makeBlob("/signed.png");
  assert.deepEqual((await verify(await selectImage(signedBlob))).report, untrusted.report, "blob path must preserve signed credential bytes");
  await page.evaluate(url => URL.revokeObjectURL(url), signedBlob);
  const revoked = await verify((await last()).observationId);
  assert.equal(revoked.notFetched, true); assert.equal(revoked.report, undefined);
  assert.match(revoked.error, /Download the original image/);
  assert.equal(await evaluate('getComputedStyle(document.getElementById("grant-image-host")).display'), "none");
  assert.equal(await evaluate('document.getElementById("compare").hasAttribute("href")'), false);
  const oversized = await makeBlob("/plain.png", true);
  assert.match((await verify(await selectImage(oversized))).error, /25 MiB/);
  const recovery = await makeBlob();
  assert.equal((await verify(await selectImage(recovery))).report.verdict, "inconclusive");
  const oldId = (await last()).observationId;
  await page.reload();
  const stale = await verify(oldId);
  assert.equal(stale.notFetched, true); assert.equal(stale.report, undefined);
  assert.equal(await last(), undefined, "reload must retire blob retry data");
  const enabled = await evaluate('chrome.runtime.sendMessage({ type: "pl-set-scan", site: "http://127.0.0.1/*", enabled: true })');
  assert.deepEqual(enabled, { error: "site access is required", stopped: true }, "scanning must still require host consent");
  const scanning = await evaluate('chrome.runtime.sendMessage({ type: "pl-set-scan", site: "http://127.0.0.1/*", enabled: false })');
  assert.deepEqual(scanning, { enabled: false });
  const version = [...versions.values()].find((v) => v.scriptURL === worker.url() && v.runningStatus === "running");
  assert.ok(version, "installed worker must be running before restart test");
  const interruptedId = await startSlowRetry();
  await pageCdp.send("ServiceWorker.stopWorker", { versionId: version.versionId });
  for (let attempt = 0; attempt < 100 && versions.get(version.versionId)?.runningStatus !== "stopped"; attempt++)
    await new Promise((done) => setTimeout(done, 50));
  assert.equal(versions.get(version.versionId)?.runningStatus, "stopped", "worker must really stop before recovery is tested");
  releaseSlow();
  await evaluate("globalThis.pendingRetry");
  assert.equal((await last()).observationId, interruptedId, "interrupted check must not publish a result");
  assert.match(await evaluate('document.getElementById("error-message").textContent'), /interrupted/);
  const previousScan = await selectImage(url, { tabId, token: "expired", generation: 1 });
  const beforeRetry = networkReads;
  const expired = await verify(previousScan);
  assert.equal(expired.notFetched, true);
  assert.equal(networkReads, beforeRetry, "worker restart must not detach a retry from the original scan");
  const restarted = await verify(await selectImage(url));
  assert.equal(restarted.error, undefined, JSON.stringify(restarted));
  assert.equal(restarted.report?.verdict, "inconclusive");
  assert.ok(restarted.retrievedAt);
  assert.notEqual(restarted.retrievedAt, result.retrievedAt, "restart must fetch and examine again");
  // Use the popup link last: the new foreground tab dismisses the toolbar popup.
  const http = await verify(await selectImage(new URL("/signed.jpg?private=hidden", pageUrl).href));
  if (process.argv[3]) {
    const metadata = JSON.parse(readFileSync(join(extension, "build-evidence.json")));
    assert.equal(http.engine.wasm_sha256, metadata.wasm.sha256);
    assert.equal(http.engine.c2pa_version, metadata.engine.c2pa);
    assert.equal(http.trust_anchors.sha256, metadata.anchors.sha256);
    assert.equal(metadata.anchors.reviewed_content, true);
  }
  assert.equal(http.asset.sha256, createHash("sha256").update(jpeg).digest("hex"));
  assert.deepEqual(http.asset.mime_hint, { value: "image/jpeg", source: "http-content-type" });
  const jpegUrl = await makeBlob("/signed.jpg");
  const blob = await verify(await selectImage(jpegUrl));
  assert.equal(blob.asset.sha256, http.asset.sha256);
  assert.equal(blob.asset.mime_hint.source, "blob-type");
  assert.deepEqual(blob.report, http.report);
  const selected = await last();
  const link = await evaluate('document.getElementById("compare").href');
  assert.equal(link, base + "/inspect/inspect.html#" + selected.observationId);
  const beforeCompare = networkReads;
  const opened = context.waitForEvent("page", { timeout: 10_000 });
  await evaluate('setTimeout(() => document.getElementById("compare").click(), 50); true');
  const inspector = await opened;
  inspector.setDefaultTimeout(10_000);
  await inspector.waitForURL(link);
  await inspector.waitForFunction(() => document.querySelector("#status").textContent.startsWith("Ready."));
  await context.setOffline(true);
  assert.match(await inspector.locator("#results").innerText(), /Page-local preview/);
  assert.ok(!(await inspector.locator("body").textContent()).includes(jpegUrl));
  await inspector.locator("#files").setInputFiles({ name: "original.jpg", mimeType: "image/jpeg", buffer: jpeg });
  await inspector.locator("#comparison").waitFor();
  assert.match(await inspector.locator("#changes").textContent(), /Same bytes/);
  const receipt = JSON.parse(await inspector.locator("#results pre").textContent());
  assert.equal(receipt.asset.sha256, http.asset.sha256);
  assert.deepEqual(receipt.report, http.report);
  assert.deepEqual(receipt.engine, http.engine);
  assert.deepEqual(receipt.trust_anchors, http.trust_anchors);
  assert.equal(JSON.parse(await inspector.locator("#preview").textContent()).same_report, true);
  assert.equal(networkReads, beforeCompare, "comparison must never refetch A");
  await inspector.evaluate(() => chrome.storage.session.remove("lastResult"));
  await inspector.waitForFunction(() => document.querySelector("#status").textContent.includes("expired"));
  assert.equal(await inspector.locator("#results article").count(), 0);
  assert.equal(await inspector.locator("#preview").textContent(), "");
  assert.equal(new URL(inspector.url()).hash, "");
  console.log("Installed comparison: HTTP, page-local and local JPEG match; expiry cleared both observations.");
  console.log(`${context.browser().version()}: installed extension, blob exact-report parity/no-network/revocation/bounds/document binding, scan consent gate and worker restart passed`);
} finally {
  await context?.close();
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
}
