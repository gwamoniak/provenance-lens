# P13 — Dependency and maintenance disposition

Reviewed 2026-12-28 on `codex/p13-dependency-evidence`, based on clean
`main` at `0a07bcc694d8b1459fc7ccdd5a037e3b7f0c9df9`.
[Post-merge CI #90](https://github.com/gwamoniak/provenance-lens/actions/runs/52289196148)
passed, but skipped the audit/fuzz and model jobs. **Keep the P12 pair
review-only. Public distribution is held.** The only approved dependency
change is the isolated `pin-project-lite` update below. No advisory
dismissal, risk acceptance, trust change, or SDK upgrade was approved.

## Approved lock-only update

On 2026-12-28 the maintainer approved `pin-project-lite 0.2.19`. Applied
`cargo update -p pin-project-lite --precise 0.2.19` on P13. The only lock
changes are that package's version and official registry checksum
`f120c8d5021b34abd2f2ffd7ee96687cbcd6c54a3e68d86b6169f4a5cd480ffe`.
The candidate product lock SHA-256 is
`00d120ebf8decdcb2f502adf5c5a975a42187d7295537ff8f35290c75d272970`.
No SDK, trust, model, workflow, or fuzz-lock changes.

Re-audited the exact candidate lock with cargo-audit 0.23.0 against the
same `9cf119a` RustSec snapshot. Exit 1: the same 12 advisory IDs and
four maintenance warnings. The prior version is yanked and the new one
is not, per the separate crates.io check. The audit JSON files are
byte-identical because this output does not report yanks and the package
is not an advisory match. This fixes the yanked resolution only, not a
RustSec vulnerability or deployment. The two fuzz locks remain
independently evidenced below.

Verification ran in Fedora WSL on a disposable clean snapshot
(`dedcec3acda06f0386e4f744bebad4693f6a574d`) of `0a07bcc` plus the
exact updated lock. That snapshot is not a commit on the P13 branch.
All of the following passed:

- `cargo fmt --all -- --check`,
  `cargo clippy --workspace --all-targets --locked -- -D warnings`,
  `cargo test --workspace --locked` and
  `cargo test -p provenance-core --no-default-features --locked`.
- Locked CLI and log builds, 27 native offline-lab verdict/exit-code
  checks, local registry verifier, and the calibration fixture round trip.
- Locked WASM type check and standalone `wasm-pack` build and smoke
  test; the seven JavaScript helper/evidence test suites.
- `node scripts/package.mjs extension`, `node scripts/package.mjs npm`
  and `node scripts/candidate_evidence.mjs` on those outputs.
  The extracted extension and offline npm JS/TypeScript consumer passed.
  All four offline lab browser reports matched 24/24.

Local test package identities (not release candidates):

| Output | SHA-256 |
|---|---|
| ZIP | `5226f54cdad1ab5723d779335ebe08519d0203ab7ff53fb6b59e40ea9aa786d2` |
| TGZ | `e3dd4814f165cc1a74ee4e2a43e546044c0f5754a6e7159944b901552d26a797` |
| Shared WASM | `dda34c223a7ec4f76ba73a416efa2e2240cf1219fb2586e68288f11a23a103e9` |

WASM was 6,378,964 raw / 2,400,193 gzip bytes, within both limits.
Linux used Rust 1.97.1, wasm-pack 0.15.0, Node 22.22.0 and wasm-opt
126. Do not attribute the byte difference from the hosted P12 pair to
the dependency alone: the build environment and snapshot differ.
Neither package inherits P12 hands-on evidence. Audit JSON, command exit
ledgers, and package-pair evidence were retained in the local security
artifact collection under `artifacts/p13-pin-project-lite/`.

No separate GitHub CI, new fuzz run, bzh model/corpus run, or manual
installed-platform acceptance was performed for this update.

## What was rechecked

Fresh local `cargo-audit 0.23.0` scans used the official RustSec snapshot
[`9cf119a`](https://github.com/RustSec/advisory-db/tree/9cf119a0fb78a6366f6b65fe71e6a8bdee3d52e8)
(2026-12-28 10:43 UTC; 1,695 advisories). The snapshot was recorded with Git
before and after the scans. Individual scans ran with `--no-fetch`, no
ignores or platform filters. These JSON results report advisories and
informational warnings; yanked status was checked independently against
crates.io and is not included in the warning totals below.

| Input | SHA-256 | Exit and findings |
|---|---|---|
| Tracked product `Cargo.lock`, matching P12 and main | `f3e9323e036657a506215dc56fd1f7531af80e6c61e9515a98ed516b2e71b463` | 1; 12 matches, four unmaintained warnings; 376 dependencies |
| P12 CI-resolved `fuzz/Cargo.lock`, from the archived test artifacts | `9c5202a7e355c0df1c9dd4f90d9843fe03029c45c37a48e39ba18de4bec2e891` | 1; 11 matches, two unmaintained warnings; 332 dependencies |
| Existing ignored local `fuzz/Cargo.lock`, not the P12 input | `c453a3b483cb12ae68214dcf68ddb6fe8a667241c14e6e55135e6a750965f98c` | 1; 15 matches, two unmaintained and one unsound warning; 309 dependencies |

These are finding exits, not scanner failures. The third row is useful
for detecting stale local resolution, **not** a shipped dependency
inventory or evidence of what CI tested. It selects `serde_json 1.0.150`
(RUSTSEC-2026-0649, -0650, -0659), `url 2.5.8` (-0592), and
`rustix 1.1.4` (-0486). The product selects 1.0.157, 2.5.9, and 1.1.6
respectively; the archived fuzz lock selects 1.0.157, 2.5.9, and 1.1.7.
Neither current audited input reports these five records. Do not copy
the stale local lock into a new test or silently replace it.

Registry check: [pin-project-lite](https://crates.io/crates/pin-project-lite)
0.2.17 and 0.2.18 are yanked; 0.2.19 (published 2026-12-02, Rust 1.37
minimum) is not. Current product uses 0.2.17; the archived fuzz lock uses
0.2.19. This adds one yanked entry to the product review, not another
vulnerability match.

## Parser evidence for the unchanged inputs

The [P12 manual run #89](https://github.com/gwamoniak/provenance-lens/actions/runs/52135194531)
ran at `808588d` with cargo-fuzz 0.13.2 and Rust nightly
`1.103.0-nightly (087137af9 2026-12-26)`. The
[parser artifact](https://github.com/gwamoniak/provenance-lens/actions/runs/52135194531/artifacts/17986863439)
matches GitHub SHA-256
`def921bd6fd41efc664726b4bd12e815d801bbdcf940e68a3a470f243c00bf4d`.
Both embedded lock-hash records match the independently hashed lock above.
The [job log](https://github.com/gwamoniak/provenance-lens/actions/runs/52135194531/job/161211023663)
reports:

| Parser | Executed inputs | Elapsed including setup/build | Exit |
|---|---:|---:|---:|
| Manifest | 245,881 | 554 s | 0 |
| Registry | 3,346,114 | 62 s | 0 |

The two CI advisory steps exited 1 despite the green job. The two
source additions between P12 and `0a07bcc` are documentation only;
the lock, parser harnesses, seed corpus, and workflow are unchanged.
Reuse that bounded smoke evidence for these unchanged inputs; do not
label it a new run at `0a07bcc` or proof of parser safety. Repeat
the tests if the source inputs, lock, toolchain, or runtime changes.

Local raw evidence: `target/p13-evidence-0a07bcc/`, including the
pinned database, three JSON reports, exit codes, and archived P12 logs.
Keep a copy outside ignored caches before the hosted artifact expires
2027-03-27. The current scans and the hosted scanner outcomes are
independently identified; the hosted logs do not establish its exact
database commit.

## Dispositions for the review candidate

These are scope findings and proposed owner actions, not accepted
residual risk. See the [P8 inventory](P8_DEPENDENCIES.md) for prior
scope evidence. Version floors below are from the pinned advisory
reports, not claims that a replacement is compatible or integrated.

| Record(s) and resolved scope | Current disposition and next gate |
|---|---|
| **ZIP 8.6.0**, RUSTSEC-2026-0367, -0368, -0369, -0429, -0546, -0548; product and P12 fuzz via C2PA 0.90.13 | **Open, SDK reviewer.** The app uses the SDK Reader on an asset stream; cached SDK ZIP call sites are in the builder. No production extraction path identified. Verify Reader/builder and build-tool scope per target before signing a scope decision. The full set needs ZIP ≥9.0.5; the current SDK requires 8.x, so no standalone lock refresh clears it. Reopen on SDK, features, or extraction changes. |
| **ZIP 8.6.0**, RUSTSEC-2026-0545 and -0547; same locks and parent | **Proposed out of scope for the product path, pending reviewer sign-off.** SDK disables ZIP defaults and the lock lacks the affected optional AES and legacy decoder dependencies. Reverify if any consumer or feature enables them. Treat build-time archive handling separately. |
| **crypto-bigint 0.5.5**, RUSTSEC-2026-0387 via elliptic-curve 0.13.8; both locks | **Open, human cryptography reviewer.** Scope decisions must distinguish verifier, signing tools and test fixtures. No compatible lock-only route to the reported ≥0.7.6 floor. Revisit with compatible parent releases or signing-scope changes. |
| **curve25519-dalek 4.1.3** product / **4.1.4** P12 fuzz, RUSTSEC-2026-0620 via ed25519-dalek 2.2.0 | **Open, human cryptography reviewer and log owner.** The reported x86-64 backend is not WASM; native and nightly fuzz require separately documented selections. The log tool also uses this dependency for Ed25519; changing only C2PA may leave it resolved. Review compatible parents for ≥5.1.0. |
| **RSA 0.9.10**, RUSTSEC-2023-0071 via SDK; both locks | **Open, human cryptography reviewer.** Current public provenance verification is distinct from private-key operations; do not assume the same scope for SDK signing or fixtures. SDK 0.90.13 requires 0.9.x; review a compatible parent before adopting ≥0.10.0. |
| **tract-nnef 0.21.10**, RUSTSEC-2026-0217 through tract-onnx / tract-onnx-opl; product only | **Open, native model reviewer.** The optional-at-runtime bzh path bounds model reads and checks the exact ONNX digest before loading; no user-supplied NNEF loader is exposed. That is a scope limitation, not remediation. Review a coordinated tract 0.21 update at least 0.21.16 on its own branch and verify the exact licensed model locally before reusing detector evidence. |
| **anymap2 0.13.0 / paste 1.0.15**, RUSTSEC-2026-0319 and RUSTSEC-2024-0436; product only | **Open maintenance warnings, model/build reviewer.** The former is via liquid-core in the tract build chain; the latter is a build-time macro via tract-linalg. Recheck with the model dependency review; unchanged retention requires a recorded decision. |
| **chrono 0.4.45 / 0.4.46**, RUSTSEC-2026-0543; product / fuzz | **Open maintenance warning, core/log reviewer.** Review parent support and timestamp regressions. Merely upgrading to the existing fuzz resolution does not remove the warning. |
| **proc-macro-error 1.0.4**, RUSTSEC-2024-0370; both locks via static-regular-grammar 2.0.2 | **Open build-only warning, build reviewer.** Check supported parent releases; revisit on build dependency or toolchain change. |
| **pin-project-lite 0.2.17** yanked; baseline product via futures-util 0.3.32 (compatible 0.2.x requirement) | **0.2.19 applied on P13 with explicit approval.** Candidate audit and test evidence above. Use new package hashes for acceptance if the bytes differ. This is a yank cleanup, not a fix for the other 12 matches. |

Before distribution, the responsible reviewers must date and sign their
applicable patch, scope, or risk decisions. Do not infer sign-off from a
test pass, a digest check, or a proposed scope finding.

## Scheduled handoff and independent T/S decisions

Read-only GitHub query on 2026-12-28 around 12:07 UTC: no newer scheduled
run was visible in the three workflows. The latest
[weekly audit/fuzz](https://github.com/gwamoniak/provenance-lens/actions/runs/50811295417)
passed on 2026-12-21 at `4445872`, not the current main. The latest
[SDK check](https://github.com/gwamoniak/provenance-lens/actions/runs/50858460362)
and [trust refresh](https://github.com/gwamoniak/provenance-lens/actions/runs/46761135823)
remain the P8 PR-creation denials. Recheck after a new scheduled run;
notification delivery is not verified. Do not dispatch these
draft-writing workflows or grant broader token permissions.

- **T held separately:** `codex/p2-trust-review` stays at `228d108`,
  its sequence 9 trial unapproved. Main retains its 28 reviewed anchors.
  Require official list identity, dated removals/additions, genuine issuer
  samples, historical timestamp behavior and named sign-off on an
  unchanged SDK. No conclusion that existing anchors are approved for a
  new distribution channel.
- **S held separately:** `codex/p2-sdk-review` stays at `188db55`, its
  0.92.10 trial unapproved. Main stays at C2PA 0.90.13. Recheck current
  main with identical anchor bytes; retain advisory and package-size
  evidence, verdict and fixture parity, and separate approval. Neither
  trial authorizes the other.

**Next decision:** review the isolated candidate and assign the remaining
review owners. P12 hands-on acceptance and P14
per-channel approval are still open. No tag or publication.
