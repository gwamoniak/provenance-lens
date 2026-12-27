# Development status — Provenance Lens

## Current status — 2026-12-27

Version **0.3.0 is a review candidate; public distribution is on hold**. The [P10 release readiness record](docs/reviews/P10_RELEASE_READINESS.md) merged at `805f764` and [post-merge CI](https://github.com/gwamoniak/provenance-lens/actions/runs/52015923324) passed. The [post-P6 plan](https://github.com/gwamoniak/provenance-lens/blob/codex/post-p6-plan/PROVENANCE_LENS_POST_P6_EXECPLAN.md) tracks remaining stages.

- **Browser:** checks selected HTTP(S) or readable page-local blob bytes, not displayed pixels. Scanning is off until the user opts in and grants site access. The inspector compares a page observation with a download without another image request. The browser build checks C2PA locally; it does not run pixel watermark, Claude text, SynthID, registry or heuristic checks.
- **Native:** [P11 frozen holdout and hit review](docs/reviews/P11_DETECTOR_EVIDENCE.md#frozen-open-images-run) recorded DWT 0/3,000 and IMATAG bzh 5/3,000 offline, with full coverage for both. DWT narrowly met the numerical gate under its independence assumption; bzh did not. The five bzh hits were eclipse images, including two views of one event. No population accuracy, genuine bzh-positive sensitivity, or release claim.
- **Trust and dependencies:** C2PA remains at 0.90.13, with the reviewed 28-anchor bundle. The sequence 9 trust candidate and SDK 0.92.10 trial remain separate and unapproved for integration. Prototype registry work does not enable a product client or deployment.
- **Before release:** disposition the applicable [P8 advisory findings](docs/reviews/P8_DEPENDENCIES.md), complete human review and fill the [P9 installed-browser matrix](docs/reviews/P9_INSTALLED_ACCEPTANCE.md) for each advertised platform. The hosted ZIP passed Windows automation; native menus and permission dialogs, Mac, installed Firefox, and accessibility acceptance remain open. No publication is authorized by package evidence.

## History — snapshots as recorded at the time

The entries below describe earlier branches, builds and approval scopes; they do not override the current status.

**2026-12-20 P2.** [P0/P1 CI passed](https://github.com/gwamoniak/provenance-lens/actions/runs/50651722953). [P2 maintenance and review evidence](docs/reviews/P2_IMPLEMENTATION.md) records the local maintenance work and independent trust-list and SDK candidates. The production anchor bundle and SDK pin on the maintenance branch are unchanged. The SDK review candidate exceeds the WASM package budget. No P2 branch is merged or published.

**2026-12-20 implementation.** [P0 and P1](PROVENANCE_LENS_IMPROVEMENT_EXECPLAN.md) are implemented locally on `codex/p0-p1-browser-reliability` with the pending blob work. Six clean-source suites and the packaged Brave/Chromium worker tests passed, including an interrupted retry. Fedora WSL supplied the native build. Windows MSVC and committed-candidate CI remain open. [P2 investigation](docs/reviews/P2_INVESTIGATION.md) documents current dependency and trust review needs. No trust, release or main change. Earlier snapshots below are historical.

**2026-12-20 review.** Start with [the proposed P0–P6 improvement plan](PROVENANCE_LENS_IMPROVEMENT_EXECPLAN.md). It covers the failed clean-checkout build, reproducible stale browser results, trust-list and dependency maintenance, and preview-to-download comparison. The Brave worker fix is on its feature branch. Blob support is still local work in progress. The earlier records below document their original dates and approval scopes.

Snapshot: **2026-09-18**, approved N0–N6 implementation/preparation is now integrated into **local main** at merge point `3ad82a0`. Version 0.3.0 remains unreleased. Main has not been pushed. The consolidated plan is [PROVENANCE_LENS_NEXT_EXECPLAN.md](PROVENANCE_LENS_NEXT_EXECPLAN.md); historical approvals remain in the original plans.

### September integration snapshot

Post-merge validation: `cargo test --workspace --locked --offline` passed on local main (69 tests, one optional model test ignored). Combined-candidate CI `35364243397` succeeded for `2953dc4`; subsequent approval/status edits are documentation-only. Remote main remains `4445872`.

**Local merge complete, 2026-09-18:** maintainer explicitly approved the existing N0/N1/N3–N4/N5 trust-related candidate `2953dc4`; sign-off was recorded in `3ad82a0`. CI `35364243397` passed, and local main fast-forwarded to the approved branch. No push or publication. Remaining certificate/data/G3/release gates are unchanged. Historical pending-approval/unmerged statements below are superseded only for this reviewed scope.

**September snapshot:** N5 prototype hardening and N6 calibration/package preparation are implemented locally; see [N5 review](docs/reviews/N5_REGISTRY_REVIEW.md) and [N6 review](docs/reviews/N6_RELEASE_REVIEW.md). N3/N4 is pushed and CI `35362161502` passed. Main is unchanged. Both development archives pass extracted-engine checks; the extension passes Chromium/Firefox tests. Full N5/N6 acceptance still needs G3 approval, human reviews, candidate Ubuntu checks, independent holdout expansion and installed-extension smoke. Upstream trust now has 30 certificates versus the reviewed bundled 28; no anchors were changed. Older paragraphs below are historical snapshots.

**2026-09-18 update:** N3/N4 `77ff1e7` is pushed. N5 prototype hardening is on `codex/n5-n6-registry-release`; see `docs/reviews/N5_REGISTRY_REVIEW.md`. Product registry remains disabled pending explicit G3 sequencing approval and review. N6 preparation is in progress; no new release or main change. Older snapshot paragraphs below retain their dated context.

**September snapshot:** N1/N2 `976aa35` was pushed at the user's request and [GitHub CI passed](https://github.com/gwamoniak/provenance-lens/actions/runs/35261458076). N3/N4 is implemented locally: signed watermark declarations (not detection), Claude capability documentation, local-file inspection, previewed unsigned receipts, and two-file comparison. See [N3/N4 review evidence](docs/reviews/N3_N4_REVIEW.md). Main and production trust anchors are unchanged. Human review remains required before merge; N3/N4 has not been pushed.

C1's generic SVG/C2PA 0.90.13 implementation is approved and already merged into **local main**. A read-only remote check on this date confirmed remote main at `4445872`; local main is seven commits ahead. No push, merge, release, or runtime-code change was performed during the September planning review. The new plan is on `codex/development-roadmap-refresh`, created from local main in the real project folder.

The latest code has a working cryptographic verifier, native watermark detectors, a browser extension, and a registry prototype. It is not a universal AI-content detector. Current priorities are a clean reproducible build, honest detector failure reporting, and browser badges that cannot retain results for an earlier image.

N0 is now implemented locally on `codex/n0-reproducible-baseline` (from local main, carrying the reviewed plan). Its locked Rust/wasm-pack/C2PA baseline, formatter, strict lint, reduced-feature suite, and actual WASM smoke pass. The C2PA version did not change: its compatible range became an exact requirement for reviewed 0.90.13. A fresh clone passed the locked offline workspace tests and retained the pre-N0 lockfile SHA-256 after an explicit line-ending rule fixed Windows checkout conversion. These changes passed remote CI with N1/N2 on 2026-09-17; maintainer review remains required before merging the dependency-manifest change.

### Historical capability snapshot

N1/N2 are implemented, pushed, and tested on `codex/n1-n2-evidence-reliability`. Detector failures are explicit, the recovered model is identity-pinned, input/fetch/queue limits are enforced, and browser evidence follows current image generations with fresh fetches and explicit scan consent. See [the review packet](docs/reviews/N1_N2_REVIEW.md). The shared C2PA execution cutoff still needs human sign-off; no merge has occurred.

| Area | Verified current state | Remaining boundary |
|---|---|---|
| C2PA | Local main resolves c2pa 0.90.13; eleven JPEG/PNG/SVG corpus vectors pass. SVG requires an explicit MIME/filename hint. | Only trusted validated provenance becomes Proof; valid-but-untrusted remains Tampered under existing policy. Dependency/trust changes need human sign-off. |
| Claude files | Six original/labeled SVG negative controls contain no C2PA credentials. | No genuine Anthropic-signed positive specimen has been validated. Visible labels/free-form metadata are not signatures. |
| Claude text / actual SynthID | No implemented detector in this tree. | Older research snapshots are dated August; usable vendor contract, fixtures/calibration, and any privacy exception must be established before implementation. |
| Native watermark analysis | SD DWT-DCT and optional identity-pinned IMATAG bzh; explicit detected/negative/unavailable outcomes. Recovered model passes its positive/negative known-answer pair. | Full calibration was not rerun. Missing model or failed probe is NotEvaluated, not a negative. Neither scheme covers AI images generally. |
| WASM / extension | Eleven vectors plus oversized-input/recovery checks pass. Chromium/Firefox DOM lifecycle tests and background consent/sender tests pass. No pixel-watermark detector is compiled into the standalone build. | Installed-extension permission dialogs and remote CI remain untested for this candidate. Limits do not guarantee total memory or adversarial parser time. |
| W3-M signed watermark declarations | N3 reconciled the existing source with C1/N1/N2; twelve vectors and declaration checks pass. Original W3 branch/worktree preserved. | Fresh maintainer sign-off required. Signed soft-binding identifiers do not establish the watermark's scheme. |
| Local evidence workbench | N4 picker/drop, unsigned receipt preview/download, and two-file comparison pass offline in Chromium/Firefox with real WASM. | No receipt import or signed audit claim; no proof of derivation; store-installed extension/release smoke remains. |
| Registry | G0 approved; G1 PDQ implemented/calibrated; `provenance-log`/`plog` prototype exists on main. | Product Layer 3 remains NotEvaluated. Live deployment/client not verified; parser/operator hardening, independently pinned trust, and G3 approval remain. |
| Heuristics | Stub. | Optional; no expansion proposed before stronger evidence work. |

The four canonical verdict phrases and precedence remain unchanged. No data is not proof of authenticity. No successful check should be implied when a detector could not run.

### Historical verification results

**September N3/N4:** 66 workspace tests passed/one optional model ignored; reduced-feature core 43 passed; formatter/strict lint passed. Twelve real-WASM vectors plus explicit declaration and recovery checks pass. Raw/gzip WASM: **6,968,175 / 2,341,807 bytes**. Node checks and both Chromium/Firefox lifecycle/offline-inspector suites pass, including keyboard download matching the receipt preview and unchanged production-anchor rejection of the test signer. No new model calibration, full fuzz/advisory run, or vendor-positive claim is made.

**September N1/N2 candidate:** workspace tests **60 passed, one ignored**, optional model known-answer test **one passed**, reduced-feature suite **37 passed**, formatter and strict lint passed. Fresh WASM passes eleven vectors plus oversized-input/recovery and sampled hostile SVG checks; raw/gzip sizes are **6,947,729 / 2,334,154 bytes**. Node bounds/background tests and Chromium/Firefox content-script tests pass. The browser harness uses real DOM and WASM but substitutes extension messaging; the background harness separately substitutes browser APIs. Exact commands, hashes, and limits are in the review packet.

The table below preserves the **earlier planning snapshot**, not current failures:

| Check | Result on 2026-09-16 |
|---|---|
| Workspace tests | 55 reported passed; the bzh known-answer test skipped inference because no model environment variable was set. |
| Core without default features | 34 passed. |
| WASM target compilation | Passed. |
| Fresh compiled-WASM smoke | All eleven vectors passed; built into ignored `target/plan-review-wasm`, without replacing the extension's engine. |
| Node scan helper tests | Passed; additional copied-storage concurrency probe reproduced one lost cache entry. |
| Format check | Failed in the existing `provenance-log` sources. |
| Strict workspace lint | Failed on `unused_mut` and `manual_is_multiple_of` in `provenance-log`; rerun after repair to uncover any further warnings. |

N0 branch result: formatter and strict workspace lint now pass. The workspace suite reports **54 passed, one explicitly ignored model test**; the reduced-feature core suite passes 34 tests. All eleven fixtures pass fresh standalone WASM smoke. A manual `--ignored` model run without the required file exits with a clear failure. The original planning snapshot above remains as dated evidence of what N0 repaired.

Fresh release-profile WASM, without the separate wasm-opt pass: **6,946,939 raw bytes / 2,333,698 gzip bytes**, within the existing 7,000,000 / 2,500,000 budgets. The new ExecPlan records artifact/dependency hashes and commands. This is a local build check, not a packaged release or comprehensive security audit.

Not refreshed for the candidate: installed-extension permission dialogs, full fuzzing, advisory audit, upstream certificate contents, store/npm publication state, full calibration, or genuine positive vendor specimens. Earlier evidence remains historical, not a substitute for these checks on a release candidate.

### Previous recommended sequence

1. **N0 — Included in green remote CI.** Obtain the maintainer's dependency-manifest sign-off before merge.
2. **N1–N2 — Pushed; CI passed.** Review the bounded C2PA execution surface and complete installed-extension permission-dialog smoke before release.
3. **N3 — Candidate ready locally.** Reconciled W3-M and useful C4 documentation delivered; seek fresh human review.
4. **N4 — Candidate ready locally.** Inspector, unsigned receipts, and two-file comparison delivered; remote CI/release smoke remain.
5. **N5–N6 — Safe registry pilot and stronger measurement/release evidence.** Reuse the prototype, keep deployment/client gates explicit, and release smaller completed slices without waiting for vendor access.

These are proposals with acceptance criteria in the new plan, not approval to implement every item. No new hosted service, general AI classifier, upload connector, or blockchain feature is proposed.

### Previous release and workflow cautions

Source version fields still say `0.2.0`; July's historical records report store submissions and npm publication. Their current external status was not checked. Local main's C1 code must not be described as a newly published release.

The bundled anchors' header says fetched 2026-07-27. Since the scheduled refresher ignores date-only differences, that alone does not establish an outdated certificate set or failed refresh. Production anchors were not changed during this review.

Use a named `codex/` branch from the agreed main tip in `D:\sandbox\projects\provenance-lens`. Preserve the separate W3 worktree. Keep commits, local merges, pushes, cryptography approvals, deployment, and publication as distinct actions. Human approval recorded for C1 does not approve W3-M, a registry verifier, or a later SDK upgrade.
