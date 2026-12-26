# P9 — Installed-browser acceptance

**Status: automated checks passed on Windows; hands-on acceptance remains open. This is a review build, not a release.** P9 is based on green [P8 main `f5dd124`](https://github.com/gwamoniak/provenance-lens/actions/runs/52007686909). Test the [P7 review bundle, run #78](https://github.com/gwamoniak/provenance-lens/actions/runs/52002817153/artifacts/17934175346), built from `b55d7cd458c6327c7cac2b5bcdec5a245025a9bf`. The P8 changes were documentation only. Do not mix the GitHub archive with a local rebuild or transfer results to a different ZIP. Neither trust nor SDK review is part of this test.

## What to install

Sign in to GitHub on the Mac and download the review artifact above. Extract it and, in its `extension/` directory, check the inner ZIP. On Mac run `shasum -a 256 provenance-lens-0.3.0.zip`; on Windows use `Get-FileHash .\provenance-lens-0.3.0.zip`. The expected inner ZIP SHA-256 is `f3669f813b1691d399d2529af27abc652f73de40e8ff205f46c203af08f27b63`. Verify the complete digest against `artifact.sha256` in the adjacent `artifact-evidence.json`. Check the full commit above, `source_dirty: false`, `development: false`, and `anchors.reviewed_content: true`. If anything differs, stop. The outer artifact is not the installable ZIP. Its SHA-256 is `19d6614f9f063d403e362d08b7c4ad66f58507d35dc5bca9c0892fa5e5142d9f`.

Use a disposable browser profile. Extract the inner ZIP to a new stable folder, such as `Documents/Provenance-Lens/0.3.0-b55d7cd4`. Keep the prior folder for rollback; disable older copies in the test profile. In Brave open `brave://extensions` (Chrome: `chrome://extensions`), enable Developer mode, and choose **Load unpacked**. Select the folder with `manifest.json`. For Firefox 128+, use `about:debugging` → **This Firefox** → **Load Temporary Add-on**, then select the manifest. The Firefox temporary install disappears on restart; reload it and record that limitation. Do not change any OS trust setting or import the synthetic certificate.

Open `extension/offline-lab/START.html` from the outer bundle and click **Run 24 checks**, offline. Expect 24/24. This checks the embedded engine, not the installed extension. For installed checks, start `node serve_testpage.mjs` from that same `offline-lab/` folder and open `http://localhost:8917/`. It requires Node but no npm install. Follow the [installed test card](../P4_TESTING.md); stop the local server with Ctrl+C and remove only the test site's grants when done.

## Windows automation — 2026-12-26

The downloaded artifact matched the outer and inner SHA-256 values above. The npm TGZ matched `ab7a2ad7a87df7852559a111a17af7ca6d2bcca5d1eefb94dfc15b8c1b4a983b`. All 23 extension file hashes and its exact inventory matched. Rechecked the paired reports using an export of the tested commit. The hosted engine is C2PA 0.90.13, WASM SHA-256 `0fd6f3ff68681971659d1f25dd8821308dd01f99300e4137c7b64d84a04d975c`, with 28 reviewed anchors. The hosted engine bytes differ from the locally built P7 rehearsal. Local rehearsal results are not used in the figures below.

Windows build 26300, Node 24.18.0. Chromium 151.0.7922.34 and Firefox 153.0 each passed 24/24 offline on a copy of the exact hosted extension lab, including sample downloads and the loopback preview. The initial local source comparison encountered Windows line endings in the fixture catalogue and synthetic certificate. Replaying from an LF Git export of the exact artifact commit passed without modifying the hosted archive, tracked fixtures, or production trust. This applies to maintainer script replay, not opening START.html.

On Brave 159.0.8154.113 (version reported by the running browser), the existing installed-worker test used a disposable profile and the exact unpacked archive. The real popup and worker passed, including HTTP/blob/local JPEG parity without an image refetch, revocation fallback, input bounds, document binding, scan consent gate, observation expiry and recovery after forced worker restart. It seeds the selection; it does not activate the native context menu, grant native permissions, exercise a screen reader or restart the browser.

The separate headless page workload substitutes same-page calls for extension messaging. Windows working-set samples count the disposable browser and descendants identified at workload start; shared pages and brief peaks can distort estimates. This is **not** installed-extension memory acceptance. Each repetition saw 60/60 images visible, 52 examined and eight overflowed; both 24 MiB blobs completed without overflow. The recovery image decoded on all three runs. Actual installed recovery remains in the manual matrix.

| Repetition | 60 images: elapsed / baseline → peak | Two blobs: elapsed / baseline → peak |
|---|---|---|
| 1 | 2,611 ms / 440 → 455 MiB | 370 ms / 455 → 863 MiB |
| 2 | 2,608 ms / 437 → 450 MiB | 313 ms / 451 → 872 MiB |
| 3 | 2,611 ms / 437 → 453 MiB | 424 ms / 454 → 872 MiB |

## Manual acceptance matrix

Record pass, fail, blocked, or not tried for each cell. A seeded menu selection, headless browser, or forced worker restart is not a pass for native menus, permissions or a full browser restart.

| Target | Install, native menu and badge | Preview comparison, stale selection and redaction | Deny, grant, stop, revoke and recover | Full restart / rollback | Keyboard at 200% / screen reader | Installed workload |
|---|---|---|---|---|---|---|
| Windows 11 Brave | Not tried manually | Not tried manually | Not tried manually | Not tried | Not tried | Not tried manually |
| macOS Brave | Not tried | Not tried | Not tried | Not tried | Not tried | Not tried |
| macOS Chrome | Not tried | Not tried | Not tried | Not tried | Not tried | Not tried |
| Firefox temporary install | Not tried | Not tried | Not tried | Not tried; reload required after restart | Not tried | Not tried |

Use only the public lab fixtures. Start with scanning off: the synthetic signed image must be Tampered under production trust; the stripped file must be Inconclusive. For a live blob, compare to the identical saved bytes, then revoke and retry. Expect an actionable fallback without a verdict. Restore a fresh blob and verify recovery. In two tabs, a delayed earlier selection must not replace the newer one. A redacted export must omit names, URLs, claims, hashes and session identifiers. Denying a grant must not produce scan pills; granting an image host must not opt that host into site scanning. Stop or revoke during a delay, then verify no late result and a fresh explicit check works. Test the previous folder on rollback and confirm its own build identity.

At 200% zoom use keyboard alone for compare, clear, retry and export. With Narrator or VoiceOver, note where focus moves and whether status, errors and recovery are announced. A visible result or matching screenshot is not evidence that it was announced.

On the card's **Resource checks** page, run the 60-image and two 24 MiB blob cases three times each. Record elapsed time, browser memory baseline and peak (using the same process scope each time), completion/overflow, and recovery on the next small image. Enlarge the viewport until 60 images are visible; do not compare a smaller batch as if it were the same workload. With real scan consent, stop/revoke in a separate delayed trial. Report a hang, crash, persistent stale result, or failed recovery even if the offline lab scored 24/24. Do not treat 25 MiB input or the 15-second read timeout as a memory or WASM execution bound.

## Copy-ready test report

    Date / tester:
    OS and build / browser and exact version:
    Build commit / inner ZIP SHA-256:
    Offline score (/24):
    Native signed/stripped menu, badge and popup:
    Blob compare / revoke / restore; delayed tabs; redacted export:
    Deny / grant / second host / stop / revoke / fresh recovery:
    Full browser restart / rollback:
    Keyboard at 200% / screen reader and announcements:
    60-image runs (3): elapsed, baseline→peak, completion, recovery:
    Two-blob runs (3): elapsed, baseline→peak, completion, recovery:
    Failures, steps to reproduce, and checks not tried:

Live Gemini remains optional and not tested here. If you choose to try it, use an owned, consented share and report only a summary. Do not attach live files, URLs, private hashes, or full receipts. This milestone does not resolve the [P8 advisory decisions](P8_DEPENDENCIES.md) or approve publication.
