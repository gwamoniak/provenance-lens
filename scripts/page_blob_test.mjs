import assert from "node:assert/strict";
import { fetchPageBlob, isPageBlob } from "../extension/lib/page_blob.js";
import { MAX_ASSET_BYTES } from "../extension/lib/scan_support.js";
const pageUrl = "https://gemini.google.com/share/test", url = "blob:https://gemini.google.com/fixture";
assert.equal(isPageBlob(url, pageUrl), true);
for (const candidate of ["https://gemini.google.com/image", "blob:https://evil.example/id", "blob:null/id", "data:image/png,abc", "blob:https://gemini.google.com/" + "a".repeat(8192)])
  assert.equal(isPageBlob(candidate, pageUrl), false);
assert.equal(isPageBlob("blob:http://localhost:81/id", "http://localhost:82/page"), false);
const bytes = Uint8Array.from([0, 255, 2, 128, 9]);
const good = { base64: Buffer.from(bytes).toString("base64"), size: bytes.length,
  mediaType: "image/png", documentToken: "document-1", retrievedAt: "2026-09-27T00:00:00.000Z" };
let data = good, currentUrl = pageUrl, confirmed = true, injections = 0;
const api = {
  tabs: { get: async () => ({ url: currentUrl }) },
  scripting: { executeScript: async ({ target, world, args }) => {
    injections++; assert.deepEqual(target, { tabId: 1, frameIds: [0] }); assert.equal(world, "ISOLATED");
    return [{ frameId: 0, result: args.length === 3 ? confirmed : data }];
  } },
};
const context = { tabId: 1, frameId: 0, pageUrl };
const result = await fetchPageBlob(api, url, context);
assert.deepEqual(result.bytes, bytes, "encoded original bytes survive the browser JSON boundary exactly");
assert.equal(result.pageContext.documentToken, "document-1");
assert.equal(result.mediaType, "image/png");
for (const invalid of [undefined, { ...context, frameId: 2 }, { ...context, pageUrl: "https://evil.example/" }]) {
  injections = 0; await assert.rejects(fetchPageBlob(api, url, invalid)); assert.equal(injections, 0);
}
currentUrl = "https://gemini.google.com/other";
injections = 0; await assert.rejects(fetchPageBlob(api, url, context), /original page/); assert.equal(injections, 0);
currentUrl = pageUrl; confirmed = false;
await assert.rejects(fetchPageBlob(api, url, context), /document or image changed/);
confirmed = true;
for (const invalid of [{ ...good, size: MAX_ASSET_BYTES + 1 }, { ...good, size: 1 }, { ...good, base64: "!" }, { error: "revoked blob" }, undefined]) {
  data = invalid; await assert.rejects(fetchPageBlob(api, url, context));
}
data = good;
const abort = new AbortController(); abort.abort(new Error("revoked access"));
injections = 0; await assert.rejects(fetchPageBlob(api, url, context, abort.signal), /revoked access/); assert.equal(injections, 0);
console.log("page blob boundary: exact bytes, same origin/port, bounds, frame/document binding and cancellation passed");
