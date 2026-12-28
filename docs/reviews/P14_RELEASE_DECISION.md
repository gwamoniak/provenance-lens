# P14 — 0.3.0 release readiness decision and hold

Reviewed 2026-12-28 on `codex/p14-release-readiness`, from
`main` at `9d86be7c9f4c986d8b7b131ca19169a00355b201`.
[Post-P13 CI #92](https://github.com/gwamoniak/provenance-lens/actions/runs/52296494216)
passed. **Continue private review; hold every public channel.** No tag,
GitHub Release, store submission, signing, or npm publication is authorized.

## What the decision covers

The approved P13 lock-only change selects `pin-project-lite 0.2.19` in
place of the yanked 0.2.17. It did not change the pinned C2PA 0.90.13 SDK,
the reviewed 28 anchors, verifier code, or workflow. The preserved
[P12 hosted bundle](https://github.com/gwamoniak/provenance-lens/actions/runs/52135194531/artifacts/17986058257)
is still useful for private testing and as a previous review baseline,
not as evidence that the present ZIP has passed installed acceptance.
The [P13 disposable builds](P13_DEPENDENCY_EVIDENCE.md#approved-lock-only-update)
are evidence for the lock change, not packages produced from this exact
main commit. Do not mix archives or transfer test results by version alone.

## Frozen local review pair

Built both packages in a clean local clone of the exact source above (not
the P14 documentation branch). Ran `node scripts/package.mjs extension`,
`node scripts/package.mjs npm`, and `node scripts/candidate_evidence.mjs`
against the two new output directories. Both package commands and the
pair check exited 0. Both archives' bytes and lengths were rechecked
against the paired evidence afterwards.

| Frozen item | SHA-256 |
|---|---|
| ZIP — `provenance-lens-0.3.0.zip` | `9da691b4f450196f0f5227e5236f5ab0b4dcf0688a68b8e26362ce7b4310a9cc` |
| TGZ — `provenance-lens-verify-wasm-0.3.0.tgz` | `85244ae376ed0fb87f64dc7b661458451333766593f19ce8c14c961e8e93b085` |
| Shared WASM | `dda34c223a7ec4f76ba73a416efa2e2240cf1219fb2586e68288f11a23a103e9` |
| Product lock | `00d120ebf8decdcb2f502adf5c5a975a42187d7295537ff8f35290c75d272970` |
| Production anchors (ZIP only) | `bd884642cf69151739833b0e4489332f7b30d49a0545abaafa982927dc7f739d` |

Build environment: Fedora WSL x86-64, Rust 1.97.1, wasm-pack 0.15.0,
Node 22.22.0, wasm-opt 126. WASM is 6,378,964 raw / 2,400,193 gzip bytes,
below both ceilings. The extracted extension and offline JS/TypeScript
npm consumer passed. Both packages scored 24/24 offline in Chromium
151.0.7922.34 and Firefox 153.0. The installed-worker automation is not
a native menu or permission-dialog test. No hands-on P14 platform row
has been reported. Use the P12 test procedure with the **P14 ZIP digest**,
not the P12 digest, when testing this pair.

Keep the two output directories under
`target/p14-review-9d86be7/source/dist/` with `pair.log`,
`package-tests.tsv` and `rollback.json` in the parent evidence directory
`target/p14-review-9d86be7/`. These are local-only review artifacts. Keep
a stable copy before build-cache cleanup; no hosted P14 bundle or
publication was created.

## Dependency, trust, and claims gates

- **Dependencies:** the exact merged product lock was rescanned against
  RustSec `9cf119a` with cargo-audit 0.23.0. It has 12 advisory matches
  and four maintenance warnings. The yank is resolved; the other
  findings are not. CI #92 passed the ordinary suite and skipped
  audit/fuzz and the optional model job. P12's green parser smoke tests
  are for its separately resolved fuzz lock and are not a new P14 run.
  The maintainer and relevant reviewers must record dated, scoped
  dispositions or patches and fresh parser evidence for the selected
  configuration. No blanket dismissal or implied risk acceptance.
- **Trust decision (T), held for separate review:** retain the current
  28-anchor bytes solely for this review configuration.
  `codex/p2-trust-review` remains at `228d108`, unmerged and unapproved.
  Before a public extension decision, document the official list
  identity, additions and removals, affected issuer and historical
  timestamp evidence, and a distinct retention/adoption decision.
- **SDK decision (S), held for separate review:** retain C2PA 0.90.13
  for this review configuration. `codex/p2-sdk-review` remains at
  `188db55`, unmerged and unapproved. Assess the SDK candidate with the
  same production anchor bytes, scoped dependency findings, fixture
  parity and package sizes. The npm artifact has no bundled trust
  list, but still needs this SDK/dependency decision. If both changes
  are adopted later, test the combined configuration after independent
  sign-offs.
- **Claims:** keep the existing scope: local provenance checks on the
  retrieved or selected bytes, not on displayed pixels or human
  authorship. Native P11 DWT and bzh results do not add browser
  detection. The bzh gate did not pass and stronger population claims
  remain unsupported. P15 is separate research, not a condition for
  private review at the existing scope.

## Channel decisions

| Channel | Decision | Evidence before reconsidering |
|---|---|---|
| Invited unpacked review | **Ready for review only.** | Maintainer gives named testers the exact ZIP hash and test card. Use public fixtures, disposable profiles and redacted notes. No clearance for general distribution. |
| Public unpacked ZIP | **Held.** | Complete the [installed matrix](P12_INSTALLED_REVIEW.md#hands-on-matrix) on the selected ZIP, covering native menus/grants, restart/rollback, accessibility and installed workloads. Document any intentionally excluded platforms. Resolve the common dependency and T/S gates. |
| Chrome Web Store | **Held.** | Same exact-ZIP acceptance plus Windows/Mac browser scope, permission justifications, a reachable privacy-policy URL and matching dashboard disclosures. An ordinary image-host request is distinct from an upload; document both. A store-delivered build needs its own smoke test after separate authorization. |
| Firefox Add-ons | **Held.** | Correctly classify image-host requests and supply the missing Gecko data-collection declaration; do not assume `none`. Verify Gecko ID ownership, Firefox 128 and current version behavior, and test the changed manifest. Provide the exact source archive and reproduce the generated files. Temporary install does not establish signed-delivery or persistent restart behavior. |
| npm registry | **Held.** | Local JS/TS consumer success is not registry approval. Authorized maintainer must verify scope control, version availability and visibility, authentication requirements, dist-tag and recovery. No browser matrix required for npm alone; exact TGZ checks, applicable dependency/SDK review and separate publication approval still required. |

Public guidance was rechecked read-only on 2026-12-28:
[Chrome policies](https://developer.chrome.com/docs/webstore/program-policies/),
[privacy practices](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy/),
[Firefox data consent](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/),
[source submission](https://extensionworkshop.com/documentation/publish/source-code-submission/),
and [npm publishing security](https://docs.npmjs.com/requiring-2fa-for-package-publishing-and-settings-modification/).
The public npm endpoint for `@provenance-lens/verify-wasm` returned 404;
that does not establish name/scope ownership, version availability, or
absence of a private package. No dashboard or account settings were
changed. Current extension has no installation-time host permissions;
its broad optional image-host pattern requires a reviewed justification.

## Approval and recovery

Proposed rollback owner: repository maintainer; confirm the person and
channel authority before opening any public channel. The P12 ZIP is a
verifiable prior **review** build, not a proven store release or registry
fallback. For unpacked recovery: stop scanning, remove only the test
grants, disable the candidate, load the prior verified folder in the
test profile, and check its engine identity and a known offline fixture.
Do not delete or reset a daily-use browser profile. For a store incident,
plan a supported pause or a forward correction; do not promise a
downgrade. For npm, prefer an authorized dist-tag correction to a known
good version if one exists, otherwise document deprecation/forward fix;
do not unpublish or reuse a version as a rollback strategy.

**Observed dry run:** rehashed both the P12 ZIP and the P14 ZIP, unpacked
them to separate folders, then relaunched one disposable headless
Windows Brave 159.0.8154.113 profile with P12 → P14 → P12. Each launch
loaded one build, returned Inconclusive for the same public
`stripped.png` offline, and matched that build's WASM and trust digests.
This proves folder restoration in that controlled profile only. No
grants were created, so native grant cleanup, accessibility, Mac and
Firefox recovery, and delivery-channel rollback remain open.

Before any later distribution authorization, record the named approver,
channel and platforms, exact source and artifact hashes, security and
trust/SDK dispositions, disclosure review, installed/consumer results,
and tested recovery target. If a rebuilt ZIP/TGZ or delivered artifact
differs, reopen the relevant acceptance. This record neither queues a
release nor authorizes a submission.
