// Exercise the real message boundary with copied-value storage, permissions,
// tab identities, and abortable requests. No browser or network dependency.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import * as lib from "../extension/lib/scan_support.js";
import { sha256 } from "../extension/lib/digest.js";
import { fetchPageBlob, isPageBlob, BLOB_FALLBACK } from "../extension/lib/page_blob.js";

const event = () => ({ listeners: [], addListener(fn) { this.listeners.push(fn); },
  fire(...args) { return Promise.all(this.listeners.map((fn) => fn(...args))); } });
function storage() {
  const data = {};
  return { data, async get(key) { return structuredClone({ [key]: data[key] }); },
    async set(values) { Object.assign(data, structuredClone(values)); },
    async remove(key) { delete data[key]; } };
}
const local = storage(), session = storage();
const grants = new Set(["https://page.example/*", "https://cdn.example/*"]);
const controls = [], registrations = [];
let blobExecutions = 0, holdBlob = false, finishBlob;
const tab = { id: 7, active: true, url: "https://page.example/article" };
const otherTab = { id: 9, active: true, url: "https://other.example/post" };
let badgeText = "", popups = 0, imageCurrent = true;
const api = {
  runtime: { id: "test-extension", getURL: (p) => `chrome-extension://test-extension/${p}`,
    onInstalled: event(), onStartup: event(), onMessage: event() },
  contextMenus: { create() {}, onClicked: event() },
  storage: { local, session },
  permissions: { async contains({ origins }) { return origins.every((p) => grants.has(p)); },
    onAdded: event(), onRemoved: event() },
  scripting: { async getRegisteredContentScripts() { return structuredClone(registrations); },
    async registerContentScripts(scripts) { registrations.splice(0, registrations.length, ...scripts); },
    async updateContentScripts(scripts) { registrations.splice(0, registrations.length, ...scripts); },
    async unregisterContentScripts() { registrations.length = 0; }, async executeScript(options) {
      if (!options.func) return;
      blobExecutions++;
      if (options.args.length === 3) return [{ frameId: 0, result: true }];
      if (holdBlob) await new Promise(resolve => { finishBlob = resolve; });
      return [{ frameId: 0, result: { base64: "AQ==", size: 1, mediaType: "image/png",
        retrievedAt: "2026-09-27T00:00:00.000Z", documentToken: "blob-document-1" } }];
    } },
  tabs: { async get(id) { assert.ok([tab.id, otherTab.id].includes(id)); return { ...(id === tab.id ? tab : otherTab) }; }, async query() { return [{ ...tab }]; },
    async sendMessage(id, message) {
      controls.push({ id, ...message });
      if (message.type === "pl-scan-current") return { current: imageCurrent };
    }, onRemoved: event(), onUpdated: event() },
  action: { async setBadgeText({ text }) { badgeText = text; }, async setBadgeBackgroundColor() {}, async openPopup() { popups++; } },
};
let bytes = 1, fetches = 0, hold = false, aborted = 0, failFetch = false, hashes = 0;
const source = readFileSync(new URL("../extension/background.js", import.meta.url), "utf8");
// Only this isolated policy test substitutes dependencies. The installed-worker
// regression exercises the unmodified module graph and real browser APIs.
const imports = ['import * as scanSupport from "./lib/scan_support.js";',
  'import { sha256 } from "./lib/digest.js";',
  'import { loadVerifier } from "./lib/engine.js";',
  'import { fetchPageBlob, isPageBlob, BLOB_FALLBACK } from "./lib/page_blob.js";'];
for (const line of imports) assert.ok(source.includes(line));
assert.doesNotMatch(source, /\bimport\s*\(/);
function loadWorker() {
  for (const group of Object.values(api)) {
    for (const event of Object.values(group)) if (event?.listeners) event.listeners.length = 0;
  }
  vm.runInNewContext(imports.reduce((code, line) => code.replace(line, ""), source), {
    chrome: api, URL, AbortController, console, crypto, fetchPageBlob, isPageBlob, BLOB_FALLBACK,
    sha256(input) { hashes++; return sha256(input); },
    scanSupport: { ...lib, fetchBytes: (url, options) => lib.fetchBytes(url, { ...options,
      fetchImpl: async (_url, { signal }) => {
        fetches++;
        if (failFetch) throw new TypeError("Failed to fetch");
        if (hold) return new Promise((_, reject) => signal.addEventListener("abort", () => {
          aborted++; reject(signal.reason);
        }, { once: true }));
        await new Promise((resolve) => setTimeout(resolve, 5));
        return new Response(new Uint8Array([bytes]));
      } }) },
    loadVerifier: async () => ({ identity: { wasm_sha256: "engine" }, anchors: { sha256: "anchors" },
      checks: { c2pa: "enabled" }, verify: (input) => ({
      verdict: input[0] === 1 ? "verified" : "inconclusive", phrase: "computed test phrase", findings: [],
    }) }),
    fetch: async () => new Response("-----BEGIN CERTIFICATE-----"),
  });
}
loadWorker();
const sender = { id: api.runtime.id, tab: { ...tab }, frameId: 0, documentId: "doc-1", url: tab.url };
const popup = { id: api.runtime.id, url: api.runtime.getURL("popup/popup.html") };
const send = (message, from = sender) => new Promise((resolve) => {
  assert.equal(api.runtime.onMessage.listeners[0](message, from, resolve), true);
});
const start = (token = "token-1") => send({ type: "pl-scan-start", token });
const verify = (url = "https://cdn.example/image", generation = 1, token = "token-1") =>
  send({ type: "pl-verify", url, generation, token });
const enable = (enabled) => send({ type: "pl-set-scan", site: "https://page.example/*", enabled }, popup);

await api.runtime.onStartup.fire();
assert.equal(registrations.length, 0, "CDN/page host grants alone never authorize scanning");
assert.equal((await start()).stopped, true);
assert.equal((await enable(true)).enabled, true);
assert.deepEqual(Array.from(registrations[0].matches), ["https://page.example/*"]);
assert.equal((await start()).enabled, true);
const pair = await Promise.all([verify(), verify()]);
assert.equal(fetches, 1, "same document/source generation shares only the pending fetch");
assert.ok(pair.every((result) => result.pill.text === "VER"));
bytes = 0;
assert.equal((await verify()).pill.text, "INC", "completed URL reports are never reused");
const different = await Promise.all([verify("https://cdn.example/a"), verify("https://cdn.example/b")]);
assert.ok(different.every((result) => result.pill.kind === "tier"), "concurrent URLs cannot lose results through copied storage writes");
assert.equal(session.data.verdictCache, undefined);
assert.equal((await send({ type: "pl-verify", url: "https://cdn.example/image", generation: 1, token: "token-1" },
  { ...sender, frameId: 1 })).stopped, true);
assert.equal((await send({ type: "pl-set-scan", site: "https://cdn.example/*", enabled: true })).stopped, true);
assert.equal((await send({ type: "pl-verify", url: "https://cdn.example/image", generation: 1, token: "token-1" },
  { ...sender, documentId: "old-doc" })).stopped, true);
const denied = await verify("https://ungranted.example/a");
assert.equal(denied.entry.needsHostAccess, true);
assert.equal(denied.pill.kind, "not-examined");
assert.equal((await verify("data:image/png;base64,AA")).pill.kind, "not-examined");

assert.equal(hashes, 0, "passive thumbnails do not need a digest");
const shown = await send({ type: "pl-show", url: "https://cdn.example/image", generation: 2, token: "token-1" });
assert.equal(shown.pill.text, "INC");
assert.equal(session.data.lastResult.evidenceScope, "fetched-file");
assert.ok(session.data.lastResult.retrievedAt);
assert.equal(session.data.lastResult.asset?.byte_length, 1, "selected observation needs exact byte count");
assert.equal(session.data.lastResult.asset.sha256, "6e340b9cffb37a989ca544e6bb780a2c78901d3fb33738768511a30617afa01d");
assert.equal(shown.entry.asset, undefined, "content scripts never receive the asset digest");
assert.equal(hashes, 1);
assert.deepEqual(session.data.lastResult.asset.mime_hint, { value: null, source: "none" });
assert.equal(session.data.lastResult.engine.wasm_sha256, "engine");
assert.equal(session.data.lastResult.trust_anchors.sha256, "anchors");
hold = true;
const before = fetches;
// A single budget across two tabs. Keep both active reads blocked until revocation.
const second = { ...sender, tab: { ...otherTab, url: tab.url }, documentId: "doc-2" };
const previousUrl = otherTab.url;
otherTab.url = tab.url;
assert.equal((await send({ type: "pl-scan-start", token: "second" }, second)).enabled, true);
const overflow = [];
const pending = Array.from({ length: 60 }, (_, i) =>
  send({ type: "pl-verify", url: "https://cdn.example/slow-" + i, generation: i,
    token: i % 2 ? "second" : "token-1" }, i % 2 ? second : sender)
    .then(result => { if (!result.stopped) overflow.push(result); return result; }));
for (let i = 0; i < 100 && overflow.length < 8; i++) await new Promise((resolve) => setTimeout(resolve, 5));
assert.equal(fetches, before + 2);
assert.equal(overflow.length, 8, "2 running + 50 queued; eight requests must be refused");
assert.ok(overflow.every(r => r.pill.kind === "not-examined" && /queue is full/.test(r.pill.title)));
grants.delete("https://page.example/*");
await api.permissions.onRemoved.fire();
assert.equal((await Promise.all(pending)).filter(r => r.stopped).length, 52);
otherTab.url = previousUrl;
assert.equal(aborted, 2);
assert.equal(fetches, before + 2, "revoked queued work never fetches");
assert.equal(session.data.lastResult, undefined);
assert.equal(registrations.length, 0);
assert.ok(controls.some((message) => message.enabled === false));
grants.add("https://page.example/*");
await api.permissions.onAdded.fire();
assert.equal(registrations.length, 0, "a later file-host grant cannot restore revoked scanning consent");
hold = false;
await enable(true); await start("token-2");
assert.equal((await verify("https://cdn.example/recovery", 1, "token-2")).pill.kind, "tier");
await enable(false);
assert.equal((await verify("https://cdn.example/recovery", 2, "token-2")).stopped, true);
assert.ok(grants.has("https://page.example/*"), "stopping scanning leaves file access independent");
await Promise.all([enable(true), api.permissions.onAdded.fire(), enable(false)]);
assert.equal(local.data.scanEnabledSites.length, 0, "registration reconciliation cannot overwrite the latest consent write");
assert.equal(registrations.length, 0);
failFetch = true;
const [explicitFailure] = await api.contextMenus.onClicked.fire({
  menuItemId: "provenance-lens-verify", srcUrl: "https://ungranted.example/image" }, tab);
assert.equal(explicitFailure.needsHostAccess, true, "explicit file checks retain the host-grant affordance");
assert.equal(explicitFailure.error, "Failed to fetch", "the real fetch error is preserved");
const [grantedFailure] = await api.contextMenus.onClicked.fire({
  menuItemId: "provenance-lens-verify", srcUrl: "https://cdn.example/image" }, tab);
assert.equal(grantedFailure.needsHostAccess, false, "network errors with access do not ask for another grant");
// Blob transport uses the same validated scan sender and consent gate; never
// accepts a caller-supplied tab to read. The helper itself has boundary tests.
failFetch = false;
const blobUrl = "blob:https://page.example/image";
blobExecutions = 0;
const forged = await send({ type: "pl-reverify", url: blobUrl,
  pageContext: { tabId: 7, frameId: 0, pageUrl: tab.url } }, popup);
assert.equal(forged.notFetched, true); assert.equal(blobExecutions, 0);
await enable(true); await start("blob-scan");
const httpBefore = fetches;
const blobScan = await verify(blobUrl, 1, "blob-scan");
assert.equal(blobScan.pill.text, "VER");
assert.equal(blobScan.entry.report, undefined);
assert.equal(blobScan.entry.evidenceScope, "page-local-blob");
assert.equal(blobScan.entry.pageContext, undefined);
assert.equal(blobScan.entry.srcUrl, undefined);
assert.equal(blobExecutions, 2); assert.equal(fetches, httpBefore);
assert.equal((await verify("blob:https://other.example/id", 1, "blob-scan")).entry.notFetched, true);
assert.equal(blobExecutions, 2, "a foreign-origin blob never reaches page injection");
await enable(false);
assert.equal((await verify(blobUrl, 2, "blob-scan")).stopped, true);
const menu = { menuItemId: "provenance-lens-verify", srcUrl: blobUrl, pageUrl: tab.url, frameId: 0 };
await api.contextMenus.onClicked.fire(menu, tab);
assert.equal(session.data.lastResult.report.verdict, "verified", "explicit selection remains independent of automatic scanning");
assert.deepEqual(session.data.lastResult.asset.mime_hint, { value: "image/png", source: "blob-type" });
assert.equal(session.data.lastResult.asset.sha256, await sha256(new Uint8Array([1])));
assert.equal(session.data.lastResult.bytes, undefined);
assert.equal((await send({ type: "pl-reverify", observationId: session.data.lastResult.observationId }, popup)).report.verdict, "verified");
await api.contextMenus.onClicked.fire({ ...menu, frameId: 2 }, tab);
assert.equal(session.data.lastResult.notFetched, true, "unsupported frames offer a fallback, not a verdict");
for (const cancel of [() => api.tabs.onUpdated.fire(tab.id, { status: "loading" }), () => api.permissions.onRemoved.fire()]) {
  session.data.lastResult = { srcUrl: "keep-this-result" };
  holdBlob = true; finishBlob = undefined;
  const pendingBlob = api.contextMenus.onClicked.fire(menu, tab);
  for (let i = 0; i < 100 && !finishBlob; i++) await new Promise(resolve => setTimeout(resolve, 5));
  assert.ok(finishBlob); await cancel(); finishBlob(); await pendingBlob;
  assert.equal(session.data.lastResult.srcUrl, "keep-this-result", "cancelled blob must not publish stale results");
  holdBlob = false;
}
const click = (srcUrl, from = tab) => api.contextMenus.onClicked.fire({
  ...menu, srcUrl, pageUrl: from.url,
}, from);
const waitFor = async predicate => {
  for (let i = 0; i < 100 && !predicate(); i++) await new Promise(resolve => setTimeout(resolve, 5));
  assert.ok(predicate(), "timed out waiting for deferred selection");
};
const retry = () => send({ type: "pl-reverify", observationId: session.data.lastResult?.observationId }, popup);
const show = (url, token) => send({ type: "pl-show", url, token, generation: 3 });
const newer = "https://cdn.example/new";
const openBefore = popups;
holdBlob = true; finishBlob = undefined;
const slow = click(blobUrl);
await waitFor(() => finishBlob);
bytes = 0;
await click(newer, otherTab);
finishBlob(); await slow; holdBlob = false;
assert.equal(session.data.lastResult.srcUrl, newer, "delayed blob cannot replace newer HTTP selection");
assert.equal(badgeText, "INC"); assert.equal(popups, openBefore + 1);
for (const url of [newer, blobUrl]) {
  await enable(true); await start("retry-owner");
  await show(url, "retry-owner");
  const owner = session.data.lastResult.owner;
  assert.ok(owner);
  const beforeRetry = session.data.lastResult.observationId;
  assert.ok((await retry()).retrievedAt);
  assert.notEqual(session.data.lastResult.observationId, beforeRetry);
  assert.deepEqual(session.data.lastResult.owner, owner, "retry must retain scan ownership");
  await enable(false);
  assert.equal(session.data.lastResult, undefined, "stopping scanning clears a retried scan");
  assert.equal(badgeText, "");
}
// Newer selection must win even if an older write is already in storage.
const save = session.set;
let releaseWrite;
session.set = async values => {
  if (values.lastResult?.srcUrl === blobUrl) await new Promise(resolve => { releaseWrite = resolve; });
  await save(values);
};
const beforeWrite = popups;
const olderWrite = click(blobUrl);
await waitFor(() => releaseWrite);
const newerWrite = click(newer, otherTab);
releaseWrite();
await Promise.all([olderWrite, newerWrite]);
session.set = save;
assert.equal(session.data.lastResult.srcUrl, newer);
assert.equal(popups, beforeWrite + 1);
assert.equal(badgeText, "INC");
await api.tabs.onRemoved.fire(tab.id);
assert.equal(session.data.lastResult.srcUrl, newer, "closing A leaves B intact");
const previous = session.data.lastResult.observationId;
bytes = 1;
await click(newer, otherTab);
assert.equal(badgeText, "VER", "a new selection of the same URL sees new bytes");
assert.equal((await send({ type: "pl-reverify", observationId: previous }, popup)).notFetched, true);
assert.equal(badgeText, "VER");
await api.tabs.onRemoved.fire(otherTab.id);
assert.equal(session.data.lastResult, undefined);

for (const url of [newer, blobUrl]) {
  await enable(true); await start("session");
  await show(url, "session");
  const reads = fetches + blobExecutions;
  imageCurrent = false;
  assert.equal((await retry()).notFetched, true);
  imageCurrent = true;
  assert.equal(fetches + blobExecutions, reads, "changed image is never retried");
  assert.equal(session.data.lastResult, undefined);
  await show(url, "session");
  tab.active = false;
  assert.equal((await retry()).notFetched, true);
  tab.active = true;
  await show(url, "session");
  const beforeRestart = fetches + blobExecutions;
  loadWorker();
  assert.equal((await retry()).notFetched, true);
  assert.equal(fetches + blobExecutions, beforeRestart, "restart must not synthesize a lost scan session");
  assert.equal(session.data.lastResult, undefined);
  await start("fresh");
  await show(url, "fresh");
  const count = fetches;
  hold = true; holdBlob = true; finishBlob = undefined;
  const inFlight = retry();
  await waitFor(() => finishBlob || fetches > count);
  await api.permissions.onRemoved.fire({ origins: ["https://page.example/*"] });
  finishBlob?.();
  await inFlight;
  hold = false; holdBlob = false;
  assert.equal(session.data.lastResult, undefined, "revocation cancels the retry");
  assert.equal(badgeText, "");
}
await click(blobUrl);
assert.equal(session.data.lastResult.pageContext.pageUrl, undefined);
await api.tabs.onUpdated.fire(tab.id, { status: "loading" });
assert.equal(session.data.lastResult, undefined, "reload must retire blob retry data");
await click(newer, otherTab);
await enable(false);
assert.equal(session.data.lastResult.srcUrl, newer, "scan stop preserves independent checks");
await api.permissions.onRemoved.fire({ origins: ["*://*.page.example/*"] });
assert.equal(session.data.lastResult.srcUrl, newer, "unrelated wildcard revocation preserves an explicit check");
await api.permissions.onRemoved.fire({ origins: ["*://cdn.example/*"] });
assert.equal(session.data.lastResult, undefined);
assert.equal(badgeText, "");
console.log("background tests: consent, selection ordering, delayed writes, scan-owned retries, worker restart and recovery passed");
