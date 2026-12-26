# Provenance Lens after P6: test one identifiable build and decide whether to release 0.3.0


## Purpose / Big Picture


A Windows tester and a Mac tester should be able to download the same extension, verify its identity, exercise the native image menu and report a failure without sharing a private image. A maintainer should be able to tell which package passed, which checks never ran and what still prevents distribution. P6 built and tested the packages. It did not establish that the exact packages are ready to ship.

Start with **P7, reliable review handoff**. Run P8 dependency review and the independent T (trust list) and S (SDK) investigations in parallel with preparation for P9 user testing. Freeze the intended configuration before collecting final platform passes. P10 is a release decision, not a publication command. P11 is separate research; it does not block shipping the current, limited claims.

This continues the [P0–P6 plan](PROVENANCE_LENS_IMPROVEMENT_EXECPLAN.md). Maintain Progress, Surprises & Discoveries, Decision Log and Outcomes & Retrospective at each stop, following the repository's ExecPlan convention. The [original Decision Log](PROVENANCE_LENS_EXECPLAN.md#decision-log) governs human approvals. No step in this document authorizes an external write, a trust change, publication or new data collection.


## Progress


- [x] 2026-12-26 20:04 UTC — Matched local and remote main to P6 `c73de9d`, confirmed [post-merge CI #75](https://github.com/gwamoniak/provenance-lens/actions/runs/52000035279) succeeded and checked its two artifact entries. Verified the two local archive hashes and replayed the pair check from clean source.
- [x] 2026-12-26 20:05 UTC — Passed the Node package and pairing checks. Reproduced acceptance of an unlisted fixture name in a copy of the saved report in memory. Confirmed both review worktrees are clean and independent.
- [ ] P7a — Require the exact offline cases when rechecking saved reports.
- [ ] P7b — Rehearse a manual, non-publishing handoff with one downloadable pair and instructions for both platforms.
- [ ] P8 — Record current audit decisions, parser results and separate maintenance workflow status. Repeat against the final revision if it changes.
- [ ] T — Review the official certificate changes, historical timestamps and affected samples independently. No list approved.
- [ ] S — Re-evaluate the exact SDK trial against current main with unchanged reviewed certificates. No SDK upgrade approved.
- [ ] P9 — Complete installed-platform, accessibility and recovery acceptance on the selected ZIP. Record optional vendor checks separately.
- [ ] P10 — Reconcile the final artifacts, risks, platform scope and rollback plan. Obtain a separate decision for each distribution channel.
- [ ] P11 — If pursued, collect independent detector evidence and evaluate vendor prerequisites before expanding claims.


## Context and Orientation


The browser extension checks the bytes retrieved for a selected image, including a readable page-local blob, not the pixels on screen. It runs the Rust verifier compiled to WebAssembly (WASM). A trusted signed C2PA credential verifies a provenance chain, not truth or human authorship. The SDK is the library that interprets the credential. The trust list is the set of certificate authorities the extension accepts. Changing either may change results. The npm library supplies the engine without a trust list; its tests supply the same reviewed list separately.

At `c73de9d60275c86cc9e8d70254df21a97bb9569a`, the SDK is pinned to 0.90.13 and the extension has 28 anchors fetched 2026-07-27. The browser does not independently detect watermarks. The native command-line tool has additional detectors. Preserve all four verdicts, exit codes 0/10/20/30, Verified-only claims and the distinction between an unavailable check and a completed negative. No network lookup, host permission, telemetry, trust policy or detector change is needed for P7–P10.

The [P6 checklist](docs/reviews/P6_RELEASE_CANDIDATE.md) records the pre-merge baseline. Run #75 passed the ordinary push checks including native tests, the calibration pipeline rehearsal, the WASM engine, browser tests and extracted packages. The model, audit/fuzz and maintenance preview jobs were skipped. The [P4 test card](docs/P4_TESTING.md) still directs readers to a special development branch. Its older ZIP and the portable lab by itself are not the P6 extension.


## Surprises & Discoveries


The post-merge artifacts are [lab](https://github.com/gwamoniak/provenance-lens/actions/runs/52000035279/artifacts/17932596598) and [evidence](https://github.com/gwamoniak/provenance-lens/actions/runs/52000035279/artifacts/17933105166). The test job builds both archives but the normal push does not retain them. Only a tag push uploads the release pair; the P4 branch exception uploads a development handoff. A tag rebuild of the same commit may have different bytes. The local pair below is not asserted to be the CI pair.

The browser runner in `scripts/offline-lab/test.mjs` compares full rows with known answers. By contrast, `pairEvidence` in `scripts/candidate_evidence.mjs` counts 24 distinct file/trust combinations and checks each report's own expected and actual verdicts. Substituting `unlisted-fixture.jpg` for the first Firefox filename in memory still returned `matched: 24`. Even the current positive unit test uses 24 invented production-only names. This is a second-check gap, not evidence that the actual browser run failed or that an asset verdict was wrong.

Both P2 trials diverged from `54245dd`, before later maintenance and packaging changes. A passing trial is not a tested update to P6. The [P2 implementation history](docs/reviews/P2_IMPLEMENTATION.md) includes older size failures and an earlier certificate sequence; use its dated update and the branch-specific records, not the original trial totals.


## Plan of Work


### P7a — Recheck the exact cases, not just the count


First extend `scripts/candidate_evidence_test.mjs`. Build a valid test report from `crates/provenance-core/tests/vectors/manifest.tsv` and the referenced files. Replace one name while preserving the number of unique rows and require rejection. Prove the new test fails against P6. Add cases for a wrong sample digest, two production rows instead of production and test, a wrong expected and actual verdict that agree with each other, wrong layer status, an inconsistent version or dirty flag, and a missing report. Keep the existing archive, size and revision checks.

Extract the expected-row construction from `scripts/offline-lab/test.mjs` into a small Node-only helper in `scripts/offline-lab/`. Use it in the runner and in `pairEvidence`. Preserve the runner's independent comparisons of the downloaded sample bytes and the packaged manifest. Derive answers from the checkout, never from the submitted report. For each of 12 files require one production and one test result, the exact sample digest, verdict, C2PA status and unavailable watermark status. The four test-signer successes are Tampered under production trust. Match the report version and clean flag to the package and verify its test certificate identity against the build input. Keep byte-sensitive inputs consistent across Windows and Linux; test a clean checkout with each line-ending policy, especially `test_ca.pem`. Do not normalize signed asset bytes or change approved certificates to pass.

Run the Node tests below, then both clean packages. Accept only if the real four reports pass, each single-field corruption fails and no new test authority is in either product. This checks consistency, not authenticity of unsigned evidence. Do not invent a signing service.


### P7b — Give reviewers a package before a release tag


In `.github/workflows/ci.yml`, add a boolean manual `workflow_dispatch` input `review_bundle`, default false. On an explicit request only, after the existing pair and lab checks succeed, retain a review-only artifact named `review-<full-commit>-<run-id>-<attempt>`. Reuse the two tested output directories, their archive and evidence JSON files, both browser reports per package, the paired JSON and the extension's portable lab. Include the test card. Avoid re-zipping the inner packages, selecting stale output directories, uploading unrelated files under dist, or introducing write permissions. Confirm exactly one ZIP, one TGZ and all required reports before upload. Never put real vendor samples, model files or private receipts in the bundle.

Update `docs/P4_TESTING.md`, `scripts/offline-lab/TEST-DESIGN.md` and `docs/reviews/P6_RELEASE_CANDIDATE.md` to distinguish review, tag, historical P4 and lab-only downloads. Include a short offline identity check using the inner archive hashes, not the outer download. Keep the existing tag upload and all routine push/PR checks. The review artifact can exist before the parallel audit completes; it must not imply clearance.

Validate the workflow with actionlint. After separate permission to push and run CI, select **ci → Run workflow** on the exact prepared ref, enable only the review bundle and leave model fields blank. Verify the resulting SHA before accepting it. Download into an empty folder, recompute both hashes and run the lab with the network disconnected. Expect 24/24. Confirm ordinary pushes and default dispatches do not produce review archives, a failed pair cannot upload, and no tag, release or review PR was created. If a hosted run is unavailable, label local packaging a rehearsal and keep this step open.


### P8 — Account for the checks a green push skips


The dependency maintainer should start a dated `docs/reviews/P8_DEPENDENCIES.md` from the [P2 investigation](docs/reviews/P2_INVESTIGATION.md). The P6 cached workspace scan used database revision `c5d0516f4` from 2026-12-19 and returned 12 matches plus five warnings. This is neither a fresh scan nor twelve demonstrated product defects. The P2 parser run is historical. Check the existing manual **ci** run from P7b before starting another: manual dispatch already invokes `audit-and-fuzz`. Do not dispatch the two draft-creating maintenance workflows as a substitute.

Record commit, toolchain, advisory database revision/date, both lockfile hashes, audit exit codes and scan failures separately. The audit steps allow errors; inspect their outcomes even if the workflow is green. Require both existing parser exercises to complete with nonzero input counts, successful exits, logs and the independently resolved fuzz lock: manifest 300 seconds, registry 60 seconds. A missing tool, partial run or unavailable advisory database is unresolved. Record the run URL and archive evidence before it expires.

For each current advisory and warning record package/version, ID, enabled feature and target, operation used or excluded, evidence, owner, decision and review date or revisit trigger. Distinguish WASM, default and reduced CLI, optional model, log operator and test-only tools. Reconcile the historical ZIP, crypto-bigint, curve25519-dalek, RSA and tract families plus unmaintained/yanked packages with fresh results. Separate routine compatible patches from SDK or validation changes. Keep the approved model digest mandatory. Do not waive findings based on package counts, add blanket ignores or silently replace a lock. Block distribution for unresolved applicable issues. Any accepted residual risk needs the named maintainer's dated rationale.

Check the first actual default-branch runs of weekly CI, weekly SDK and monthly list maintenance separately. Record draft/no-change/failure and whether failure notification reached the maintainer. A simulated draft or P2 validation push does not prove scheduling or write permissions. A pending schedule is operational follow-up, not a reason to grant broader permissions; use documented manual review until confirmed.


### T — Trust-list decision only


Preserve `codex/p2-trust-review` at `228d108` and its `docs/reviews/P2_TRUST_CANDIDATE.md`. Start an independent fresh branch from clean main for any proposed update, with the baseline SDK, lock, verifier and build settings unchanged. Compare the official PEM and JSON from the **same pinned upstream revision** with the approved content by certificate fingerprint, not name. The recorded sequence 9 snapshot has 38 certificates: 26 retained, 12 additions and two removals. Check for superseding data, dates, duplicates, issuer constraints and a matching certificate set. A changed upstream revision needs a new packet. Do not assume the previous snapshot is still current.

Prioritize the former Verimago pair marked untrusted from 2026-11-20 09:09:13 UTC. This status is not evidence of why the keys were removed. Obtain consented genuine samples for old and replacement chains and representative additions. Record observed native and WASM results before and after the change, including trusted timestamps on both sides of the cutoff and missing timestamps. Ask the human reviewer to decide the historical policy explicitly. If a flat list cannot implement the required policy, stop and scope that validation work separately. Do not union the lists or use a visible label as evidence.

Run the current, candidate, missing-anchor and isolated test-root controls on identical files with the same engine. Use isolated inputs; normal packaging must reject unapproved certificate content. Missing real samples remain a blocker for adoption. Record a dated decision in the original log for the exact snapshot and intended packaging digest before changing the approved digest in `scripts/package_checks.mjs` or merging. Verify the final diff and rerun clean package checks with the approved content. If retaining the old list, require an explicit distribution decision about the removed keys and missing issuers; otherwise hold release. Do not import S.


### S — SDK decision only


Preserve `codex/p2-sdk-review` at `188db55` and its `docs/reviews/P2_SDK_CANDIDATE.md`. Evaluate the exact 0.92.10 trial on another independent branch from the same clean baseline. Do not copy its old lockfile. Resolve the exact pin in `crates/provenance-core/Cargo.toml` against main's lock, inspect the dependency and feature diff and retain maintenance fixes. Review the explicit-anchor API change in `crates/provenance-core/src/layers/c2pa.rs`, receipt identity in `extension/lib/engine.js` and packaging-only optimization in `scripts/package.mjs`. No certificate file, approved digest or trust policy change. If a different SDK is preferred, identify it as a new candidate and restart review.

Compare trusted, missing/wrong anchor, expired, malformed, changed content and signed timestamp results with baseline on the same fixtures. Require consistent native, browser and npm outcomes, no new HTTP or OpenSSL dependency in the normal WASM tree, and exact agreement of manifest pin, lock, engine and receipt. Run the P8 audit and clean package suite and keep both size gates. The trial's earlier size pass is encouraging, not acceptance on main. Document every changed outcome and obtain a separate dated cryptography sign-off for the exact diff before merge. Retaining 0.90.13 is an option only if P8 permits it. Do not import T.

Both packets must identify reviewer, base, candidate, tests, limitations and decision. Neither earlier approvals nor one packet approves the other. If both are later accepted, integrate only one at a time with permission. Recheck the second diff against the updated base, reconfirm any changed scope, and rerun the combined verification and platform matrix on a newly identified pair. Keep original comparisons for attribution.


### P9 — Validate what a person actually installs


Use the [installed-package matrix](docs/reviews/P4_INSTALLED_PACKAGE.md) as a template for a new dated record under `docs/reviews/`, not as proof. Begin with Windows Brave, then macOS Brave and Chrome and installed Firefox. Record OS, exact browser, artifact source, commit, ZIP digest, tester/date, result and limitations per row. Separate pass, fail, blocked and not tried. A seeded menu selection, simulated transport, headless browser or forced worker restart cannot close a native UI row.

Use a disposable profile. Check the inner ZIP hash; extract into a stable, new folder. Disable old copies. In Brave or Chrome enable Developer mode and load the folder with `manifest.json`; in Firefox 128+ load that manifest temporarily through `about:debugging`. Run the shipped lab's START.html offline, then from its folder run `node serve_testpage.mjs` and open http://localhost:8917/. Follow the card including these acceptance conditions:

1. With scanning off, use the native image menu. The production extension must not trust the synthetic signer. The stripped image is Inconclusive. A readable blob and the identical download agree; revocation yields an actionable fallback, not a verdict. A fresh preview works.
2. Select a delayed image in tab A, then another in B. B stays selected in badge and popup. A changed response to a retry is a new observation. Compare without refetching; clearing or expiring a selection cannot resurrect it. Confirm the saved redacted comparison omits file names, URLs, claims, hashes and session identifiers.
3. Deny, grant and revoke site access. Granting access to a second image host must not opt that host into scanning. Stop during a delayed scan; no late badges or results return. Recover with a new explicit check. Fully restart and test again, reloading the temporary Firefox extension as needed. Roll back to the prior folder and verify that build's identity.
4. Repeat comparison, clear, retry and export with keyboard only at 200% zoom and with a screen reader (for example Narrator or VoiceOver). Record focus, status announcements, readable reasons and recovery, not just screenshots.

For resource acceptance repeat the 60-image and two 24 MiB blob workloads three times on each target, recording baseline, peak, elapsed time and recovery with the installed extension. P4 captured page-harness peaks up to 1,212 MiB, not installed-worker limits. Keep the 25 MiB input limit, two running/50 waiting and 15-second read timeout; that timeout does not interrupt synchronous WASM. A crash, hang, persistent stale result or failure to process the next small image blocks that platform. If repeated peaks or stalls warrant a change, isolate one fix on a separate branch, measure the same workloads before and after and replay cancellation and byte-identity checks. Do not redesign transport from a single harness measurement.

Optional Gemini exercise: with explicit consent use an owned share and download. Compare lengths, hashes, MIME hints, trust and C2PA results privately. A different preview need not have the same credential. A readable result or a specific access fallback is useful; do not require a Google signature for every preview. Never commit live media, links, tokens, full receipts or private digests. Leave vendor compatibility unclaimed if untested.


### P10 — Make a channel-specific release decision


The maintainer records one decision per proposed channel (unpacked extension, Chrome Web Store, Firefox Add-ons, npm) in a dated review record. Reconcile `Cargo.toml`, `extension/manifest.json`, generated npm metadata, `CHANGELOG.md`, `README.md`, `docs/MANUAL.md` and `docs/STORE_LISTING.md`. Verify current store requirements including permissions, data disclosures and build instructions before submission. Preserve both licenses. Do not advertise a platform with an open row. Missing Mac access means blocked Mac acceptance or an explicitly narrowed scope, not a pass.

Before requesting any tag, name the exact source, package hashes, P8 disposition, T and S decisions, installed matrix and rollback owner. If tag creation is separately authorized, require the tag to point to the chosen revision and its own CI to pass. Download the tag archives and evidence. Compare both archive digests with the accepted pair. If different, the new artifacts are candidates again: check the new pair, repeat installed acceptance for a changed ZIP and the consumer test for a changed TGZ. Never substitute a later rebuild or carry a platform pass across different ZIPs. A source change reopens all affected gates, including the final revision's audit/fuzz evidence.

Stop with a written recommendation: ready for a named channel, held with an owner and retest, or explicitly out of scope. Keep a copy of the exact reviewed pair, evidence, approval record and previous known-good version. Publication requires a separate explicit instruction even when every check passes. A store-signed distribution needs its own post-install smoke check; do not describe an unpacked test as store acceptance.


### P11 — Expand evidence only when the inputs exist


For a new false-positive claim use the [P5 holdout procedure](docs/CALIBRATION.md#prespecified-holdout-workflow-p5). Freeze detector, threshold, model digest, labels, permissions, source groups and one primary original per independent unseen source before measurement. Start with a small disjoint rehearsal to validate intake and rejection of missing or swapped inputs. Never count that rehearsal or related resized copies as fresh holdout. For each detector report hits, completed negatives, missing, unavailable and total. Require complete coverage and the exact one-sided 95% upper bound below 0.1% for that claim; zero hits in 3,000 independent trials is about 0.09981%. Nonzero hits need the actual bound, not a new threshold chosen from the results.

Real bzh sensitivity needs separately sourced genuine positives and the approved ONNX model, not proxy photographs or a passing known-answer test. Keep that study distinct from the negative corpus. No new accuracy claim if the model, licenses or samples are unavailable. Keep [Claude text](docs/CLAUDE_MARKS.md), [SynthID](PROVENANCE_LENS_SYNTHID_EXECPLAN.md) and [registry lookup](PROVENANCE_LENS_REGISTRY_EXECPLAN.md) gated. Recheck documented verifier access, independent fixtures and consent before proposing any integration. Signed declarations are not independent detection. An offline registry prototype is not a deployed service. Do not add heuristics as a substitute.


## Concrete Steps


Run from the repository root. Start each implementation on its own branch from verified clean main, never inside either P2 worktree. Check the branch in the editor before committing. For P7 use:

    git status --short --branch
    git worktree list
    git rev-parse main origin/main
    git switch -c codex/p7-review-handoff main
    node scripts/package_checks_test.mjs
    node scripts/candidate_evidence_test.mjs
    actionlint .github/workflows/ci.yml

If main and the verified remote differ, reconcile before branching. If resuming, switch to the existing branch rather than recreating it. For review-only inspection use `git diff --stat main...codex/p2-trust-review` and `git diff --stat main...codex/p2-sdk-review`. Inspect working changes separately. Do not merge either trial as a shortcut.

For a full rehearsal use Linux or WSL with the repository's Rust 1.97.1 toolchain, Node 24.18.0, wasm-pack 0.15.0, zip/unzip and the [browser prerequisites](scripts/offline-lab/TEST-DESIGN.md). Install the following test dependencies once with network access. Use a clean committed checkout for packaging, port 8917 free and a shell with UTF-8 output.

    npm install --prefix target/browser-tests --no-save playwright@1.62.1
    npm install --prefix target/p4-tools --ignore-scripts --no-save typescript@5.9.3
    node target/browser-tests/node_modules/playwright/cli.js install chromium firefox
    export NODE_PATH="$PWD/target/browser-tests/node_modules"
    cargo fmt --all -- --check
    cargo clippy --workspace --all-targets --locked -- -D warnings
    cargo test --workspace --locked
    cargo test -p provenance-core --no-default-features --locked
    cargo build --locked -p provenance-cli
    node scripts/offline-lab/cli-check.mjs target/debug/lens
    cargo check -p provenance-wasm --target wasm32-unknown-unknown --locked
    node scripts/package.mjs extension
    node scripts/package.mjs npm
    node scripts/candidate_evidence.mjs EXTENSION_OUTPUT NPM_OUTPUT

Substitute the two actual new directories containing `artifact-evidence.json` in the last command, not the inner files or a wildcard. Retain the output JSON. For P8 use a current advisory database and the exact locks from that run. Use the last audit only when the independent lock exists. Missing evidence is not a pass.

    cargo audit --file Cargo.lock --json
    cargo tree --locked -p provenance-wasm --target wasm32-unknown-unknown --edges normal
    cargo tree --locked -p provenance-cli --edges normal
    cargo tree --locked -p provenance-cli --no-default-features --edges normal
    cargo tree --locked -p provenance-log --edges normal
    cargo audit --file fuzz/Cargo.lock --json

For P11 only, on a fresh and licensed holdout replace HOLDOUT with the frozen manifest path. Use a new output name per run. Do not overwrite evidence or use a dirty checkout.

    node scripts/calibration_audit.mjs HOLDOUT
    cargo run --release --locked -p provenance-core --example measure_fpr -- --manifest HOLDOUT > target/holdout-RUN.ndjson
    node scripts/calibration_audit.mjs HOLDOUT target/holdout-RUN.ndjson


## Validation and Acceptance


The current native lab prints `27 CLI verdicts and exit codes matched.` Each archive must pass 12 WASM fixtures and 24/24 offline cases in each browser; expect four browser reports, not a single combined score. Require the extracted worker tests and offline npm JavaScript/TypeScript consumer too. P7 fails for a substituted case even if its self-reported total is perfect. For P8 require actual parser completion and explicit audit dispositions. For P9 require human observations bound to the named ZIP. P10 remains held if evidence is missing, mismatched or outside the proposed channel's scope.


## Idempotence and Recovery


Retain the prior known-good folder and record its hash before installation. Use a fresh extraction directory and run-specific evidence directory each time. If identity checks fail, stop before loading and reacquire from the named run. If a browser fails, stop scanning, remove test grants, disable the candidate, re-enable the previous folder and verify a known fixture. Reproduce with public fixtures in a fresh profile. Do not clear the user's normal profile, overwrite earlier evidence, edit trust locally to get a pass or force-update a branch.


## Artifacts and Notes


Local P6 rehearsal, recomputed against the saved pair, not GitHub archive hashes:

    Cargo.lock  f3e9323e036657a506215dc56fd1f7531af80e6c61e9515a98ed516b2e71b463
    ZIP         96c44321666711e1aabd3073dff9baaa168100f77640e779f2ee7470c29c70f8
    TGZ         28acf014beaf7257dc846ac777c163e392dd5e6bde4f8e7c29d1f9464fe9d62b
    WASM        6,377,176 raw / 2,400,133 gzip bytes (reported); gzip headroom 99,867

Keep the report and archive pair together outside tracked source. For each new record include date, responsible person, full revision, run/attempt, archive and lock digests, tool/browser versions, expected and actual behavior, limitations and decision. The local `dist/p6-review-c73de9d.zip` is an outer transport archive; verify the inner files separately.


## Interfaces and Dependencies


Keep `pairEvidence(extension, npm, sourceCommit, lockDigest, readBytes)` and the existing version-1 JSON shape. The shared expected-row helper takes the vector directory and returns canonical rows from the manifest and fixture bytes; it does not read actual results. Use the existing Node assertions and hash helpers. No new runtime package or extension permission. Keep the 7,000,000 raw and 2,500,000 gzip byte WASM ceilings, and continue treating reports as unsigned observations.


## Decision Log


2026-12-26 — Planning recommendation: close the saved-report and handoff gaps before spending tester time on a final matrix. Archive identity is more precise than a version string. Keep dependency disposition, trust, SDK, platform scope and publication decisions independent so each decision can be reviewed and reversed without silently accepting another.


## Outcomes & Retrospective


2026-12-26 — P6 established a green automated baseline. This review checked existing evidence, not a fresh native, fuzz, audit or installed-device run. Release remains on hold. The next implementation is P7a followed by P7b; P8 inventory and requests for genuine issuer evidence can start alongside them.

Revision 2026-12-26 — Created the post-P6 plan to distinguish the merged candidate from the open acceptance, maintenance and research work.
