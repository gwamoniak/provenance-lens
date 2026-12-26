# Store listings — Provenance Lens 0.3.0 candidate (Chrome Web Store + Firefox AMO)

Copy below obeys `.claude/skills/verdict-language/SKILL.md`: understatement is the brand; no "detect AI fakes" claims, ever. The maintainer submits; nothing here is published by agents. The Name / Summary / Description / privacy sections are shared by both stores; store-specific fields follow at the end.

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

What it does: validates C2PA Content Credentials (the open provenance standard) directly on your device, against a reviewed snapshot of the C2PA conformance trust list. Supported image containers include JPEG, PNG, WebP, GIF, AVIF, and correctly identified SVG. Signed files from Claude or any other producer use the same generic verification path. What it does not do: guess from pixels, score "AI likelihood", detect Claude's separate text watermark, or call anything authentic. Most genuine images on the web carry no provenance data — for them the honest answer is Inconclusive, and that is what you will see.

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

Provenance Lens verifies image provenance locally. Requests go to image hosts for selected files and opted-in scans. Readable page-local blob previews are checked in their original tab without uploading bytes. The result is about the retrieved file, not the pixels drawn by the webpage. The comparison page uses a random session reference and no further image requests. Local files stay on the device. You can save an unsigned receipt containing the local basename and credential text or a separate redacted comparison. Saved files and site scanning choices persist across sessions. No telemetry or data sales.

## Firefox Add-ons (AMO) — store-specific fields (U5)

- Add-on ID: `provenance-lens@gwamoniak.github.io` (pinned in `manifest.json` `browser_specific_settings.gecko.id`; choose the final ID BEFORE first submission — it cannot change afterwards).
- Minimum Firefox version: 128.0 (pinned as `strict_min_version`; 128 is where `optional_host_permissions` — required by the per-site scan opt-in — lands, and it also covers the older event-page and `action.openPopup` floors).
- Summary (250 chars max): the shared Summary above fits unchanged.
- Categories: Privacy & Security. License: MIT OR Apache-2.0. Source code: the public repository URL (AMO reviewers may ask how to build the WASM engine — point at `extension/README.md` and `.claude/skills/wasm-packaging/SKILL.md`; the engine builds reproducibly from source with wasm-pack).
- Reviewer notes (paste into "Notes for Reviewers"): all verification is local WASM; image requests are for selected files and opted-in scans. Comparing a download makes no new image request. No remote code, no analytics; `wasm-unsafe-eval` CSP exists solely to instantiate the bundled engine.

## Pre-submission checklist (lens-release runs this; maintainer presses publish)

1. `cargo test --workspace` green (includes the wording-sync audit) and `node scripts/wasm_smoke.mjs` passing.
2. Versions in lockstep: root `Cargo.toml` `[workspace.package]` and `extension/manifest.json`.
3. `CHANGELOG.md` entry for the version.
4. Match the exact reviewed certificate content in the packaged evidence. Compare upstream trust separately and review any change before adopting it; never ship a test CA.
5. `sh scripts/package_extension.sh` → zip builds from a clean tree; record sha256 and size in the ExecPlan's Artifacts.
6. Complete the [installed-browser matrix](P4_TESTING.md) on the exact packaged ZIP, including native permissions, restart and rollback. See the [P6 review checklist](reviews/P6_RELEASE_CANDIDATE.md).
7. Any release touching signature-validation code: maintainer cryptography sign-off recorded in the Decision Log first.
