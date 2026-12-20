# Page-local blob image support — 2026-09-27

Branch: `codex/blob-image-verification`, based on the pushed Brave worker fix
`ff2ef3c`. Implementation only; no push, merge, SDK/trust update or release.

## Scope and boundaries

Right-click verification, saved-result retry and explicitly enabled page scanning
can now read a same-origin `blob:` image in its owning top-level HTTP(S) page.
The original encoded file is read in the extension's isolated world, using
existing `activeTab`/site permissions. No page-main-world script, canvas,
screenshot, re-encoding, upload, new permission or dependency is used. The
existing WASM verifier and production anchors are unchanged. This adds no
SynthID detection and does not guarantee that a Gemini preview carries the
downloadable original's credentials.

The injected read is limited to a current `<img>` source, 25 MiB and 15 seconds.
Base64 transports the bounded file through Chromium's JSON script-result API;
the receiver checks bounds and exact decoded length. A second isolated-world
check confirms the document token and image are still current. Scans additionally
bind to their validated content-script token. Blob URLs from other origins,
opaque origins and embedded frames are intentionally not supported; they get
the original-download/local-inspection fallback rather than a guessed verdict.

Popup retry accepts only the stored selection/document binding, never a supplied
tab ID. Browser navigation, tab close and policy changes cancel publication.
Explicit jobs and scans share the existing two-job limiter; a cancelled in-page
read retains its slot until it settles (at most its own read deadline), and its
bytes are discarded before verification/publication. Page exit also aborts the
in-page read. An observation ID prevents cancelled results from clearing a newer
unrelated stored result. Unexamined entries use a neutral badge, not a verdict.

## Verification and remaining acceptance

- `page_blob_test.mjs`: exact bytes across base64, same-origin/port checks,
  frame/document rejection, payload bounds, mismatched length and cancellation.
- `background_test.mjs`: blob scan/menu/retry paths, no forged tab selection,
  no HTTP fetch for a blob, foreign-origin/embedded-frame rejection, consent
  gates, and cancellation on navigation or permission changes without stale
  result publication. Existing HTTP policy checks remain intact.
- `extension_worker_test.mjs`: real installed extension and toolbar popup in
  Chromium 151.0.7922.34 and installed Brave (Chromium 154.0.8037.58). Tests use
  actual isolated-world reads, production anchors, WASM and browser APIs. HTTP
  and blob copies have identical reports for unsigned and signed fixtures;
  the synthetic signer remains untrusted. Tests also cover no-network blob
  reads, retry, revoked URLs, oversize/recovery, same-URL reload, consent denial
  and worker restart.
- The installed test seeds only the tab/URL selection normally supplied by a
  native context-menu event. Actual menu selection and permission-approval UI,
  a live Gemini shared page, macOS, and full installed-Firefox acceptance still
  need manual validation. No genuine Google image was supplied as a test file.

Final development archive: `dist/development-extension-0.3.0-ff2ef3c8-acWABf/provenance-lens-0.3.0.zip`,
SHA-256 `df7790f2f1815dbe16af4f45d12e5319481133f68893979e29a091fc23060275`.
The extracted directory is `target/package-dZb0ru/extracted`. Its actual bytes
passed the installed Brave/Chromium regression and all 12 WASM vectors plus
oversized/hostile-input recovery. Existing inspector and image-lifecycle suites
passed in Chromium 151.0.7922.34 and Firefox 153.0. The five focused Node suites
passed. SDK, lock, manifest permissions and anchors are unchanged; the archive
records uncommitted development source. No remote CI result is implied.
