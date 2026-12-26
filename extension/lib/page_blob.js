import { MAX_ASSET_BYTES, FETCH_TIMEOUT_MS, sitePattern } from "./scan_support.js";

export const BLOB_FALLBACK = "Download the original image and use Inspect or compare local files.";
export function isPageBlob(url, pageUrl) {
  try {
    return typeof url === "string" && url.length <= 8192 && new URL(url).protocol === "blob:"
      && Boolean(sitePattern(pageUrl)) && new URL(url).origin === new URL(pageUrl).origin;
  } catch { return false; }
}

// Serialized by scripting.executeScript: no closure/module dependencies. Runs
// in the ISOLATED world, never in page-authored JavaScript or via canvas.
export async function readBlobInPage(url, pageUrl, documentToken, maxBytes, timeoutMs, scanToken) {
  let reader, encoder;
  const controller = new AbortController();
  const stop = () => controller.abort(new Error("page changed or blob read timed out"));
  const timer = setTimeout(stop, timeoutMs);
  addEventListener("pagehide", stop, { once: true });
  try {
    const current = () => location.href.split("#")[0] === pageUrl.split("#")[0]
      && (!scanToken || globalThis.__provenanceLensScanToken === scanToken)
      && [...document.images].some(img => (img.currentSrc || img.src) === url);
    if (new URL(url).protocol !== "blob:" || new URL(url).origin !== location.origin || !current())
      throw new Error("the blob is not an image in this page");
    const token = globalThis.__provenanceLensBlobDocumentToken ||= crypto.randomUUID();
    if (documentToken && documentToken !== token) throw new Error("the original document is no longer open");
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok || !response.body) throw new Error("the page-local image is no longer available");
    if (Number(response.headers.get("content-length")) > maxBytes) throw new Error("image exceeds the 25 MiB examination limit");
    reader = response.body.getReader();
    const chunks = []; let size = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) throw new Error("image exceeds the 25 MiB examination limit");
      chunks.push(value);
    }
    const mediaType = (response.headers.get("content-type") || "").split(";")[0].trim();
    // Chrome script results are JSON, not transferable ArrayBuffers. Base64
    // keeps a bounded 25 MiB file below the browser's 64 MiB message ceiling.
    const base64 = await new Promise((resolve, reject) => {
      encoder = new FileReader();
      encoder.onload = () => resolve(encoder.result.slice(encoder.result.indexOf(",") + 1));
      encoder.onerror = () => reject(new Error("could not read the page-local image"));
      encoder.onabort = () => reject(new Error("blob read cancelled"));
      controller.signal.addEventListener("abort", () => encoder.abort(), { once: true });
      if (controller.signal.aborted) { reject(controller.signal.reason); return; }
      encoder.readAsDataURL(new Blob(chunks));
    });
    if (controller.signal.aborted) throw controller.signal.reason;
    if (!current()) throw new Error("the page image changed during examination");
    return { base64, size, mediaType, documentToken: token, retrievedAt: new Date().toISOString() };
  } catch (error) { return { error: String(error?.message || error) }; }
  finally {
    clearTimeout(timer); removeEventListener("pagehide", stop);
    if (reader) reader.cancel().catch(() => {});
    controller.abort();
  }
}

export async function fetchPageBlob(api, url, context, signal) {
  if (!context || !Number.isInteger(context.tabId) || context.frameId !== 0 || !isPageBlob(url, context.pageUrl))
    throw new Error("only same-origin images in the original top-level page are supported");
  const target = { tabId: context.tabId, frameIds: [0] };
  const check = async () => {
    if (signal?.aborted) throw signal.reason;
    const tab = await api.tabs.get(context.tabId);
    if (!tab.url || tab.url.split("#")[0] !== context.pageUrl.split("#")[0]) throw new Error("the original page is no longer open");
    if (signal?.aborted) throw signal.reason;
  };
  await check();
  // Browser-enforced activeTab or an existing site grant is required here.
  const results = await api.scripting.executeScript({ target, world: "ISOLATED", func: readBlobInPage,
    args: [url, context.pageUrl, context.documentToken || null, MAX_ASSET_BYTES, FETCH_TIMEOUT_MS, context.scanToken || null] });
  await check();
  const data = results?.[0]?.result;
  if (data?.error) throw new Error(data.error);
  if (results?.length !== 1 || results[0].frameId !== 0 || !data || !Number.isInteger(data.size)
      || data.size < 0 || data.size > MAX_ASSET_BYTES || typeof data.base64 !== "string"
      || data.base64.length > 4 * Math.ceil(MAX_ASSET_BYTES / 3)
      || typeof data.documentToken !== "string" || data.documentToken.length > 100)
    throw new Error("invalid or oversized page-local image response");
  const confirmed = await api.scripting.executeScript({ target, world: "ISOLATED",
    func: (token, url, scanToken) => globalThis.__provenanceLensBlobDocumentToken === token
      && (!scanToken || globalThis.__provenanceLensScanToken === scanToken)
      && [...document.images].some(img => (img.currentSrc || img.src) === url),
    args: [data.documentToken, url, context.scanToken || null] });
  await check();
  if (confirmed?.[0]?.result !== true) throw new Error("the original document or image changed");
  const binary = atob(data.base64);
  if (binary.length !== data.size) throw new Error("page-local image length mismatch");
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
  return { bytes, mediaType: data.mediaType, retrievedAt: data.retrievedAt,
    pageContext: { ...context, documentToken: data.documentToken } };
}
