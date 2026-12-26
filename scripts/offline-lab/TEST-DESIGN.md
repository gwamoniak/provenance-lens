# Offline regression design

Goal: distinguish verification errors, expected changes in trust or file bytes, and access failures. Keep a browser-only test, actual extension checks and the native CLI independent. Nothing in this kit needs a vendor service. Record unavailable layers as NOT RUN.

## Run the release checks

The downloaded lab is self-contained. Open START.html, not the source template. For a build from source, prepare Rust, wasm-pack, Node 24 and the locked dependencies as described in the repository README. Use the same Playwright version as CI. Install the browsers once while online (on Linux add `--with-deps` if needed):

    npm install --prefix target/browser-tests --no-save playwright@1.62.1
    npm install --prefix target/p4-tools --ignore-scripts --no-save typescript@5.9.3
    node target/browser-tests/node_modules/playwright/cli.js install chromium firefox

Set `NODE_PATH` in the same terminal: `export NODE_PATH="$PWD/target/browser-tests/node_modules"` (Mac/Linux) or `$env:NODE_PATH="$PWD/target/browser-tests/node_modules"` (PowerShell). Stop any manual lab server on port 8917. From a clean committed checkout:

    cargo build --locked --offline -p provenance-cli
    node scripts/offline-lab/cli-check.mjs target/debug/lens
    node scripts/package.mjs extension
    node scripts/package.mjs npm

Use `target/debug/lens.exe` on Windows. For an uncommitted rehearsal, append `--development --offline-lab` to each packaging command. Plain `--development` skips the lab and cannot produce a release candidate. The lab always requires reviewed extension anchors, even when testing the npm engine, which supplies no anchors itself.

Each package runs the browser tests on its extracted engine before producing a candidate in dist. The kit is a sibling of the archive, never part of it. To repeat only the browser checks, run `node scripts/offline-lab/test.mjs <package-output-directory>` with the directory containing artifact-evidence.json and offline-lab. Chromium and Firefox load the file offline. The separate preview control check permits only the local test page. This does not automate the extension menu.

## Before release

For review before tagging, run **ci → Run workflow** on the exact review ref and select **review_bundle**. Leave model fields blank. After the **test** job passes, download **review-<commit>-<run-id>-<attempt>**. The download contains the two tested archives under `extension/` and `npm/`, matching per-package and browser reports, `candidate-evidence.json`, and the portable lab under `extension/offline-lab/`. No tag or publication is required. The parallel audit job is a separate check; a downloadable bundle is not advisory clearance.

Wait for **ci / test** on the exact tag push for a release candidate. Branch pushes, PRs and manual runs exercise the same package tests. Failed tests or a mismatched pair block the archive upload. Standard runs retain **offline-lab-<commit>** and **offline-lab-evidence-<commit>**; these two downloads alone do not include installable packages. Tag pushes also provide **tested-candidates-<commit>**. The old P4 development download is for historical builds only. Compare the inner archive hashes with the paired evidence and each package's `artifact-evidence.json` using `shasum -a 256 <archive>` on Mac or `Get-FileHash <archive>` in PowerShell. Do not use the outer artifact hash or substitute a later rebuild.

CI does not publish or prevent out-of-band manual uploads. A passing run is not release approval. Native permission dialogs, installed-browser acceptance, macOS testing and any required trust review are separate.

## What the tests establish

| Test | Constant | Variable | Acceptance |
|---|---|---|---|
| Signed JPEG, PNG, SVG and watermark declaration | File bytes, verifier | Bundled vs synthetic signer trust | Tampered under bundled trust; Verified only in the isolated test. Trusted claims are hidden on validation failure. |
| Corrupted manifest or changed content | Matching test trust | Damaged file | Tampered even with the test root. No verified credential summary. |
| Original and stripped PNG | Appearance | Embedded credential | SHA-256 differs; the stripped file has no C2PA signal. No assertion about why a real file lost metadata. |
| Plain and stripped JPEG | File bytes | Filename and construction history | Equal SHA-256, both Inconclusive. |
| Declared watermark | Signed metadata | Verification configuration | Declaration only when trusted. Independent pixel check is not evaluated in WASM. |
| Page-local PNG | Bytes | Local file vs live blob vs revoked blob | Live reads agree under the same trust. A revoked read gives a recovery message, not a new verdict. A fresh blob works. |
| Native watermark controls | Native default CLI | Clean control vs two reference payloads | Inconclusive, Indicated, Indicated. Not included in the 24 browser checks. |

The browser lab uses the unmodified WASM bytes and the generated JS binding from a hash-checked package archive. Only the binding's initialization receives embedded bytes. It runs the 12 cases in the repository's manifest.tsv with two trust inputs, never changing the extension. The four expected test-signer successes in this fixed corpus must be untrusted under the bundled list. Tests check the verdict, C2PA status, visibility of claims and the absence of independent watermark detection. The exported JSON covers these checks only.

## How to add a test

1. Start with a synthetic or explicitly permitted source. Write down what observable property changes and what stays the same. For an original and preview, preserve the actual downloaded bytes. Never use a screenshot to represent a signed original.
2. Use the repository's vector generator for controlled signed, stripped and modified variants. Keep the matching test CA and catalogue together. A generator run re-signs the corpus; use a scratch checkout. Never replace the extension trust file.
3. Record filename, digest, byte length, MIME, origin or generator, signing time, expiry and expected C2PA finding for each trust profile. Check the real verifier against the recorded answers. Do not copy the verifier's output into the expected column as a substitute for review.
4. Keep consented private vendor files out of the shared kit. For repeatability run on two machines with the same package and record engine and anchor hashes. A difference requires checking MIME, date, trust and build identity before attributing it to a platform.

## Repository checks, from a prepared checkout

No download is needed for the Node helper tests. For Rust, provision the pinned toolchain and crate cache before disconnecting. Use the actual extracted package directory for WASM and installed-worker checks. Do not substitute an unrelated extension/pkg folder.

    node scripts/inspect_test.mjs
    node scripts/page_blob_test.mjs
    node scripts/background_test.mjs
    node scripts/scan_support_test.mjs
    node scripts/package_checks_test.mjs
    node scripts/calibration_audit_test.mjs
    cargo test --workspace --locked --offline
    cargo test -p provenance-core --no-default-features --locked --offline
    cargo build --locked --offline -p provenance-cli

The CLI checker reads the repository's fixtures and trust list, not personal files. It checks JSON and exit codes separately for each file.

The existing installed-worker test uses a seeded selection. The browser scan test simulates messaging. Neither proves native menu selection or the permission prompt. Use the manual card for those. Offline tests do not establish trust-list freshness, live Gemini behavior, SDK approval or GitHub Actions results.
