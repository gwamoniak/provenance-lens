# Store listings — Provenance Lens 0.3.0 candidate (Chrome Web Store + Firefox AMO)

**Draft only; do not submit.** See the [P10 release readiness record](reviews/P10_RELEASE_READINESS.md) for current holds. Copy below follows `.claude/skills/verdict-language/SKILL.md`. The Name / Summary / Description / privacy sections are shared by both stores; store-specific fields follow at the end.

## Name

Provenance Lens

## Summary (132 chars max)

Honest provenance verdicts for images. Verifies C2PA Content Credentials locally. No provenance data does NOT mean authentic.

## Description

Provenance Lens tells you what can actually be known about where an image came from — and refuses to pretend to know more.

Right-click an image and choose "Verify provenance with Provenance Lens". A completed examination reports a verdict from the tiers below. If the file cannot be read, it is not examined. This candidate’s browser engine does not have an independent detector that can produce Indicated.

- Verified: this asset carries a valid, cryptographically signed provenance chain.
- Indicated: signals suggest AI involvement, but no cryptographic proof chain is present.
- Inconclusive: no provenance data was found. This does NOT mean the asset is authentic.
- Tampered: provenance data is present but fails validation. Treat this asset with suspicion.

What it does: validates C2PA Content Credentials directly on your device against a reviewed snapshot of the C2PA conformance trust list. Supported image containers include JPEG, PNG, WebP, GIF, AVIF, and correctly identified SVG. Signed files use the same verification path regardless of producer. It does not guess from pixels, score "AI likelihood", detect Claude's separate text watermark, or establish that a file is authentic. A completed check that finds no provenance data is Inconclusive.

Verification runs locally in WebAssembly. The extension fetches images you select or opt into scanning. Compare a checked page image with a download without another image request. No uploads, analytics, accounts or remote code.

Open source (MIT OR Apache-2.0).

## Permission justifications (store review form)

- `contextMenus` — the right-click "Verify provenance" item on images.
- `activeTab` — permits user-initiated access to the active tab, including supported page-local image reads. An image on another host may require a separate grant.
- `storage` — session storage holds the last selected result, its source address for retry, retrieval time, digest and verifier settings. It does not retain image bytes. The selection is temporary, retired on replacement, tab or session end, or applicable loss of access. Stopping scanning clears scan-owned results. Local storage remembers explicit site scanning choices.
- `scripting` — reads selected page-local blob images in an isolated context and registers the page-scan content script only for sites with explicit scan consent.
- `optional_host_permissions` (`*://*/*`) — never granted at install. The browser manages per-site grants requested when enabling a scan or allowing access to an image host. A host grant alone does not enable scanning.
- No install-time host permissions. No remote code. WASM is bundled in the package (`wasm-unsafe-eval` CSP is required to instantiate it).

## Privacy policy (single purpose)

Provenance Lens verifies image provenance locally. Checking selected files or opted-in scans can send ordinary requests to the image host. Readable page-local blob previews are checked in their original tab without uploading bytes. The result is about the retrieved file, not the pixels drawn by the webpage. The comparison page uses a random session reference and makes no further image requests. Local files stay on the device. The last selected result and retry address can remain in extension session storage until retired; site scanning choices persist locally. If you save an unsigned receipt it can contain a basename and credential text. A separate redacted comparison omits those details. Files you explicitly save remain on your device until you remove them. No telemetry or data sales.

## Firefox Add-ons (AMO) — store-specific fields (U5)

- Add-on ID: `provenance-lens@gwamoniak.github.io` (pinned in `manifest.json` `browser_specific_settings.gecko.id`; choose the final ID BEFORE first submission — it cannot change afterwards).
- Minimum Firefox version: 128.0 (pinned as `strict_min_version`; 128 is where `optional_host_permissions` — required by the per-site scan opt-in — lands, and it also covers the older event-page and `action.openPopup` floors).
- Summary (250 chars max): the shared Summary above fits unchanged.
- Categories: Privacy & Security. License: MIT OR Apache-2.0. Prepare source for the exact submitted revision, with the locked dependencies, build environment, commands, and generated-file hashes. See [Mozilla’s source submission guidance](https://extensionworkshop.com/documentation/publish/source-code-submission/). Different toolchains can yield different bytes; confirm which build the reviewer is reproducing.
- The candidate does not yet include AMO's required new-extension [data-collection declaration](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/). Review the correct classification and test the resulting manifest separately before any submission.
- Reviewer notes (paste into "Notes for Reviewers"): all verification is local WASM; image requests are for selected files and opted-in scans. Comparing a download makes no new image request. No remote code, no analytics; `wasm-unsafe-eval` CSP exists solely to instantiate the bundled engine.

## Pre-submission checklist (lens-release runs this; maintainer presses publish)

1. `cargo test --workspace` green (includes the wording-sync audit) and `node scripts/wasm_smoke.mjs` passing.
2. Versions in lockstep: root `Cargo.toml` `[workspace.package]` and `extension/manifest.json`.
3. `CHANGELOG.md` entry for the version.
4. Match the exact reviewed certificate content in the packaged evidence. Compare upstream trust separately and review any change before adopting it; never ship a test CA.
5. `sh scripts/package_extension.sh` → zip builds from a clean tree; record sha256 and size in the ExecPlan's Artifacts.
6. Complete the [P9 installed-browser matrix](reviews/P9_INSTALLED_ACCEPTANCE.md) on the exact packaged ZIP, including native permissions, restart and rollback. A store-delivered build requires its own post-install smoke check.
7. Record P8 advisory disposition, independent trust and SDK decisions, applicable cryptography sign-off, the selected channels, and explicit release approval. A completed checklist does not authorize submission.
