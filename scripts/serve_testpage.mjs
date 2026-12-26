// M3 smoke harness: serves a test page embedding the acceptance vectors
// (valid_signed / stripped / manifest_corrupted) from the committed corpus,
// with Access-Control-Allow-Origin: * so the extension's service worker can
// fetch the image bytes without host permissions.
//
//   node scripts/serve_testpage.mjs        → http://localhost:8917

import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const samples = new URL("./samples/", import.meta.url);
const vectors = existsSync(new URL("manifest.tsv", samples)) ? samples : new URL("../crates/provenance-core/tests/vectors/", import.meta.url);

// Image list and expected verdicts come straight from the corpus catalogue,
// so this page can never go stale against the vectors (U3).
const TIER = { verified: "Verified", indicated: "Indicated", inconclusive: "Inconclusive", tampered: "Tampered" };
const ROWS = readFileSync(new URL("manifest.tsv", vectors), "utf8")
  .trim().split("\n").slice(1)
  .map((line) => line.split("\t"))
  .map(([file, verdict]) => [file, TIER[verdict] ?? verdict]);
const IMAGES = ROWS.map(([file]) => file);
for (const name of IMAGES) {
  if (!/^[a-z_]+\.(jpg|svg|png)$/.test(name)) throw new Error("Invalid fixture name");
}

const page = PORT => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Provenance Lens smoke page</title>
<style>body{font-family:system-ui;margin:2rem}figure{display:inline-block;margin:1rem;text-align:center}img{width:128px;height:128px;image-rendering:pixelated;border:1px solid #ccc}figcaption{font-size:12px;margin-top:4px}</style>
</head><body>
<h1>Provenance Lens — installed extension checks</h1>
<p><a href="/lifecycle">Image lifecycle</a> · <a href="/lifecycle?second" target="_blank" rel="noopener">Open second tab</a> · <a href="/load">Resource checks</a></p>
<p>Right-click → Verify provenance. The synthetic signer is untrusted by production, so validation fails.
Test trust applies only inside the isolated lab. Never replace the installed trust list.
Inconclusive does not mean authentic.</p>
${ROWS.map(([name, expected]) => `<figure><img src="/${name}" alt="${name}"><figcaption>${name}<br>Production: <strong>${expected === "Verified" ? "Tampered" : expected}</strong><br>Test trust: ${expected}</figcaption></figure>`).join("\n")}
<figure><img src="http://127.0.0.1:${PORT}/nocors/valid_signed.jpg" alt="second-origin case"><figcaption>127.0.0.1 (no CORS)<br>After grant: production Tampered · test trust Verified</figcaption></figure>
<p>The last image is the U7 second-origin case: served from the 127.0.0.1 hostname WITHOUT a CORS
header, so the engine cannot fetch its bytes until that host is granted (page pill shows the neutral
“not examined” marker; the popup offers “Allow access to 127.0.0.1 and verify”).</p>
</body></html>`;

const lifecyclePage = `<!doctype html><html lang="en"><meta charset="utf-8">
<title>Provenance Lens image lifecycle checks</title>
<style>body{font:16px system-ui;margin:2rem}img{width:160px;height:160px}button{margin:.3rem}</style>
<h1>Image lifecycle checks</h1>
<p><a href="/lifecycle?second" target="_blank" rel="noopener">Open second tab</a> ·
<a href="/valid_signed.png" download>Download the signed sample</a></p>
<p>Signed sample: production Tampered (untrusted signer), test trust Verified. Unsigned: both Inconclusive, not proof of authenticity.</p>
<p>Change the image, try a delayed source, and remove/reinsert it. Old badges must disappear as the source changes.
Use the extension's Stop scanning control to remove badges without reloading. A CDN host grant alone must not enable scanning.</p>
<div id="images"><img id="subject" src="/valid_signed.png" alt="changing provenance specimen"></div>
<p><button id="signed">Signed</button><button id="unsigned">Unsigned</button>
<button id="responsive">Change srcset</button><button id="delay">Delayed signed source</button>
<button id="same">Alternate bytes on each request</button><button id="detach">Remove/reinsert</button>
<button id="blob">Create page-local preview</button><button id="revoke" disabled>Revoke preview</button></p>
<p role="status" id="notice"></p>
<p>For the reused URL, activate the badge with Enter or use Verify again in the popup. The retrieval time must change.</p>
<script>
const img = document.getElementById('subject');
function use(url) { img.removeAttribute('srcset'); img.src = url; }
document.getElementById('signed').onclick = () => use('/valid_signed.png');
document.getElementById('unsigned').onclick = () => use('/stripped.png');
document.getElementById('responsive').onclick = () => { img.srcset = '/stripped.png?responsive 1x'; };
document.getElementById('delay').onclick = () => use('/delayed.png');
document.getElementById('same').onclick = () => use('/same.png');
let url;
const revoke = document.getElementById('revoke');
revoke.onclick = () => {
  URL.revokeObjectURL(url); revoke.disabled = true;
  document.getElementById('notice').textContent = 'Revoked. Verify again: expect Not examined, not a verdict.';
};
document.getElementById('blob').onclick = async () => {
  const bytes = await (await fetch('/valid_signed.png')).blob();
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(bytes); use(url); revoke.disabled = false;
  document.getElementById('notice').textContent = 'Page-local preview ready. Compare with the signed sample.';
};
document.getElementById('detach').onclick = () => { if(img.isConnected) img.remove(); else document.getElementById('images').append(img); };
</script></html>`;

const loadPage = `<!doctype html><html lang="en"><meta charset="utf-8">
<title>Resource checks</title>
<style>body{font:15px system-ui}img{width:68px;height:68px;margin:2px}main{display:flex;flex-wrap:wrap;max-width:720px}</style>
<h1>Resource checks</h1>
<p>Enable scanning first. Keep 60 images visible. Overflow should show neutral dots, not a verdict.
Try Stop scanning during the delay, then enable and use Recovery. Padded PNGs test memory, not authenticity.</p>
<button id="many">60 delayed checks</button> <button id="large">Two 24 MiB blobs</button>
<button id="recover">Recovery</button> <output aria-live="polite"></output><main></main>
<script type="module">
const grid = document.querySelector("main"), statusLine = document.querySelector("output");
const sample = await (await fetch("/stripped.png")).blob();
function load(count, large) {
  for (const img of grid.children) if (img.src.startsWith("blob:")) URL.revokeObjectURL(img.src);
  grid.replaceChildren();
  const start = performance.now(), list = [];
  for (let n = 0; n < count; n++) {
    const img = new Image(); img.alt = "Sample " + (n + 1);
    img.src = large ? URL.createObjectURL(new Blob([sample,new Uint8Array(24*1024*1024-sample.size)],{type:"image/png"}))
      : count === 1 ? "/stripped.png" : "/load.png?id=" + n;
    grid.append(img); list.push(img.decode());
  }
  Promise.all(list).then(() => {
    const visible = [...grid.children].filter(img => img.getBoundingClientRect().bottom <= innerHeight).length;
    statusLine.textContent = visible + "/" + count + " visible; page decode " + Math.round(performance.now()-start) + " ms (not verification time)";
  });
}
document.querySelector("#many").onclick = () => load(60,false);
document.querySelector("#large").onclick = () => load(2,true);
document.querySelector("#recover").onclick = () => load(1,false);
</script></html>`;

export function fixtureServer(port = 8917) {
  let sameSigned = false;
  const server = createServer((req, res) => {
    const host = req.headers.host, current = server.address().port;
    if (req.method !== "GET" || !["localhost:" + current, "127.0.0.1:" + current].includes(host)) {
      res.writeHead(403).end(); return;
    }
    res.setHeader("cache-control", "no-store");
    res.setHeader("x-frame-options", "DENY");
    const path = req.url.split("?")[0];
    if (["/", "/lifecycle", "/load"].includes(path)) {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(path === "/" ? page(current) : path === "/load" ? loadPage : lifecyclePage);
      return;
    }
    const noCors = path.startsWith("/nocors/");
    let name = noCors ? path.slice("/nocors/".length) : path.slice(1);
    if (path === "/same.png") {
      sameSigned = !sameSigned;
      name = sameSigned ? "valid_signed.png" : "stripped.png";
    }
    if (path === "/delayed.png") name = "valid_signed.png";
    if (path === "/load.png") name = "stripped.png";
    if (!IMAGES.includes(name)) { res.writeHead(404).end(); return; }
    const headers = { "content-type": name.endsWith(".png") ? "image/png" :
      name.endsWith(".svg") ? "image/svg+xml" : "image/jpeg" };
    if (!noCors) headers["access-control-allow-origin"] = "*";
    const send = () => res.writeHead(200, headers).end(readFileSync(new URL(name, vectors)));
    // Keep page decoding fast; hold extension fetches to fill the queue.
    if (path === "/delayed.png" || (path === "/load.png" && req.headers["sec-fetch-dest"] !== "image"
        && /^\/load\.png\?id=[01]$/.test(req.url))) {
      const timer = setTimeout(send, 2500);
      res.on("close", () => clearTimeout(timer));
    } else send();
  });
  return server.listen(port, "127.0.0.1");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  fixtureServer().on("listening", () => console.log("Open http://localhost:8917/ in a test profile. Stop with Ctrl+C."));
