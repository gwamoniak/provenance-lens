# P2 investigation — 2026-12-20

Scope: local 0.3.0 candidate based on `ff2ef3c`, with the pending blob and browser changes. Evidence and recommendations only. No update to trust, signature verification, dependencies, maintenance jobs or repository permissions. No new release or migration approval.

## Release decisions

1. **Review the two removed keys before distribution.** Upstream explicitly stopped trusting them. Do not combine old and new lists. See the fingerprint inventory below.
2. **Resolve or document applicable advisories.** Start with compatible patch trials for JSON, URL, rustix and the coordinated tract family in a separate branch. Keep the existing reviewed SDK baseline for comparison. Re-audit the resolved lock and repeat native, reduced, WASM and packaged tests. Retain the report even when audit is advisory.
3. **Make scheduled results actionable.** Repair the fuzz launch and review handoff independently of any certificate or SDK update. A successful job on historical remote main is not candidate evidence.

## Current dependency evidence

Fedora Linux, cargo-audit 0.23.0, [RustSec database revision](https://github.com/RustSec/advisory-db/tree/c5d0516f42507460e57f18636b3dccc07e4344cb) (1,663 entries). Root Cargo.lock SHA-256 `21a75b5917ea2a1dd5a3794d2c8ff1965abc3dc7fedda191eecad2032ae74e20`. Fresh audit exited 1 with **16 matches across seven packages** and six additional warnings. The older three-match report is not current. A lockfile match is not proof of an affected execution path. These are dependency and API checks, not an exploitability assessment. No separate fresh fuzz-lock audit is claimed.

    cargo audit --file Cargo.lock --json
    cargo tree --locked --offline --edges normal -p provenance-wasm --target wasm32-unknown-unknown
    cargo tree --locked --offline --edges normal -p provenance-cli
    cargo tree --locked --offline --edges normal -p provenance-cli --no-default-features
    cargo tree --locked --offline --edges normal -p provenance-log
    cargo tree --locked --offline --edges features -p provenance-wasm --target wasm32-unknown-unknown -i serde_json
    cargo tree --locked --offline --workspace --target all -i rustix

All rows except tract-nnef appear in each of the four normal dependency trees (Windows native and wasm32). The log tool includes provenance-core and separately uses ed25519-dalek. Presence in the tree does not imply inclusion of every operation in optimized binaries. The IDs below are RUSTSEC-2026 unless otherwise specified. Versions are minimum advisory fixes, not validated substitutions.

| Dependency | Operation and evidence | Proposed owner and next check |
|---|---|---|
| serde_json 1.0.150 (0649, 0650, 0659) | Map RawValue handling, Value recursion and boolean map-key error handling. SDK assertion/manifest JSON reaches parsers. Browser and default CLI feature trees show preserve_order and no raw_value. No affected boolean-key schema established. Input byte limits alone do not prove parser safety. | Core maintainer: trial 1.0.157+, check feature unification across builds and rerun malformed manifest and recovery tests. |
| url 2.5.8 (0592) | Rust Url::origin on nested blob URLs. No matching call found in the SDK source check. The extension's JS URL.origin uses browser code. Transitive usage remains to be checked. | Core maintainer: trial 2.5.9+ and rerun origin and document tests. |
| tract-nnef 0.21.10 (0217) | NNEF tensor loading, default CLI via tract only. Not in WASM, reduced CLI or log. The ONNX loader checks the 64 MiB limit and approved SHA-256 before parsing. No external NNEF load path identified. | Model maintainer: try matching tract versions at least 0.21.16 below 0.22. Retain digest enforcement and require the approved model known-answer test before claiming coverage. |
| zip 8.6.0 (0367, 0368, 0369, 0429, 0545, 0546, 0547, 0548) | Archive extraction, permissions, legacy decoding and AES checks. C2PA 0.90.13 uses ZipArchive in builder.rs. The product uses Reader::with_stream. No SDK extract call found and default ZIP features are off. Do not infer safety for other feature sets. | SDK maintainer: confirm decoder features and disabled extraction on each target. Review parent compatibility with 9.0.5+ separately. |
| crypto-bigint 0.5.5 (0387) | Timing variation in arithmetic. Public verification differs from secret-key operations. No affected secret path established. | Cryptography reviewer: trace parent elliptic-curve versions and secret use before considering 0.7.6+. |
| curve25519-dalek 4.1.3 (0620) | Arithmetic in a nightly x86-64 AVX-512 IFMA/VL backend. Pinned stable 1.97.1 and wasm32 do not select that combination. Nightly fuzz configuration needs review. | Cryptography reviewer: check backend selection, use a supported unaffected backend for affected builds, review ed25519-dalek 2.2's v4 requirement before migrating to 5.1.0+. |
| rsa 0.9.10 (RUSTSEC-2023-0071) | Private RSA operation timing. Asset verification uses public keys. The log signs with Ed25519. No RSA private signing/decryption path identified in these tools. | Cryptography reviewer: verify parent SDK compatibility with 0.10+ and recheck if signing scope changes. |

Warnings for the dependency maintainer: rustix 1.1.4 (0486, xattr initialization, trial 1.1.6+, all-target paths via tempfile and xattr/tar), yanked pin-project-lite 0.2.17 (present in WASM tree, resolve to a non-yanked compatible version), and unmaintained anymap2 0.13.0 (0319, tract build path), chrono 0.4.45 (0543), paste 1.0.15 (RUSTSEC-2024-0436) and proc-macro-error 1.0.4 (RUSTSEC-2024-0370). Inventory direct and upstream replacements. Record dated owner, rationale and revisit trigger for any deferral. No blanket ignores.

## Trust delta, not an approved bundle

Compared the 2026-07-27 baseline with [official sequence 8](https://github.com/c2pa-org/conformance-public/blob/c68494b5954bcd19ec528d092377665ae9f62879/trust-list/C2PA-TRUST-LIST.json) and its [PEM](https://github.com/c2pa-org/conformance-public/blob/c68494b5954bcd19ec528d092377665ae9f62879/trust-list/C2PA-TRUST-LIST.pem) (blob `7a21aec3f3f563c3da7dd673b5f844c84da3e5eb`, issued 2026-11-26, next update 2027-02-24). Recheck at implementation time. The upstream service history marks both former Verimago keys **untrusted** at 2026-11-20T09:09:13Z and the new pair trusted from the same time. This establishes status, not cause or compromise. Request the issuer/list operator's reason and review handling of historical timestamps. Do not retain both pairs merely because their names match.

Content SHA-256 using the package gate's sorted DER hex representation:

- Reviewed 28: `af8e560cae9bd92cf123672c10b45c2946144b482d1b4c9ff921a26c727cd1e2`.
- Candidate 34 (26 common, eight additions and two removals): `98170ecb75a07df05ec7b4a2ce4e1913b34adacac23af58a0037b8e2d8b94ee9`.

Individual DER SHA-256. Names are subject common names. Dates are UTC, p is CA path length. All ten have keyCertSign and cRLSign. Nonzero path lengths have no EKU. Path zero has EKU 1.3.6.1.4.1.62558.2.1 and 1.3.6.1.5.5.7.3.36, plus 1.3.6.1.5.5.7.3.4 except for Aretiico.

    + RealReel C2PA Root CA              2026-07-24..2051-07-24 p1 5559383DDD6666EB38FF746D592C5F6686B1C3340F4FDD584076D32E60B5E858
    + Castlabs C2PA ECC P-384 Root CA    2026-07-08..2036-07-05 p2 FA4D2A19FD5F940C9F6E160BEB31AEBA9AC786735A1E92D748F63D72F333DCE6
    + NETLOCK ECC C2PA Root CA G2        2026-09-10..2046-09-10 p1 9AC99BA3275A347D74C82F5931314A283A8D38EFF547A0F58EA5F08CE2ABFE5D
    + NETLOCK ECC C2PA Claim Signing G2 CA 1 2026-09-10..2031-09-11 p0 912A9F420A06576A384DFB61D4ED99ECEA720EEED0D8870673F043D87028A2CA
    + Samsung C2PA Root CA G1            2026-10-26..2046-10-26 p2 98918F064D7984BAE3ABCB1701297CA0A8E3FBB71C3FDCF114D6B61FE3E35A9E
    + Aretiico C2PA Issuing CA G1        2026-09-23..2031-09-22 p0 130CD5CFCEE897A7FC91860F38A4B9A03101501C27F32BBA6726D4D1EE49773F
    + Verimago Root CA                   2026-11-12..2046-11-12 p2 BB5AA65AF00BAF9DF1ABE4A32581D2D95BF435D06ED276E92861584486CE7D7F
    + Verimago Claim Signing Issuing CA  2026-11-12..2031-11-12 p0 059E7A190714582B1C42D927865F5679AF1A4E3A2C94E3A99210C6C2A7436869
    - Verimago Root CA                   2026-05-15..2046-05-15 p2 67683E192A428F70EB8B116781A3EB966C3D1E3AED4EF70A2AFF88208BF19CB6
    - Verimago Claim Signing Issuing CA  2026-05-15..2031-05-15 p0 10D4FBA28CD37AFF41DC776C8C46E398A4D366D40640094CCA8A1AA87EBAD0D0

In-memory replay using the earlier archived WASM: the 12 fixtures yielded eight Tampered (including synthetic untrusted signatures) and four Inconclusive with each production list and with no anchors. Isolated test CA yielded four Verified. These fixtures **do not exercise genuine Verimago chains**. Require approved samples on each side of the change, timestamp-policy review, and explicit sign-off in the original plan. Reject incomplete/nested delimiters and duplicate DER in both the updater and package checks first. The current regex accepts trailing incomplete blocks, and development mode permits duplicates. Test reordered and CRLF bundles, test roots, malformed blocks and empty input without touching shipped files.

## Maintenance handoff

- [Scheduled evidence](https://github.com/gwamoniak/provenance-lens/actions/runs/49418097324/job/152110937523): old remote main reported a missing corpus and failed audit. The current workflow still passes an ignored, uncreated path as the writable first corpus. A failure in its shared shell step prevents registry fuzzing. Validate tracked seed inputs, create writable target-specific directories, keep seeds read-only, run independent 300 s manifest and 60 s registry steps (2048-byte registry cap), and require nonzero executed cases. Report iterations, elapsed time, failure artifacts, audit exit and applicable lock digests. Check the separate fuzz resolution. No fresh fuzz run or workflow dispatch during this investigation.
- [Trust job](https://github.com/gwamoniak/provenance-lens/actions/runs/46761135823/job/143049713749) and [SDK job](https://github.com/gwamoniak/provenance-lens/actions/runs/49462779933/job/152263712733): branch pushes succeeded, automated PR creation was denied. No corresponding open review was identified in the check. Current trust branch naming varies by date. SDK logic assumes any existing branch already has a review. Reuse an exact candidate by content/version and base, query matching open PRs, and if absent attempt a draft once. On denial mark incomplete, include tested SHA, base/head comparison link, failure and manual PR instructions in the job summary. Deduplicate any issue by candidate. Never grant more permissions as a fallback. Dry-run reruns, existing review, denied creation, branch-only recovery, unchanged content, malformed input and failed upstream request.
- **SDK trial only:** the historical 0.89.2 → 0.92.8 job failed with E0609 on `trust.user_anchors`. Local pin is `=0.90.13`. The [0.92.8 settings source](https://github.com/contentauth/c2pa-rs/blob/c2pa-v0.92.8/sdk/src/settings/mod.rs#L1158-L1175) indicates that explicit manifest anchors belong in `settings.trust.anchors` as a TrustAnchor list with the supplied PEM, manifest kind and user_anchors URI. Preserve None for missing anchors, verify_trust, rust_native_crypto and disabled defaults. Confirm no HTTP client or OpenSSL and retest absent, expired, malformed, tampered, trusted and untrusted cases. This is a migration hypothesis, not a successful build. Preserve the exact equals pin and stage the tracked root lockfile. Generate the receipt's SDK identity from the resolved version or reject mismatch. Compare WASM sizes before accepting changes. The current development package is only 33,417 raw bytes below budget.
- Keep the workflow repair, dependency updates, trust data and SDK migration separately reviewable. The maintainer must approve any changed trust or signature-validation behavior with a dated decision. Do not treat the earlier sign-off as covering this candidate.
