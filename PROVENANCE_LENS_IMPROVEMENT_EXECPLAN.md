# Provenance Lens improvement plan for reliable browser evidence and a reproducible 0.3.0 candidate


## Purpose / Big Picture


A user inspecting a Gemini share should be able to answer three questions. Which file did the extension check? Does the downloaded original match the preview? What did the signer declare, and which checks actually ran? The first milestone restores confidence in the automated tests. The next prevents the popup from displaying the wrong selection. The first new feature then connects an online inspection to a local download without uploading either file.

This plan follows [the N0–N6 plan](PROVENANCE_LENS_NEXT_EXECPLAN.md). Keep [the original decision log](PROVENANCE_LENS_EXECPLAN.md) authoritative for approvals. Maintain the four living sections below at each stopping point following the house guidance in `../solid-broccoli/PLANS.md`. Milestone labels P0–P6 grant no authority to merge, publish, deploy, change trust, or enable network checks.


## Progress


- [x] 2026-12-20 15:27 UTC — Checked local history, current uncommitted changes, remote main, Actions logs, build inputs, verification paths and outstanding N-series gates.
- [x] 2026-12-20 15:27 UTC — Ran six Node suites and formatting. Retested the archived extension in Brave and its twelve WebAssembly fixtures. Reproduced the missing-module failure and two stale-result cases. Fresh native build blocked by missing Windows linker.
- [x] 2026-12-20 16:40 UTC — P0 local implementation. Digest helper extracted, package inclusion required, CI precondition added and clean-source checks passed. Fresh Linux builds and installed-worker checks passed.
- [x] 2026-12-20 — P0 committed-candidate [CI run 50651722953](https://github.com/gwamoniak/provenance-lens/actions/runs/50651722953) passed for `54245dd`, including the installed worker. Windows native build still needs the MSVC tools.
- [x] 2026-12-20 16:40 UTC — P1 implemented and tested locally. Ordered selections, scoped retries, sanitized labels, cleanup and interrupted-worker recovery.
- [x] 2026-12-20 16:40 UTC — P2 investigation only. See [audit, certificate delta and maintenance findings](docs/reviews/P2_INVESTIGATION.md).
- [x] 2026-12-20 — P2 maintenance implementation prepared locally. Audit and parser checks report separately. Review drafts get a recoverable handoff. Bundle validation rejects malformed and duplicate DER before replacement. Patched JSON, URL and rustix in the tracked lock.
- [ ] P2 external acceptance — validate maintenance workflows on the candidate ref; review the independent SDK and certificate branches before any merge.
- [x] 2026-12-26 — P2 implementation: repaired maintenance, exercised both parser targets locally and prepared independent trust and SDK reviews. The validation branch adds read-only live checks and exercises the scheduled audit/fuzz job on push.
- [x] 2026-12-26 — P3 implemented and tested locally on `codex/p3-preview-comparison`. Compare a completed page check with a local download, inspect the evidence and optionally save a redacted summary. Manual assistive-technology and live site checks remain.
- [x] 2026-12-26 — Offline lab source, native checks and automatic browser gates for both packaged engines added locally. See [reproduction and release procedure](scripts/offline-lab/TEST-DESIGN.md). GitHub execution pending.
- [x] 2026-12-26 — P4 implementation and local automated rehearsal on `codex/p4-installed-package`. [Portable test card](docs/P4_TESTING.md) and [measurements](docs/reviews/P4_INSTALLED_PACKAGE.md).
- [ ] P4 acceptance — clean branch CI artifact, real native menu, grants, browser restart and rollback on Windows Brave, macOS Brave/Chrome and installed Firefox. Live Gemini remains a private opt-in exercise.
- [x] P5 — Implemented the native holdout probe-to-audit workflow on `codex/p5-calibration-evidence` from green main `fe8e9a5`. See [the holdout instructions](docs/CALIBRATION.md#prespecified-holdout-workflow-p5).
- [ ] P5 measurement acceptance — independent reviewed clean holdout and genuine bzh-positive sensitivity study. No new claims or integrations authorized.
- [x] P6 — Reconcile documentation and prepare the clean paired candidate and [review checklist](docs/reviews/P6_RELEASE_CANDIDATE.md) on `codex/p6-release-candidate` from green main `847c460`.
- [ ] P6 release authorization — retain exact candidate CI, disposition applicable advisories and complete the installed-platform matrix before publication.


## Context and Orientation


The working directory is the repository root, `D:\sandbox\projects\provenance-lens` on this machine. Local `main` is `6cb516d`, 18 commits ahead of GitHub `main` at `4445872`. Local `codex/blob-image-verification` points to `ff2ef3c`, the pushed Brave worker fix one commit beyond local main. Before this plan, ten modified files and three untracked files comprised the local blob work. GitHub had no matching blob branch in the branch search. A checkout of the Brave branch alone omits those edits. Version 0.3.0 is a development candidate.

Preserve that work where it is. Before implementation, review `git status --short --branch`, `git diff` and the untracked files. Keep the existing blob work as a distinct change when committing is authorized. Treat P0 as a focused fix atop the Brave implementation. Start subsequent feature branches from a clean local main once their prerequisites have been integrated, or explicitly document a dependency on an unmerged parent. Never recreate the blob implementation from the older main. Compare with `git diff main...HEAD` for committed changes and `git diff` separately for work in progress.

The shared Rust engine combines evidence in `crates/provenance-core/src/pipeline.rs`. C2PA is the signed content-credential standard. Only a trusted credential can establish the Verified tier. The command-line tool in `crates/provenance-cli/src/main.rs` can also run native pixel detectors. The browser uses the WebAssembly (WASM) build in `crates/provenance-wasm/src/lib.rs`. Its current detector coverage is C2PA only. A Google credential that declares AI generation and a separately detected SynthID watermark are different observations. The screenshots establish what the interface showed on two files of different sizes and hashes. They do not establish which bytes the shared page provided or whether one file was derived from the other.

The browser worker in `extension/background.js` receives menu clicks and messages, limits concurrent work, and writes the last report to session storage. An HTTP(S) image is fetched anew. A `blob:` URL identifies temporary data available inside a page. The uncommitted `extension/lib/page_blob.js` reads a current same-origin image in the top-level page using browser-isolated extension code. `extension/content/scan.js` controls per-image badges. `extension/inspect/evidence.js` computes a SHA-256 digest, a fingerprint of exact file bytes, for local receipts. The popup has no equivalent online fingerprint yet.


## Surprises & Discoveries

The P3 archive contained an incidental `pkg/.gitignore` from recursive copying. A negative inventory assertion reproduced this. P4 stages an explicit runtime list and checks every extracted file and digest. The old fixture also predicted Verified for an untrusted synthetic signer. The portable page now shows production and isolated test trust separately.

P3 regression tests initially reproduced two gaps: a text file named `svg` received an SVG hint and the selected page result lacked the byte count needed to compare files. A real dotted suffix or explicit SVG type now supplies the hint. Only explicit selections and detail requests collect comparison metadata.

The default branch's CI lacks manual dispatch. The existing maintenance workflows may open draft PRs. Rehearse upstream discovery without invoking the writing steps. Preserve prior parser logs in separate run directories.

The lab's negative control produced 20/24 even though the four affected verdict labels matched. The table now names mismatched layer findings separately from verdict mismatches.

**Implementation update.** The clean-source failure and both selection failures below are now regression cases. Windows lacked the native linker, so the existing Fedora WSL environment provided a separate Rust build. The fresh lockfile audit identified 16 matches across seven packages. Upstream marks both earlier Verimago keys untrusted. Do not distribute an updated bundle without reviewing the historical trust transition.


**The pushed branch fails a clean build check.** [Run 36328295280](https://github.com/gwamoniak/provenance-lens/actions/runs/36328295280/job/108645204671) passed formatting, lint, both Rust suites and the independent registry test, then failed at the JavaScript helpers. WASM and browser steps were skipped. The path is `scripts/inspect_test.mjs` → `extension/inspect/evidence.js` → `extension/lib/engine.js` → `extension/pkg/provenance_wasm.js`. The test only needs the digest helper. The static dependency pulls in a generated module that Git ignores. The local file masked the problem. A fresh copy of the test with the source libraries and no generated package reproduced it. CI builds into `target/ci-wasm` later, so moving one line of the workflow alone will not repair the import.

    ERR_MODULE_NOT_FOUND  extension/pkg/provenance_wasm.js

**Two selection failures were reproduced in memory.** I reused the copied-storage and delayed-read fakes from `scripts/background_test.mjs`. These are worker policy reproductions, separate from the installed Brave test. Start a slow blob menu check A, finish a newer HTTP menu check B, then release A. Last result returns to A. Separately, show a scan result, run popup retry, then disable scanning. The stored retry loses the owner that the cleanup code looks for. The fake verifier supplies the word “verified” in this transcript.

    after new selection       https://cdn.example/new-selection
    after delayed completion  blob:https://page.example/slow
    owner after show          { tabId: 7, token: 'token-1' }
    owner after reverify      undefined
    stored after stop         verified

**A successful scheduled job hid failed checks.** [Run 49418097324](https://github.com/gwamoniak/provenance-lens/actions/runs/49418097324/job/152110937523) ran on older remote main. Its log reported three advisories and a missing `fuzz/corpus` directory. Both commands exited 1. Its status cannot validate this candidate. The present workflow enforces fuzzing but still names that ignored directory without creating it. The advisory step is explicitly nonblocking.

**Trust maintenance needs two independent repairs.** [Trust refresh](https://github.com/gwamoniak/provenance-lens/actions/runs/46761135823/job/143049713749) and [SDK update](https://github.com/gwamoniak/provenance-lens/actions/runs/49462779933/job/152263712733) pushed review branches, then GitHub refused automated pull-request creation. The SDK job also logged a compile failure for candidate 0.92.8 because the `Trust` type lacked `user_anchors`. The reviewed pin is still 0.90.13. Separately, the current ref's update script removes the exact-version marker and only stages the manifest. The receipt also hardcodes the SDK version. These are three opportunities for the package, tests and report to disagree.

**Two small boundary checks failed.** In an in-memory probe, appending an unfinished PEM certificate block to the reviewed bundle still returned `reviewed_content: true` in `scripts/package_checks.mjs`. The validator counts complete blocks and ignores the trailing fragment. This establishes a packaging validation gap only. Also, `fileHint({name:"svg", type:"text/plain"})` returned `image/svg+xml` because the filename parser accepts a bare word as an extension. No arbitrary XML inference should follow from that name.


## Plan of Work


### P0 — Restore a clean, reproducible test run


Move the existing Web Crypto `sha256(bytes)` helper into a tiny standalone module such as `extension/lib/digest.js`. Import it directly from `extension/inspect/evidence.js` and `extension/lib/engine.js`. Check all consumers before removing any re-export. Include the new module in the required-file list in `scripts/package.mjs`. Keep static imports for worker dependencies. Reintroducing dynamic imports would revive the Brave error. Leave the local inspector unit test usable before any WASM build.

Run the helper commands below in a fresh checkout without `extension/pkg`. Do not remove the user's existing generated files. In CI, confirm the absence of that directory before the helpers. After building, exercise the actual generated module using the existing browser tests. In the same workstream, document the Windows prerequisite check in the README. This review found Rust 1.97.1 and the WASM target, but the MSVC linker was unavailable even outside the sandbox. Check the Visual Studio C++ x64 build tools and Windows SDK in a developer shell before altering Rust dependencies. On Mac check the Apple command-line build tools. Keep these environment checks separate from the JavaScript defect.

Done when a fresh checkout passes the inspector test with no generated engine, a clean build provides all package files, and one authorized CI run on the actual candidate completes through the installed-worker step. Record its commit, run link and skipped jobs. Local native evidence stays open until a toolchain-equipped run passes.


### P1 — Make the user's last selection authoritative


In `scripts/background_test.mjs`, add both failing sequences above before changing the implementation. Cover both HTTP and blob retries. Include reverse completion, the same URL with new bytes, two tabs, a previously selected image becoming unavailable, and a delayed storage operation. In `extension/background.js`, assign a monotonically increasing selection number when a valid menu selection, popup retry or explicit badge click starts, before slow work. Passive scans must never claim the popup. Keep the existing global “Last verification” model for this slice. Serialize publication of the session entry and badge, check the selection before each asynchronous side effect and prevent a late completion from reopening the popup. Keep per-observation identity for precise cleanup. Guard the popup's direct retry response in `extension/popup/popup.js` too, so it cannot overwrite a newer storage notification.

Carry the original scan owner through retry and revalidate the active tab/document, scan token and permission where applicable. If a scan session has ended or the worker cannot reconstruct the required binding, show the existing recovery path. Preserve independent right-click checks. Test stop, revoke, tab close, reload to the same URL, and worker restart during a retry. Expire retired blob context and avoid retaining full share URLs, query strings and tokens beyond the lifetime needed to retry. Display a sanitized source label. Keep private retry data out of exported receipts, page markup and logs. Inspect content-script replies for unnecessary page context.

Done when B remains visible after A finishes, the badge and popup describe the same selection, stopped scan results disappear even after retry, and another tab's unrelated explicit observation survives cleanup. Confirm both the interrupted job and the next ordinary file behave correctly. The existing two-active/50-waiting bound, 25 MiB limit, 15-second read timeout and opt-in per site remain intact. A read timeout does not bound synchronous WASM execution.


### P2 — Recover maintenance and review trust changes separately


Begin the investigation alongside P0. Keep operational fixes, new certificates and any SDK migration independently reviewable. The first deliverable is a working way to detect and hand off changes without granting broader repository permissions.

In `.github/workflows/ci.yml`, create a writable corpus directory before the manifest fuzz command. Keep the tracked `fuzz/corpus_seed` as a read-only source of starter inputs. Fuzzing repeatedly feeds varied inputs to the parsers. Require both the 300-second manifest target and the 60-second registry target to start, execute inputs and exit successfully. Keep separate step outcomes, record target, iterations, elapsed time and failure artifacts, and flag missing input directories before spending time compiling. Ensure an audit failure appears in the job summary even while its policy remains advisory. Exercise the candidate workflow on an authorized supported ref. A schedule uses the default branch, which is currently behind.

The older audit named `curve25519-dalek 4.1.3` (RUSTSEC-2026-0620), `rsa 0.9.10` (RUSTSEC-2023-0071) and `tract-nnef 0.21.10` (RUSTSEC-2026-0217). All three versions occur in the local lock. Re-run the audit on this exact lock and trace the enabled dependency paths separately for the browser, CLI, optional model and log tool. Record the affected operation, applicable platform, enabled features, existing safeguards, upgrade alternatives and owner for each. A version match alone does not establish exposure. Keep the exact model digest check and the no-network Rust core. Escalate unresolved applicable issues to the maintainer before release and record the disposition of any remaining warnings.

In `.github/workflows/trust-list-refresh.yml` and `.github/workflows/c2pa-bump-check.yml`, handle a pre-existing branch without a pull request. First check whether a review is already open for the exact branch and base. If GitHub refuses creation, put the comparison link, tested revision, reason and manual review action into a single deduplicated issue or job summary. Preserve a visible incomplete state. Avoid repeated branch or issue creation on rerun. Do not automatically change repository permissions. Test unchanged input, changed input, blocked creation, an existing branch without a PR, a present PR and upstream read failure using local fixtures or workflow dry runs. A failed upstream read should be distinguishable from “no change”.

For trust review, compare decoded certificate bytes individually and list subjects, fingerprints, validity, usage and the source revision. The bundle dated 2026-07-27 contains 28 unique certificates. The [official list](https://github.com/c2pa-org/conformance-public/blob/main/trust-list/C2PA-TRUST-LIST.pem) at Git blob `7a21aec3f3f563c3da7dd673b5f844c84da3e5eb` contained 34 in this read. Eight were added and two removed relative to the bundle. Two Verimago subject names occur on both sides with different bytes. Look up the reason before treating these as replacements. Recheck the list at implementation time. The previous “30 versus 28” note is historical.

In `scripts/package_checks.mjs`, reject unmatched or nested PEM delimiters, extra malformed blocks and duplicate certificates. Permit the existing subject lines and provenance header. Extend `scripts/package_checks_test.mjs` with malformed, duplicate, reordered, empty, line-ending and test-CA cases. Review `scripts/update_trust_list.sh` for equivalent candidate validation before replacement. Rehearse on an isolated copy. Only a reviewed trust update may change the shipped PEM and its approved content digest together. Test signed fixtures under isolated test trust, production trust and missing anchors. Capture which outcomes changed and why.

For a separate SDK trial, preserve `=x.y.z`, update the corresponding `Cargo.lock`, and review the resolved dependency diff. Verify how the candidate SDK accepts explicit anchors before changing `crates/provenance-core/src/layers/c2pa.rs`. Prove trusted, untrusted, missing-anchor, expired, modified and malformed cases. Check that the selected features keep HTTP clients and OpenSSL out of the core. Generate the receipt's SDK identity from the resolved build or fail packaging on disagreement with `extension/lib/engine.js`. An unpublished branch that cannot compile must be labeled as such. Require the maintainer's dated sign-off in the original decision log before merging signature-validation, trust-list or inclusion-proof changes. Keep the reviewed baseline available while trials are pending.


### P3 — Compare the shared preview with the downloaded original


This is the first proposed new feature after P0 and P1. It answers the Gemini question even if preview and download have different credentials. Add an explicit “Compare with downloaded file” action beside a completed result. Open the existing local inspector with a reference to that observation. Pass only an opaque observation identifier, resolve it in extension session storage, and fail clearly if the selection changed or expired. Do not put an image URL, filename or bytes in the link. Add no history database, remote lookup or new extension permission.

In `extension/background.js`, compute SHA-256 over the exact bytes supplied to the verifier for explicit checks and detail requests. Reuse P0's digest helper. Preserve the byte count, effective media hint and source, retrieval time, source kind, engine identity, anchor identity and report for that same examination. Avoid hashing every passive thumbnail and avoid retaining bytes after use. A badge click currently performs a fresh examination. Label the time and use that single observation for the comparison. Never silently refetch A while the user chooses file B.

In `extension/inspect/evidence.js`, compare the two digests first and retain `compareReports` for signed findings and unavailable layers. Use `extension/lib/report_view.js` for plain-text rendering in both interfaces. Show byte equivalence and credential status separately. For equal digests and different conclusions, expose differences in the media hint, engine and trust configuration. If all of those match, flag a reproducibility issue and preserve both observations for local inspection. For different digests, explain that the bytes differ and the relationship between files remains unknown. Neither result proves editing, stripping, authorship or intent. Keep the existing two-local-files mode and unsigned v1 receipt contract. Offer a separate redacted comparison export only after its preview and privacy tests pass.

Fix `fileHint` to require an actual dotted suffix in the basename. A file named `svg` with type `text/plain` must not receive the SVG hint. Retain explicit SVG MIME and case-insensitive `.svg` support. Keep the distinction between an unavailable check and an examined file with no signal prominent in the result. In an isolated test, the current WASM returned Inconclusive for both plain JPEG and unrecognized bytes, with distinct C2PA statuses. Likewise an untrusted but mathematically valid signature and a file with a mismatched content hash both returned Tampered with different detail. Present those reasons clearly next to the approved wording. If a stable machine-readable reason is needed, propose an additive field in `crates/provenance-core/src/json.rs` with tests and trust review. Avoid deriving trust from English text. Keep the four canonical verdicts, precedence, CLI exit codes and Verified-only claims unchanged.

Acceptance uses these independently reproducible scenarios. Use the existing test-only CA solely in an isolated test configuration.

- The same signed JPEG over HTTP, as a page blob and as a selected file has the same digest in all three. With matching engine, trust and media hint, the reports agree.
- `valid_signed.jpg` versus `stripped.jpg` produces different digests, proof versus no signal under test trust, and no implication of derivation. Under production trust the synthetic signer remains untrusted.
- `content_tampered.jpg` produces the validation failure reason. A revoked blob has no file verdict. An unsupported input clearly reports the unavailable check.
- `manifest_declares_watermark.jpg` shows the signed declaration under test trust and the independent pixel check remains unavailable in WASM. A Google AI source claim should be read only from a trusted credential.
- Clear or replace A while B is reading. The prior comparison never comes back. An expired session offers local inspection. Offline comparison makes no new network requests. Screen-reader status and keyboard navigation work at 200% zoom. Test hostile names and hide inactive buttons including the empty host-access button shown in the reported popup. Check the CSS rule `.scan-button { display: block }` against the HTML `hidden` attribute in a real browser.


### P4 — Test the installed package and make Mac handoff repeatable


Build on `scripts/serve_testpage.mjs` by adding a local blob fixture, revoke button, delayed responses, two tabs and an example where a URL returns different bytes on the next request. Give the fixture page separate expected outcomes for production and test trust. The current captions assume test trust. Package tests should leave production certificates untouched. Add the P1 sequences to `scripts/background_test.mjs` and extend `scripts/extension_worker_test.mjs` to compare byte hashes. That installed test currently seeds the selection through session storage. It never clicks the native image menu. The existing `scripts/scan_browser_test.mjs` substitutes message transport. Retain both fast checks and document where real browser actions are still required.

On each clean candidate, run installed Chromium automation on the extracted archive and the existing Chromium/Firefox inspector and page tests. Record a separate manual row for Windows Brave, macOS Brave, macOS Chrome and an installed Firefox build. For every row capture OS, browser version, commit, ZIP hash, permission outcome, observed badge, popup, restart outcome and any limitation. Click the actual image menu, grant and deny permission, approve a separate image host without enabling its page scans, stop and revoke while reads are pending, and restart the browser. Confirm that a real toolbar popup works after restart. Firefox's earlier background-running observation left its installed popup unconfirmed. Keep explicit “untested” rows for unavailable platforms.

For a live Gemini check, use a consenting tester's own share and original download. Record two byte counts, digests, MIME hints, trust date and C2PA statuses privately. Reproduce the original right-click action with page scanning off, then repeat with opted-in scanning. The expected outcome is a correct report for readable bytes or a useful fallback. A positive detection is never required. Do not commit the share URL, screenshots containing tokens or private image files. Genuine vendor fixtures require permission to retain them.

The old `target/package-dZb0ru/extracted` directory was absent at review time while the matching ZIP remained in `dist`. Keep `target` disposable. In `scripts/package.mjs`, print the ZIP path and SHA-256 and explain that people testing unpacked extensions should extract to a stable versioned folder outside build caches. Offer a downloadable development ZIP via CI artifacts for authorized branch builds. Include both licenses and the matching evidence file. Test the decoded archive against an explicit file inventory so incidental files cannot enter through recursive directory copy. Record engine versions and refuse unidentified/test trust in normal builds. Test the packaged npm library in a fresh consumer directory with its JavaScript and type declarations. No store or npm publication is part of these steps.

Done when a tester with the reviewed ZIP can install it on Mac without a Rust toolchain, identify the installed build, reproduce the local scenarios and restore the preceding version by re-enabling its separate folder. Make resource tests observable with a fixture containing more than 52 visible images. Confirm the global limit of two active checks and 50 waiting, bounded overflow, responsive stop, and successful recovery. Measure total memory and elapsed time on two near-limit blobs and a long page. Record per-browser measurements before proposing a worker redesign. Base64 transport and extra copies mean the 25 MiB input cap is not a total memory cap.


### P5 — Make accuracy claims reproducible and decide what to research next


Keep this work independent of the browser reliability fixes. The existing `crates/provenance-core/examples/measure_fpr.rs` produces totals by file. The audit in `scripts/calibration_audit.mjs` accepts per-source results supplied separately. Close that gap by emitting an optional machine-readable row for each prespecified input and detector from the production probe. Link the sample digest, source ID, run ID, code revision, detector, exact model digest when applicable, outcome and reason. Use the existing bounded decoder and a bounded file read. Record decode errors and unavailable models separately. Never let a skipped source vanish from the denominator report.

Make the audit join each result to the preselected original by digest, guard against duplicate rows and missing requested detectors, and record how many planned checks completed. A low-resolution sibling and an original can share a source ID. Matching only by source ID cannot tell which was measured. Add a deliberately swapped sibling to `scripts/calibration_audit_test.mjs` and require rejection. Publish per-detector hits, negatives, unavailable, missing, total and coverage. Keep the aggregate tier compatible while showing which native detector ran in a partial examination.

Follow [the calibration record](docs/CALIBRATION.md). Freeze the threshold and split by source before evaluation. Review licenses, source independence, clean labels and near duplicates. For an upper false-positive bound below 0.1% with one-sided 95% confidence, zero hits in 3,000 independent completed clean trials gives approximately 0.09981%. Use the exact bound for nonzero hits. Missing or unavailable cases block that target under the existing audit policy. Genuine bzh-generated positives need a separate sensitivity study. Historical proxy images and a passing model smoke test cannot establish it. Block new accuracy claims while this evidence is missing.

Keep `crates/provenance-core/src/layers/registry.rs` disabled. The operator prototype in `crates/provenance-log` can verify a log using an independently supplied operator key. Deployment, real-world registrant identity and a client remain separate decisions under [the registry plan](PROVENANCE_LENS_REGISTRY_EXECPLAN.md). If a local pilot is approved, replay an isolated signed snapshot with a pinned public key, previous checkpoint, altered history, low-detail images, near matches and unrelated controls. Measure matching quality at the source level, count ambiguous matches and require a trusted AI declaration before any indication. The strongest possible registry result remains Indicated. Do not send images or perceptual fingerprints anywhere in this phase.

Keep Claude text checks and SynthID conditional on documented verification access, suitable fixtures, measured limitations and explicit consent for any new data flow. Retain the six unsigned flower SVGs as negative controls. Follow [the Claude capability record](docs/CLAUDE_MARKS.md), [Claude plan](PROVENANCE_LENS_CLAUDE_MARKS_EXECPLAN.md) and [SynthID plan](PROVENANCE_LENS_SYNTHID_EXECPLAN.md). Recheck vendor availability when considering that work. This review did not research new vendor contracts.


### P6 — Prepare one candidate people can identify and reproduce


Replace competing “Latest” paragraphs with one dated status section in `development_status.md` and move older statements under a history heading. Link the current sequence from `CLAUDE.md` and `README.md`. Correct `docs/MANUAL.md`, `docs/STORE_LISTING.md` and `extension/README.md` using observed behavior. The listing still describes a session verdict cache and says browser permissions alone hold site choices. In the reviewed code, pending requests are shared, results are kept in session storage, and explicit choices live in `storage.local.scanEnabledSites`. Describe page-local reads, temporary retry information, actual storage lifetime, separate host grants, and the limits of verifying a fetched copy. Check every claim against the packaged build.

Capture one clean candidate revision with both archives, dependency lock digest, generated engine hash, certificate content digest, browser matrix, native results, audit disposition and fuzz outcomes. Run the package steps from a clean checkout without the development exception for final review. Enforce current limits of 7,000,000 raw and 2,500,000 gzip bytes. The archived build measured 6,968,175 and 2,341,807 bytes, leaving just 31,825 raw bytes. Measure after each SDK change. Retain the existing limits until an explicit size decision is recorded.

A release recommendation requires P0, P1, the applicable P2 reviews and P4 acceptance for every advertised platform. Include P3 only after its comparison cases pass. P5 gates expanded claims and integrations. Keep unapproved features disabled. Record an explicit decision on any deferred platform or measurement scope. Publication, a push of main and a registry deployment remain separate actions.


## Concrete Steps


Run these commands from the repository root. Start in a clean reviewed checkout for build acceptance. Use the pinned Rust 1.97.1 toolchain with the WASM target, Node 24.18.0, wasm-pack 0.15.0 and Playwright 1.62.1 to reproduce the current CI configuration. On Windows run Rust commands from a Visual Studio developer shell with the x64 C++ tools and Windows SDK. On macOS confirm `xcode-select -p`. The JS helper tests should work with Node alone once P0 lands.

    git status --short --branch
    git rev-parse HEAD
    node --version
    rustup show
    wasm-pack --version
    node scripts/scan_support_test.mjs
    node scripts/background_test.mjs
    node scripts/page_blob_test.mjs
    node scripts/inspect_test.mjs
    node scripts/calibration_audit_test.mjs
    node scripts/package_checks_test.mjs

Run all six against the blob candidate. On the older Brave-only branch the page-blob suite does not exist. Keep `--locked` for standard validation. Add `--offline` when the dependency cache is populated.

    cargo fmt --all -- --check
    cargo clippy --workspace --all-targets --locked -- -D warnings
    cargo test --workspace --locked
    cargo test -p provenance-core --no-default-features --locked
    cargo build -p provenance-log --bin plog --locked
    node scripts/registry_test.mjs
    cargo check -p provenance-wasm --target wasm32-unknown-unknown --locked
    node scripts/package.mjs extension --development
    node scripts/package.mjs npm --development

For the optional model check, set `PROVENANCE_LENS_BZH_ONNX` to an approved local export before invoking the ignored known-answer test. Record a skipped run if no approved model is available. The calibration manifest path below is a placeholder for a reviewed input.

    cargo test -p provenance-core --features stable-signature --test stable_signature --locked -- --ignored
    node scripts/calibration_audit.mjs path/to/corpus-manifest.json

Use the extension command's printed extracted folder in place of `EXTRACTED`. Use the unpacked npm package folder for `NPM_PACKAGE`. Each packaging command already performs a smoke check. These direct commands allow rerunning those checks without a rebuild.

    node scripts/wasm_smoke.mjs EXTRACTED/pkg
    node scripts/wasm_smoke.mjs NPM_PACKAGE
    npm install --prefix target/browser-tests --no-save playwright@1.62.1
    npm install --prefix target/p4-tools --ignore-scripts --no-save typescript@5.9.3
    node target/browser-tests/node_modules/playwright/cli.js install chromium firefox

Set the Playwright module path in the current shell. Use `$env:NODE_PATH = (Resolve-Path target/browser-tests/node_modules).Path` in PowerShell or `export NODE_PATH="$PWD/target/browser-tests/node_modules"` on Mac or Linux. Run the following separately. For Brave, repeat the worker test with `PROVENANCE_TEST_BROWSER` set to the Brave executable. On Mac the usual executable is `/Applications/Brave Browser.app/Contents/MacOS/Brave Browser`.

    node scripts/extension_worker_test.mjs EXTRACTED/pkg EXTRACTED
    node scripts/inspect_browser_test.mjs EXTRACTED/pkg EXTRACTED
    node scripts/scan_browser_test.mjs EXTRACTED/pkg EXTRACTED
    node scripts/fixture_browser_test.mjs EXTRACTED
    node scripts/serve_testpage.mjs

The last command starts the local fixture site at `http://localhost:8917`. For manual acceptance open `brave://extensions` or `chrome://extensions`, enable Developer mode, select Load unpacked and select the permanent extracted folder containing `manifest.json` and `pkg/`. For Firefox use `about:debugging`, This Firefox, Load Temporary Add-on and select the manifest. Disable duplicate test copies in the isolated test profile. Stop the fixture site with Ctrl+C. Keep the production trust file unchanged.

Run the following on a prepared Ubuntu runner with cargo-audit, nightly Rust and cargo-fuzz. Run audit and each fuzz target as distinct checks so the results stay visible. Review any audit findings independently.

    cargo audit
    cargo tree --locked -i curve25519-dalek
    cargo tree --locked -i rsa
    cargo tree --locked -i tract-nnef
    mkdir -p fuzz/corpus/manifest_parsing
    cargo +nightly fuzz run manifest_parsing fuzz/corpus/manifest_parsing fuzz/corpus_seed -- -max_total_time=300
    cargo +nightly fuzz run registry_parsing -- -max_total_time=60 -max_len=2048


## Validation and Acceptance


Record a failing regression before each behavioral change, then its passing result with the same inputs. A successful worker test must include a stopped worker and a fresh fetch after restart. A test that preloads a selection must be labeled as such. Record checks that were skipped or blocked with their reasons. Report browser outcomes separately from native model coverage. Require explicit permission before retaining real vendor test files.

The primary demonstration is a complete round trip. Inspect a fixture on the page, compare its saved original, switch to another image while the first check is pending, then stop scanning. The comparison must name both sources and their byte relationship. The second selection remains current, the first cannot reappear, and stopping clears scan-owned state. A subsequent explicit file check still works. Repeat with a revoked blob, unsupported media and an untrusted signer. Each has a distinct explanation.


## Idempotence and Recovery


Use uniquely named staging directories and separate browser profiles. Never overwrite the user's active extension folder, original photos, keys or reviewed trust file during testing. The worker harness currently leaves its stage under `target`. Plan cleanup only for a test's own closed profile after preserving failure evidence. Keep one previous known-good ZIP and its matching hash. Roll back by disabling the candidate and re-enabling the previous copy. Review changes in separate commits so a comparison UI rollback leaves P0 and P1 intact. Roll back an SDK or trust trial as one reviewed unit including lockfile, bundle, digest and generated metadata. A rejected trust candidate must never become the fallback trust source.


## Artifacts and Notes

**P0/P1 local run, 2026-12-20.** Based on `ff2ef3c8` plus uncommitted changes. Development archive `dist/development-extension-0.3.0-ff2ef3c8-39iKVs/provenance-lens-0.3.0.zip`, SHA-256 `3307f319810a742408bd41672ab5c7bb2228bba3ca50f5de67939a4ec17edf02`, extracted under `target/package-xqEfoj/extracted`. Development output is ignored. The manifest still lists 28 reviewed anchors. No new trust or detector coverage.

    Full source snapshot without ignored extension/pkg    6/6 Node suites passed
    Rust 1.97.1, Fedora WSL                              workspace 69 passed, 1 optional model test ignored
    Reduced core / strict Clippy / registry check         43 passed / passed / passed
    Windows cargo fmt / git diff --check                 passed / passed
    Extracted WASM, 6,966,583 raw / 2,321,077 gzip      12/12 plus oversize and SVG recovery
    Installed Chromium 151 and Brave engine 159          popup, ordering, interrupted retry and recovery passed
    Chromium 151 and Firefox 153                         DOM lifecycle and offline inspector passed

The installed tests seed the selection, use real extension messaging and stop the worker during an HTTP retry. The lost-scan test uses seeded owner metadata. The DOM suite uses substituted messaging. Real menu clicks, permission approval, live Gemini, installed Firefox, Mac, model inference, Windows native compilation and remote CI remain unverified in this run.

**Original planning snapshot (before P0/P1).**


This review used the existing development archive `dist/development-extension-0.3.0-ff2ef3c8-acWABf/provenance-lens-0.3.0.zip`. Its SHA-256 matched `df7790f2f1815dbe16af4f45d12e5319481133f68893979e29a091fc23060275`. All current files under `extension/` outside generated `pkg/` matched their extracted counterparts. The archive reports `source_dirty: true`. It demonstrates behavior of those bytes only. The review extraction was `target/plan-review-b06dbe15`. Build directories are disposable and may be absent later.

    Node helper suites                         6 passed in the present working directory
    Inspector without generated package         reproduced ERR_MODULE_NOT_FOUND
    Rust formatter                             passed
    Workspace and reduced Rust suites          blocked before tests, link.exe missing
    Extracted WASM                             12/12 plus oversize and hostile SVG recovery
    Installed Brave, Chromium 159.0.8154.113    passed blob checks, consent denial and worker restart

No fresh native compilation, model inference, full calibration, official-list installation, full live Gemini session, macOS or installed Firefox result is claimed. Historical evidence is in [the Brave review](docs/reviews/BRAVE_WORKER_REVIEW.md), [the blob review](docs/reviews/BLOB_IMAGE_REVIEW.md), [the registry review](docs/reviews/N5_REGISTRY_REVIEW.md) and [the package review](docs/reviews/N6_RELEASE_REVIEW.md).


## Interfaces and Dependencies


Keep `verify_bytes(bytes, media_type?, trust_anchors_pem?)` and the shared Rust report stable. The proposed JS interface is `sha256(bytes) -> Promise<string>` returning lowercase hexadecimal. For completed explicit examinations add `asset: {sha256, byte_length, mime_hint}`, `engine` and `trust_anchors` alongside the existing `observationId`, `retrievedAt`, `evidenceScope` and `report` in session storage. Keep the internal request sequence separate from the public observation identifier. Reuse `compareReports(a, b)` for layer differences and a pure `compareObservations(a, b)` for byte and configuration comparisons. No new service, browser permission, or runtime dependency is needed for P0, P1 or P3.


## Decision Log

- 2026-12-26, P6. Prepare one clean ZIP/npm pair and bind the actual archive digests and offline browser evidence to the same commit, lock and engine. Keep the existing size gates and trust policy. Candidate assembly does not approve SDK/anchors, a platform waiver, a new detector claim, registry deployment or publication. Track advisory and fuzz outcomes separately from the green test job.

- 2026-12-26, P5. One prespecified primary per held-out source and explicit detector/model/run identities are required. The exact production probes write bounded per-detector observations; the audit reports complete and missing coverage and rejects substituted siblings. Expose completed negatives in a partial watermark diagnostic without changing the aggregate tier or hit short circuit. Reuse the locked serde_json and sha2 as example/test-only dependencies; no SDK or trust update. The registry client, Claude text and SynthID remain gated. No personal corpus, live service or unreviewed model used.

- 2026-12-26, P4. Install TypeScript 5.9.3 only under ignored test tooling to check the actual installed declarations under strict NodeNext resolution. No runtime dependency. A successful push of the named P4 branch can provide a development handoff containing the exact tested candidate, evidence and portable lab. No distribution on PRs, no store publication, no change to the SDK, production trust or browser permissions. Defer any worker redesign pending installed measurements.

- 2026-12-26, P3. Reuse the local inspector and reference the current session result by opaque ID only. Recheck it after reading B and discard both panels on replacement. Never refetch A or persist a history. Compare the effective media hint separately from its source. Preserve the unsigned v1 receipt; a distinct opt-in comparison export includes only fixed categories and equality flags. No new permission, dependency, SDK, trust or verdict change.

- 2026-12-26, P2 acceptance. Only a push to `codex/p2-validation` opts into the extra read-only preview and audit/fuzz jobs. No push of the independent SDK or trust reviews, merge, or approval is implied.

- 2026-12-26, offline lab. Generate a portable lab beside each tested archive from its extracted binding and WASM. Use existing Playwright, synthetic vectors and reviewed extension trust; never add the test CA to a shipped package. Run on all regular CI events including tag pushes. No release publishing or change to trust policy.

- 2026-12-20, implementation. Local branch `codex/p0-p1-browser-reliability` depends on the unmerged Brave worker fix and pending blob work. Preserve both in the shared project. Use session observation IDs for retry and revalidate the scan owner with the current content script. Never recover a lost scan by silently turning it into an independent check.
- 2026-12-20, investigation. Keep P2 operational work and trust changes separate. The audit exit is advisory evidence, not a clean result. No production trust decision was made.

- 2026-12-20, planning review. Prioritize clean CI and correct result ownership because both failed reproducible checks. Start maintainer review of trust differences immediately in parallel.
- 2026-12-20, planning review. Preserve the current four tiers and provide precise reasons. Any change to how the engine evaluates trust needs separate approval.
- 2026-12-20, planning review. Reuse the local inspector and short-lived session evidence for the preview comparison. This answers a real user question without collecting browsing history.


## Outcomes & Retrospective

P5: [post-merge CI](https://github.com/gwamoniak/provenance-lens/actions/runs/51988916086) passed on main `fe8e9a5` before branching. The previously source-only audit could not reject a swapped sibling or report an entirely absent detector. The new tests pin both cases, cover incomplete and dirty ledgers, and exercise the real native probe against existing fixtures. These tests are not a new FPR or sensitivity measurement.

P4 development rehearsal: extracted Brave and Chromium workers, Chromium/Firefox inspector and page tests, two-tab overflow/abort/recovery, isolated JS/TypeScript consumer and both offline labs passed. The portable fixture test reads the shipped samples. Workflow syntax passed actionlint. Native menu and permission paths, full browser restarts, Mac installation and live Gemini are not covered by these automated results.

P3: Installed development ZIP tests in Brave and Chromium matched HTTP, page-local blob and local JPEG reports and digests, with no image refetch. Chromium and Firefox inspector tests exercised isolated test trust versus production, stale selections, delayed reads, keyboard export, 200% CSS zoom and offline operation. All 12 WASM vectors passed. The extension offline lab passed 24/24 in each of Chromium and Firefox, including downloads and loopback preview. Installed tests seed the menu selection; they do not establish native menu behavior, live Gemini behavior or screen-reader usability. See the [manual](docs/MANUAL.md) for the comparison flow.

Offline lab: development extension and npm archives were built in Fedora. Their labs ran separately on Windows: 24/24 each in Chromium and Firefox, including report and sample download checks and a separate loopback preview exercise. Fedora CLI: 27/27. Workflow passed actionlint. This is not a clean tagged Ubuntu run or installed-browser acceptance.


The clean-source inspector and selection regressions pass locally and in CI. Stopping a scan clears its retried result and leaves an independent selection intact. [P2 maintenance evidence](docs/reviews/P2_IMPLEMENTATION.md) is available with independent local review candidates. Both 0.92.8 and 0.92.10 SDK trials now fit the unchanged package budgets with size-first compilation. The sequence 9 trust list and SDK are not approved.

Revision 2026-12-20, implementation. Added local P0/P1 results and separate P2 investigation. The original findings and test snapshot above explain the regressions.

Revision 2026-12-20. Created after the Brave and blob changes to replace older planning assumptions with current source, controlled reproductions and GitHub job evidence.
