# P4 — installed package review, 2026-12-26

This is rehearsal evidence, not release sign-off. The [test card](../P4_TESTING.md) also travels with the portable lab. Keep SDK and trust review separate. The development ZIP used here was built from fed30eb plus local P4 changes (dirty = true). SHA-256: `0784e650a87b5c8a721258bffee7adf21cbc782a5e15b28e32870169c71c09d8`. Engine: C2PA 0.90.13, wasm-bindgen 0.2.126, wrapper 0.3.0, 28 reviewed anchors. Do not reuse this digest for another build.

## Automation

Windows 11 Pro 10.0.26300, Fedora WSL packaging. Extracted Chromium 151.0.7922.34 and Brave 159.0.8154.113 tests used the installed worker, popup and a seeded selection. Production trust, runtime identities, HTTP/blob/file SHA-256 parity, access refusal without a grant, navigation, cancellation, toolbar badge and forced worker restart passed. No native image-menu event or permission dialog was synthesized. Chromium and Firefox 153.0 inspector and scan lifecycle tests passed; the scan transport is simulated. Both archives passed all 12 WASM vectors, the JS/TypeScript consumer passed on the npm tarball, and the extension and npm offline labs each passed 24/24 in both browsers.

The two-tab worker policy regression holds two reads pending, queues 50, refuses eight with neutral overflow, revokes permission, observes 52 stopped responses and two aborted reads, and verifies a subsequent request after new consent. The fixture uses 60 visible images. The first two verification fetches are intentionally delayed 2.5 seconds.

| Headless browser | 60 images: elapsed, start → peak MiB | Two 24 MiB blobs: elapsed, start → peak MiB |
|---|---|---|
| Chromium 151 | 2591 ms, 261 → 273 | 409 ms, 274 → 724 |
| Brave 159 | 2604 ms, 440 → 452 | 413 ms, 453 → 898 |
| Firefox 153 | 2661 ms, 674 → 680 | 300 ms, 676 → 1212 |

One run each of `scripts/fixture_browser_test.mjs`, 1280×900, after verifier startup. Elapsed includes page generation, decoding, transport and verification. Both blobs and 52 of 60 PNGs completed, eight overflowed. Windows sums working sets for the disposable browser and descendants identified at workload start (84–87 long-page samples, 9–14 blob samples). Shared pages can be counted twice, new processes and short peaks can be missed. These are **page harness** samples using packaged helpers and WASM, substituting same-page calls for extension IPC. They do not measure installed worker memory or predict other devices. The 25 MiB limit bounds input, not memory. Repeat in real profiles before deciding on a redesign.

## Manual acceptance — replace each row only after testing that exact ZIP

| OS / browser version | Commit / ZIP hash | Menu / grant / deny / other host | Badge / popup | Stop / revoke | Browser restart / rollback | Limitation |
|---|---|---|---|---|---|---|
| Windows 11 Brave | untested | untested | untested | untested | untested | headless automation only |
| macOS Brave | untested | untested | untested | untested | untested | Mac required |
| macOS Chrome | untested | untested | untested | untested | untested | Mac required |
| Installed Firefox | untested | untested | untested | untested | untested | temporary install requires reload |

Live Gemini: untested. Keep the two-file measurements private. Do not attach live vendor files or share URLs.
