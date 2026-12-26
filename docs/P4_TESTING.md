# Installed package test card

Use a disposable browser profile. This is a development handoff, not a release. No Rust, Git, signing keys, model or account is required to load the ZIP. Leave all OS and extension trust stores unchanged.

## Mac or Windows install and rollback

1. Ask the maintainer for the exact commit and Actions run. For pre-release testing, use **review-<commit>-<run-id>-<attempt>** from a manual **ci** run with **review_bundle** enabled and a successful **test** job. Extract the outer artifact and enter its `extension/` folder for the inner ZIP, `artifact-evidence.json` and `offline-lab/`. The `npm/` folder contains the companion TGZ, not a browser extension. On a tag run, get the ZIP from **tested-candidates-<commit>** and its matching reports and lab from that same run's **offline-lab-evidence-<commit>** and **offline-lab-<commit>**. Older **development-extension-<commit>** downloads on the P4 branch are historical and cannot substitute for a later build. A standalone lab contains no installable extension.
2. In that directory, on Mac run `shasum -a 256 provenance-lens-0.3.0.zip`; on Windows use `Get-FileHash .\provenance-lens-0.3.0.zip`. Compare the entire result with **artifact.sha256**, not wasm.sha256. Check **source_commit**, **source_dirty: false**, **kind: extension** and **anchors.reviewed_content: true**. Stop on mismatch. The hash identifies the bytes, not who produced them.
3. Extract the inner ZIP into a **new permanent folder**, e.g. Documents/Provenance-Lens/0.3.0-<first-eight-commit-characters>. Do not reuse Downloads, target, a temporary folder, or an earlier install. Keep the prior folder. Confirm `manifest.json`, `pkg/`, both licenses and `build-evidence.json` are there. Check the latter's commit against the external evidence.
4. Disable older copies. In Brave open `brave://extensions`, or in Chrome `chrome://extensions`. Turn on **Developer mode**, choose **Load unpacked**, select the folder that contains the manifest, and pin the toolbar action. In Firefox ≥128 use `about:debugging` → This Firefox → Load Temporary Add-on → select the manifest. Temporary Firefox installs disappear on restart; reload explicitly and record this limitation.
5. In the popup, inspect `offline-lab/samples/stripped.png`. Compare the receipt's package version, WASM SHA-256, C2PA version and trust SHA-256 with the evidence (version, wasm.sha256, engine.c2pa, anchors.sha256). Expect Inconclusive, not proof of authenticity. A version number alone does not identify a build.
6. Rollback: stop scanning, remove test host grants, disable this copy, re-enable the previous folder (or reload its manifest) and repeat step 5 against its evidence. Never enable both copies at once.

## Manual checks

Open `offline-lab/START.html` to run 24 offline checks. For the installed page checks, stop any other server using 8917. From the **offline-lab** folder with Node 24 installed, run `node serve_testpage.mjs`, then open http://localhost:8917/ (use localhost, not 127.0.0.1). No npm install is needed. Stop with Ctrl+C.

- With scanning off, right-click valid_signed.png → **Verify provenance with Provenance Lens**. Expect TAM, untrusted synthetic signer. Check stripped.png → INC. Only the isolated lab can verify the synthetic signer. Record the actual toolbar badge and popup.
- On **Image lifecycle**, create a page-local preview. Verify via the native menu. Compare with the downloaded signed sample: same bytes. Revoke the preview, verify again and expect Not examined with a download fallback. A fresh preview must recover.
- Open the second tab. Start a delayed verification in A, then select the unsigned sample in B before A finishes. B must remain selected. Try **Alternate bytes** and Verify again: compare retrieval times and hashes, not displayed pixels.
- Deny a scan request in a fresh profile: no pills. Then grant localhost. The no-CORS image on the main page should initially be unexamined. Click its pill, grant just the image host and verify. Open http://127.0.0.1:8917/ separately: scanning must still be off there.
- On **Resource checks** use a large viewport. Confirm 60/60 visible. With scanning on, run 60 delayed checks, stop during the delay and check no late pills return. Repeat with site access revoked during the delay. Re-enable, try Recovery, then the two 24 MiB blobs. Record elapsed time and browser memory before and during each workload. The input bound is not a process memory limit.
- Activate a scan pill, retry from the popup and stop scanning. The scan-owned selection must clear. Verify an image explicitly again. Fully quit and reopen the browser, check the toolbar popup and a new verification. Record restart and rollback separately.
- Optional Gemini: use only your own consenting share and original, first with scanning off, then on. Privately note retrieval times, both lengths, digests, MIME hints, trust date and C2PA statuses. A readable result or actionable access fallback is expected, not a particular verdict. Do not share links, tokens, private files, screenshots or full receipts.

Report OS/build, browser/version, commit, ZIP SHA-256, permissions, badge, popup, restart, rollback, limitations and steps to reproduce. Mark anything not tried **untested**. Do not treat an automated worker restart as a browser restart.

## Maintainers only

Before a clean candidate, follow TEST-DESIGN.md in the lab. For declaration checking install the test-only compiler from the repository root:

    npm install --prefix target/p4-tools --ignore-scripts --no-save typescript@5.9.3

Run `node scripts/fixture_browser_test.mjs EXTRACTED` with the Playwright setup in TEST-DESIGN.md. This uses a page harness, not a native grant. On Windows it samples a disposable browser process tree. Use `PROVENANCE_TEST_BROWSER` for Brave; unset it for the standard Chromium + Firefox gates.
