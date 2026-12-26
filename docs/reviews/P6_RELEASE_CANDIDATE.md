# P6 — Candidate review

**Decision: build and review only; do not publish.** The candidate uses the existing C2PA 0.90.13 SDK and reviewed 28-anchor bundle. Neither the separate sequence 9 trust trial nor the 0.92.10 SDK trial is included. See [P2 maintenance evidence](P2_IMPLEMENTATION.md) for their separate review and sign-off requirements.

## Build and identify the pair

From a clean committed checkout, prepare the pinned toolchain and Playwright/TypeScript setup from the [offline lab instructions](../../scripts/offline-lab/TEST-DESIGN.md). Run:

    node scripts/package.mjs extension
    node scripts/package.mjs npm
    node scripts/candidate_evidence.mjs EXTENSION_OUTPUT NPM_OUTPUT > dist/candidate-evidence.json

Use the two exact output directories printed by packaging. Do not use the development exception. The two archives and both lab results must match the clean commit, lockfile, engine and reviewed anchor bundle. The npm package does not embed a trust list; its tests supply the same reviewed snapshot as an input. Record the archive SHA-256 values from the paired evidence, not the digest of the WASM or the outer handoff ZIP. Ordinary runs retain reports and the portable lab but not the archives. For both installable archives without a tag, request the manual **review_bundle** option described in the [offline lab instructions](../../scripts/offline-lab/TEST-DESIGN.md). CI does not publish to stores or npm. Archive timestamps and toolchains can affect archive bytes; do not substitute a later rebuild for the exact reviewed files.

The existing 7,000,000-byte raw and 2,500,000-byte gzip WASM limits still apply. The report is unsigned evidence. Keep it with the original archives and the native test log. Local artifact builds and measurements are not clean Ubuntu CI or new platform acceptance.

## Validation and release blockers

| Evidence | Disposition |
|---|---|
| Baseline main `847c460` | [Post-merge CI passed](https://github.com/gwamoniak/provenance-lens/actions/runs/51993917860). Includes native suites, P5 round trip, WASM and packaged offline labs. Model, audit and fuzz jobs skipped on this push. |
| Candidate artifacts | Use the generated paired evidence for exact hashes, sizes, toolchains and both offline browser versions. Native results and any installed-browser automation are separate from that report. |
| Workspace advisory scan | `cargo-audit 0.23.0`, cached database at `c5d0516f4` (2026-12-19), exit 1: 12 matches across crypto-bigint, curve25519-dalek, RSA, tract and ZIP; four unmaintained and one yanked warning. No ignores added. Compare affected targets/features with the [P2 investigation](P2_INVESTIGATION.md); release maintainer and dependency reviewers must disposition applicability before publication. A passed package check is not clearance. |
| Parser fuzzing | Historical [P2 validation run](https://github.com/gwamoniak/provenance-lens/actions/runs/51965017993/job/160666653267): manifest 105,634 cases / 304 s and registry 2,093,716 cases / 61 s, both passed. The independent fuzz-lock advisory command exited 1 (11 matches, two allowed warnings). No fresh full fuzz conclusion is implied for P6; rerun the existing workflow on the final candidate and record the lock identities before release. |
| Installed browsers | Headless tests do not activate native menu items or exercise native permission prompts. The [manual matrix](P4_INSTALLED_PACKAGE.md#manual-acceptance--replace-each-row-only-after-testing-that-exact-zip) remains open for Windows Brave, macOS Brave/Chrome, and installed Firefox. Run the [P4 card](../P4_TESTING.md) on the exact candidate ZIP. No platform is silently waived. |
| Vendor checks and accuracy | Registry remains disabled. No new SynthID or Claude text check, vendor contract, live Gemini claim, FPR claim or bzh sensitivity claim. P5 fixtures are not source-grouped calibration. |
| Publication | Requires explicit approval, applicable dependency/trust review and manual acceptance. No tag, release, npm publication, store upload, or registry deployment is authorized here. |
