// Chrome MV3 worker / Firefox event page: listeners register synchronously.
import { loadVerifier } from "./lib/engine.js";
import { sha256 } from "./lib/digest.js";
import * as scanSupport from "./lib/scan_support.js";
import { fetchPageBlob, isPageBlob, BLOB_FALLBACK } from "./lib/page_blob.js";

const api = typeof browser !== "undefined" ? browser : chrome;
const MENU_ID = "provenance-lens-verify";
const SCAN_SCRIPT_ID = "provenance-lens-scan";
const SCAN_SITES = "scanEnabledSites";
const documents = new Map(); // current top-level documents, never reports
let nextSelection = 0, latestSelection = 0;
let publication = Promise.resolve();
const explicitJobs = new Set();
let policyRevision = 0;
let policyChanging = false;
let syncQueue = Promise.resolve();

const service = { lib: scanSupport, limit: scanSupport.makeLimiter(2, 50), pending: scanSupport.makeInFlight() };
async function examineUrl(srcUrl, signal, pageContext, selected) {
  const blob = typeof srcUrl === "string" && srcUrl.startsWith("blob:");
  const entry = { srcUrl, at: new Date().toISOString(), evidenceScope: blob ? "page-local-blob" : "fetched-file" };
  try {
    const { lib } = service;
    if (!blob && !lib.sitePattern(srcUrl)) {
      entry.notFetched = true;
      delete entry.srcUrl;
      throw new Error(`This image address is unsupported; not examined. ${BLOB_FALLBACK}`);
    }
    let mod;
    try { mod = await loadVerifier(); }
    catch (err) { throw new Error(`verification engine or trust bundle could not start: ${err?.message || err}; not examined`); }
    let fetched;
    try { fetched = blob ? await fetchPageBlob(api, srcUrl, pageContext, signal) : await lib.fetchBytes(srcUrl, { signal }); }
    catch (err) {
      entry.notFetched = true;
      if (blob) throw new Error(`Page-local image not examined. ${err?.message || err}. ${BLOB_FALLBACK}`);
      // Explicit right-click checks can fail before a CDN grant exists.
      // Offer access without replacing the actual network/limit error.
      entry.needsHostAccess = !signal?.aborted
        && !await api.permissions.contains({ origins: [lib.sitePattern(srcUrl)] });
      throw err;
    }
    if (signal?.aborted) throw signal.reason;
    entry.retrievedAt = fetched.retrievedAt;
    if (blob) entry.pageContext = { tabId: pageContext.tabId, frameId: 0, documentToken: fetched.pageContext.documentToken };
    entry.anchorsLoaded = true;
    const mime = fetched.mediaType || undefined;
    if (selected) {
      entry.asset = { byte_length: fetched.bytes.byteLength, sha256: await sha256(fetched.bytes),
        mime_hint: { value: mime ?? null, source: !mime ? "none" : blob ? "blob-type" : "http-content-type" } };
      if (signal?.aborted) throw signal.reason;
      entry.engine = mod.identity;
      entry.trust_anchors = mod.anchors;
      entry.enabled_checks = mod.checks;
    }
    entry.report = mod.verify(fetched.bytes, mime);
  } catch (err) {
    entry.error = String(err?.message || err).replace(/(?:blob:)?https?:\/\/[^\s]+/gi, "[private address]");
    if (blob && !entry.pageContext) delete entry.srcUrl;
  }
  return entry;
}
// Reserve order at the user action, before async authorization. A rejected
// sender must never supersede a legitimate selection.
function select(order) {
  latestSelection = Math.max(latestSelection, order);
  return order === latestSelection;
}
function serialize(action) {
  const result = publication.then(action);
  publication = result.catch(() => {});
  return result;
}
async function clearMatching(matches) {
  const { lastResult } = await api.storage.session.get("lastResult");
  if (!lastResult || !matches(lastResult)) return;
  await api.storage.session.remove("lastResult");
  await api.action.setBadgeText({ text: "" });
}
function showEntry(entry, order, signal) {
  const current = () => order === latestSelection && !signal?.aborted;
  return serialize(async () => {
    if (!current()) return false;
    const observationId = crypto.randomUUID();
    const undo = () => clearMatching(row => row.observationId === observationId);
    const badge = service.lib.actionBadge(entry);
    await api.storage.session.set({ lastResult: { ...entry, observationId } });
    if (!current()) { await undo(); return false; }
    await api.action.setBadgeBackgroundColor({ color: badge.color });
    if (!current()) { await undo(); return false; }
    await api.action.setBadgeText({ text: badge.text });
    if (!current()) { await undo(); return false; }
    try { await api.action.openPopup(); } catch { /* toolbar click is the fallback */ }
    return current();
  });
}
async function verifyImage(url, pageContext, tabId, order) {
  const { limit } = service;
  if (!select(order)) return { superseded: true };
  const job = { tabId, site: service.lib.sitePattern(pageContext?.pageUrl || url), controller: new AbortController() };
  explicitJobs.add(job);
  const { signal } = job.controller;
  try {
    const entry = await limit(() => examineUrl(url, signal, pageContext, true), signal)
      .catch((err) => ({ notFetched: true, error: String(err?.message || err) }));
    if (signal.aborted) return { notFetched: true, error: `Page changed. Image not examined. ${BLOB_FALLBACK}` };
    if (!await showEntry({ ...entry, tabId }, order, signal)) return { superseded: true };
    return entry;
  } finally { explicitJobs.delete(job); }
}
function stopDocument(tabId) {
  documents.get(tabId)?.controller.abort(new Error("page scanning stopped; not examined"));
  documents.delete(tabId);
}
function retireTab(tabId) {
  for (const job of explicitJobs) if (job.tabId === tabId) job.controller.abort();
  stopDocument(tabId);
  return serialize(() => clearMatching(row => row.tabId === tabId || row.owner?.tabId === tabId
    || row.pageContext?.tabId === tabId));
}
async function enabledFor(url) {
  const { lib } = service;
  const pattern = lib.sitePattern(url);
  if (!pattern || policyChanging) return false;
  const { [SCAN_SITES]: sites = [] } = await api.storage.local.get(SCAN_SITES);
  return sites.includes(pattern) && await api.permissions.contains({ origins: [pattern] }) && !policyChanging;
}
// Consent is explicit and separate from host grants. Serialized reconciliation
// prevents an older permission snapshot from re-registering a revoked site.
function invalidatePolicy() {
  const revision = ++policyRevision;
  policyChanging = true;
  for (const tabId of documents.keys()) stopDocument(tabId);
  // Clear existing page UI even while an earlier registration call is pending.
  api.tabs.query({}).then((tabs) => {
    if (revision !== policyRevision || !policyChanging) return;
    return Promise.all(tabs.map((tab) => api.tabs.sendMessage(tab.id,
      { type: "pl-scan-control", enabled: false }).catch(() => {})));
  }).catch(() => {});
  return revision;
}
function syncScanRegistration() {
  const revision = invalidatePolicy();
  syncQueue = syncQueue.catch(() => {}).then(async () => {
    const { lib } = service;
    const tabs = await api.tabs.query({});
    await Promise.all(tabs.map((tab) => api.tabs.sendMessage(tab.id, { type: "pl-scan-control", enabled: false }).catch(() => {})));
    await serialize(() => clearMatching(row => !!row.owner));
    await api.storage.session.remove("verdictCache");
    const { [SCAN_SITES]: stored = [] } = await api.storage.local.get(SCAN_SITES);
    const sites = [];
    for (const site of stored) {
      if (lib.sitePattern(site) === site && await api.permissions.contains({ origins: [site] })) sites.push(site);
    }
    if (revision !== policyRevision) return;
    const existing = await api.scripting.getRegisteredContentScripts({ ids: [SCAN_SCRIPT_ID] });
    if (revision !== policyRevision) return;
    if (sites.length) {
      const script = { id: SCAN_SCRIPT_ID, js: ["content/scan.js"], matches: sites,
        runAt: "document_idle", persistAcrossSessions: true };
      if (existing.length) await api.scripting.updateContentScripts([script]);
      else await api.scripting.registerContentScripts([script]);
    } else if (existing.length) await api.scripting.unregisterContentScripts({ ids: [SCAN_SCRIPT_ID] });
    if (revision !== policyRevision) return;
    policyChanging = false;
    for (const tab of tabs) {
      if (revision !== policyRevision) return;
      if (!sites.includes(lib.sitePattern(tab.url))) continue;
      await api.scripting.executeScript({ target: { tabId: tab.id }, files: ["content/scan.js"] }).catch(() => {});
      if (revision === policyRevision)
        await api.tabs.sendMessage(tab.id, { type: "pl-scan-control", enabled: true }).catch(() => {});
    }
  }).catch((err) => { console.warn("Page scanning remains stopped:", err); });
  return syncQueue;
}
function isPopup(sender) {
  return sender.id === api.runtime.id && sender.url === api.runtime.getURL("popup/popup.html") && !sender.tab;
}
async function currentDocument(sender, token, start = false) {
  const revision = policyRevision;
  if (sender.id !== api.runtime.id || !Number.isInteger(sender.tab?.id) || sender.frameId !== 0
      || typeof token !== "string" || token.length > 100 || !token.length)
    throw new Error("unauthorized page request");
  const tab = await api.tabs.get(sender.tab.id);
  const withoutHash = (url) => new URL(url).href.split("#")[0];
  if (!sender.url || withoutHash(tab.url) !== withoutHash(sender.url) || !await enabledFor(sender.url)
      || revision !== policyRevision) throw new Error("page scanning is not authorized for this document");
  let doc = documents.get(tab.id);
  if (start && (!doc || doc.token !== token || doc.documentId !== sender.documentId)) {
    stopDocument(tab.id);
    void serialize(() => clearMatching(row => row.owner?.tabId === tab.id &&
      (row.owner.token !== token || row.owner.documentId !== sender.documentId)));
    doc = { token, documentId: sender.documentId, url: withoutHash(sender.url), controller: new AbortController() };
    documents.set(tab.id, doc);
  }
  if (!doc || doc.token !== token || doc.documentId !== sender.documentId || doc.url !== withoutHash(sender.url)
      || doc.controller.signal.aborted) throw new Error("page request is no longer current");
  return doc;
}
async function scanRequest(message, sender, retryOrder) {
  const order = retryOrder ?? (message.type === "pl-show" ? ++nextSelection : 0);
  const doc = await currentDocument(sender, message.token, !retryOrder && !documents.has(sender.tab?.id));
  const { lib, limit, pending } = service;
  if (!Number.isSafeInteger(message.generation) || message.generation < 0)
    throw new Error("invalid image request");
  const blob = isPageBlob(message.url, sender.url);
  if (typeof message.url !== "string" || message.url.length > 8192 || (!blob && !lib.sitePattern(message.url))) {
    const entry = { notFetched: true, error: `Unsupported image address; not examined. ${BLOB_FALLBACK}` };
    if (order && select(order)) await showEntry({ ...entry, owner: { tabId: sender.tab.id } }, order, doc.controller.signal);
    return { entry, pill: lib.pillSpec(entry) };
  }
  const signal = doc.controller.signal;
  if (order) {
    if (!await scanStillCurrent(sender.tab.id, message, doc)) return retryUnavailable();
    if (!select(order)) return { superseded: true };
  }
  const key = JSON.stringify([sender.tab.id, doc.token, message.url, message.generation, order]);
  const entry = await pending(key, () => limit(async () => {
    await currentDocument(sender, message.token);
    if (order && order !== latestSelection) throw new Error("selection superseded");
    if (blob) return examineUrl(message.url, signal, { tabId: sender.tab.id, frameId: 0,
      pageUrl: sender.url, scanToken: doc.token, documentToken: retryOrder ? message.documentToken : undefined }, !!order);
    if (!await api.permissions.contains({ origins: [lib.sitePattern(message.url)] }))
      return { srcUrl: message.url, notFetched: true, needsHostAccess: true,
        error: `not examined — no access to ${new URL(message.url).host}` };
    return examineUrl(message.url, signal, undefined, !!order);
  }, signal)).catch((err) => ({ srcUrl: message.url, notFetched: true, error: String(err?.message || err) }));
  await currentDocument(sender, message.token);
  if (order) {
    if (!await scanStillCurrent(sender.tab.id, message, doc)) return retryUnavailable();
    const owner = { tabId: sender.tab.id, token: doc.token, documentId: doc.documentId, generation: message.generation };
    const published = await showEntry({ ...entry, owner }, order, signal);
    if (retryOrder && !published) return { superseded: true };
    if (retryOrder && published && order === latestSelection && !signal.aborted) await api.tabs.sendMessage(sender.tab.id, {
      type: "pl-scan-update", token: doc.token, generation: message.generation, pill: lib.pillSpec(entry),
      entry: { retrievedAt: entry.retrievedAt, evidenceScope: entry.evidenceScope },
    }, { frameId: 0 }).catch(() => {});
  }
  const { retrievedAt, evidenceScope, needsHostAccess, notFetched } = entry;
  return { entry: { retrievedAt, evidenceScope, needsHostAccess, notFetched }, pill: lib.pillSpec(entry) };
}
async function scanStillCurrent(tabId, message, doc) {
  const tab = await api.tabs.get(tabId);
  if (!tab.active || doc.controller.signal.aborted) return false;
  const response = await api.tabs.sendMessage(tabId, {
    type: "pl-scan-current", token: doc.token, url: message.url, generation: message.generation,
  }, { frameId: 0 }).catch(() => null);
  return response?.current === true && !doc.controller.signal.aborted;
}
const retryUnavailable = () => ({ notFetched: true, expired: true, error: `Selection expired. Right-click the image again. ${BLOB_FALLBACK}` });
async function retrySelection(message) {
  const order = ++nextSelection;
  const { lastResult: saved } = await serialize(() => api.storage.session.get("lastResult"));
  if (!saved?.observationId || saved.observationId !== message.observationId || !saved.srcUrl)
    return retryUnavailable();
  if (order < latestSelection) return { superseded: true };
  const { srcUrl: url, pageContext, owner } = saved;
  if (owner) {
    try {
      const doc = documents.get(owner.tabId);
      if (!doc || doc.token !== owner.token || doc.documentId !== owner.documentId)
        throw new Error("scan session expired");
      const sender = { id: api.runtime.id, tab: { id: owner.tabId }, frameId: 0, url: doc.url, documentId: doc.documentId };
      const result = await scanRequest({ type: "pl-show", url, token: owner.token,
        generation: owner.generation, documentToken: pageContext?.documentToken }, sender, order);
      if (!result.expired) return result.entry || result;
    } catch {
      // The document or its permissions can disappear while a retry is running.
    }
    await serialize(() => clearMatching(row => row.observationId === saved.observationId));
    return retryUnavailable();
  }
  if (!Number.isInteger(saved.tabId)) return retryUnavailable();
  const tab = await api.tabs.get(saved.tabId).catch(() => null);
  if (!tab?.active) return retryUnavailable();
  const { lastResult } = await serialize(() => api.storage.session.get("lastResult"));
  if (lastResult?.observationId !== saved.observationId) return retryUnavailable();
  if (url.startsWith("blob:")) {
    if (!pageContext || pageContext.tabId !== tab.id || !isPageBlob(url, tab.url)) return retryUnavailable();
    return verifyImage(url, { ...pageContext, pageUrl: tab.url }, tab.id, order);
  }
  if (!service.lib.sitePattern(url)) return retryUnavailable();
  return verifyImage(url, undefined, saved.tabId, order);
}
let consentQueue = Promise.resolve();
function coversSite(pattern, site) {
  if (!site) return false;
  if (pattern === "<all_urls>" || pattern === site) return true;
  const match = /^(\*|https?):\/\/([^/]+)\//.exec(pattern);
  if (!match) return false;
  const [, scheme, host] = match;
  const { protocol, hostname } = new URL(site);
  return (scheme === "*" || scheme + ":" === protocol) &&
    (host === "*" || host === hostname || (host.startsWith("*.") &&
      (hostname === host.slice(2) || hostname.endsWith(host.slice(1)))));
}
function permissionsRemoved(change) {
  // All consent writes share the popup's queue. Registration reconciliation
  // only reads it, so it cannot overwrite a newer Stop scanning choice.
  invalidatePolicy();
  const affected = site => !change?.origins || change.origins.some(pattern => coversSite(pattern, site));
  for (const job of explicitJobs) if (affected(job.site)) job.controller.abort();
  void serialize(() => clearMatching(row => row.tabId != null && row.srcUrl &&
    affected(service.lib.sitePattern(row.pageContext ? new URL(row.srcUrl).origin : row.srcUrl))));
  consentQueue = consentQueue.catch(() => {}).then(async () => {
    const { [SCAN_SITES]: sites = [] } = await api.storage.local.get(SCAN_SITES);
    const retained = [];
    for (const site of sites) if (await api.permissions.contains({ origins: [site] })) retained.push(site);
    await api.storage.local.set({ [SCAN_SITES]: retained });
    await syncScanRegistration();
  });
  return consentQueue;
}
async function handleMessage(message, sender) {
  const { lib } = service;
  if (isPopup(sender)) {
    if (message.type === "pl-set-scan") {
      const site = message.site;
      if (typeof message.enabled !== "boolean" || lib.sitePattern(site) !== site) throw new Error("invalid site choice");
      consentQueue = consentQueue.catch(() => {}).then(async () => {
        if (message.enabled && !await api.permissions.contains({ origins: [site] })) throw new Error("site access is required");
        const { [SCAN_SITES]: sites = [] } = await api.storage.local.get(SCAN_SITES);
        const updated = sites.filter((value) => value !== site);
        if (message.enabled) updated.push(site);
        await api.storage.local.set({ [SCAN_SITES]: updated });
        await syncScanRegistration();
        return { enabled: message.enabled };
      });
      return consentQueue;
    }
    if (message.type === "pl-reverify") return retrySelection(message);
  }
  if (message.type === "pl-scan-start") {
    await currentDocument(sender, message.token, true);
    return { enabled: true };
  }
  if (message.type === "pl-verify" || message.type === "pl-show") return scanRequest(message, sender);
  throw new Error("unauthorized extension request");
}
api.runtime.onInstalled.addListener(() => {
  api.contextMenus.create({ id: MENU_ID, title: "Verify provenance with Provenance Lens", contexts: ["image"] });
  syncScanRegistration();
});
api.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === MENU_ID && info.srcUrl) {
    const context = info.srcUrl.startsWith("blob:")
      ? { tabId: tab?.id, frameId: info.frameId ?? 0, pageUrl: info.pageUrl || tab?.url } : undefined;
    return verifyImage(info.srcUrl, context, tab?.id, ++nextSelection).catch(() => console.warn("Image check failed"));
  }
});
// A file-host grant alone never enables scanning. pl-set-scan handles site opt-in.
api.permissions.onRemoved.addListener(permissionsRemoved);
api.runtime.onStartup.addListener(syncScanRegistration);
api.tabs.onRemoved.addListener(retireTab);
api.tabs.onUpdated.addListener((tabId, change) => { if (change.status === "loading") return retireTab(tabId); });
api.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.type !== "string" || !message.type.startsWith("pl-")) return false;
  handleMessage(message, sender).then(sendResponse, (err) => sendResponse({ error: String(err?.message || err), stopped: true }));
  return true;
});
