# Provenance Lens after P11 — finish acceptance before opening a release channel

Planning baseline: 2026-12-27, `main` at `808588d4cdad27f300a85f3f0a7b68e5656965a7`,
[post-merge CI #87](https://github.com/gwamoniak/provenance-lens/actions/runs/52128052764).
This plan continues the [post-P6 plan](https://github.com/gwamoniak/provenance-lens/blob/codex/post-p6-plan/PROVENANCE_LENS_POST_P6_EXECPLAN.md);
it does not reopen completed milestones or authorize implementation, pushes,
workflow dispatches, data collection, tags, or publishing.

## Purpose / Big Picture

The next deliverable is **one exact 0.3.0 review candidate and a decision
for each proposed distribution channel**, not a new verification claim.
Start P12 with the known Windows/Mac browser acceptance gaps, while P13
refreshes the dependency evidence and documents the current maintenance
decisions. Use what those tracks learn to choose the final candidate.
P14 prepares a channel-specific decision packet and stops for authorization.
P15 detector research can wait without blocking a release that keeps the
existing limited claims. Certificate review (T) and C2PA SDK review (S)
are independent of each other and of this plan branch.

## Progress

- [x] Verified local and remote-tracking main agree at `808588d` and the
  live GitHub post-merge workflow succeeded. Verified the SDK, lock, and
  anchor inputs are unchanged by P11.
- [x] Reviewed P8–P11 evidence, the review workflow, manifest, and current
  signed-declaration path. Distinguished automated checks from installed
  device acceptance and the old W3 branch from the code already on main.
- [ ] P12 — Identify a review pair and record hands-on results for it.
- [ ] P13 — Audit the intended release lock, resolve applicable findings,
  and record independent T/S retention or adoption decisions.
- [ ] P14 — Freeze exact artifacts and write the per-channel decision.
- [ ] P15 — Optional, separately approved detector evidence work.

## What is done, and what is not

| Track | Verified at baseline | Still open |
|---|---|---|
| Build and handoff | Main push CI passed native, WASM, Chromium/Firefox, extracted packages and offline lab. The manual workflow can retain the tested ZIP/TGZ pair without a tag. | No fresh P11 review pair from the normal main push. A new archive needs its own evidence. |
| Installed browsers | P9 verified the hosted P7 artifact and Windows automation in Brave. | Native menus and grants, real restart and rollback, keyboard/screen-reader checks, and installed workload remain unaccepted. No recorded hands-on Mac or Firefox pass. |
| Dependencies | P8 recorded two advisory scans and two successful parser smoke runs on P7. The main push did not run audit/fuzz or the model job. | Disposition applicable advisories against the exact release lock. The old green run is not advisory clearance. |
| Detector evidence | P11 completed both checks on 3,000 archived images: DWT 0 hits; bzh 5. All five bzh hits were eclipses, including two views of one event. | No independence-validated population rate or genuine bzh-positive sensitivity estimate. bzh missed the numerical gate. Do not strengthen product claims. |
| Vendor and registry | N3 already renders signed watermark declarations as context, not detection. C2PA verifies supported credentials locally. | Actual SynthID, Claude text verification and production registry lookup lack the required access, independent fixtures or consent. No generic AI classifier substitute. |

Retain the current product boundary: verify the retrieved/local bytes, not
displayed pixels or human authorship. Preserve existing verdicts, exit
codes, and the difference between unavailable and negative. Native DWT/bzh
results are not features of the browser WASM build.

## P12 — Installed acceptance on a hash-identified review pair

**Owner:** maintainer for artifacts; named Windows, Mac and Firefox testers
for the rows they can actually observe.

1. **Start with a rehearsal that costs no new build.** The
   [P9 card](docs/reviews/P9_INSTALLED_ACCEPTANCE.md) names the P7 review
   bundle from `b55d7cd`. It is useful for discovering blockers and training
   testers; do not promote its results to a different ZIP. Retain the
   original archive and reports outside build caches before the hosted
   artifact's stated 2027-03-26 expiry.
2. **Choose the P11-or-later candidate.** On separate approval, dispatch
   the existing `ci` review workflow on the named ref with
   `review_bundle=true` and blank model inputs. Verify the resulting
   `head_sha` equals the chosen commit. Do not use a tag to obtain a review
   artifact. Keep the one tested ZIP, one TGZ, their evidence and browser
   reports, the paired report and offline lab together. Inspect the
   parallel audit/fuzz job separately; a downloadable artifact is not a
   release clearance.
3. **Verify identity before starting the timer.** Record ref, full SHA,
   run/attempt, archive SHA-256s, product lock, WASM and trust digests,
   build environment, OS and browser versions. Re-run
   `node scripts/candidate_evidence.mjs EXTENSION_OUTPUT NPM_OUTPUT` from
   the exact source to check the extracted evidence directories. Require
   exact fixture identities and four complete Chromium/Firefox reports;
   preserve existing 7,000,000 raw / 2,500,000 gzip WASM byte ceilings.
   Never assume two builds of one SHA produce the same bytes.
4. **Do the hands-on checks with public fixtures.** Use disposable
   profiles. Start with Windows Brave and macOS Brave, then macOS Chrome
   and Firefox temporary install if those channels are in scope. Cover
   native context menu and badge, HTTP and readable/revoked blob, matching
   and changed downloads, stale selections and redacted receipt, deny and
   grant, stop/revoke during a delayed scan, full browser restart and
   rollback to a verified prior working folder. Do keyboard and 200% zoom
   checks plus Narrator/VoiceOver announcements. Run the existing 60-image
   and two 24 MiB blob workloads three times on the installed extension;
   record elapsed time, memory scope/baseline/peak, examined/overflow and
   small-image recovery. A seeded menu, forced worker restart, or
   headless benchmark does not substitute for these observations.
5. **Decide each row.** Record pass, fail, blocked, or not tried, with the
   ZIP digest and a short reproduction. Bugs go on their own focused branch
   from clean main; a changed ZIP reopens affected installed acceptance.
   Missing platform access means a named exclusion or a hold, never a pass.
   Share only the approved review artifact and redacted notes; no private
   receipts, models or image uploads.

**Exit:** one dated matrix for the candidate, no unresolved blocking
regressions on the intended platforms, and a verified rollback or named
hold. Use P12 for early feedback now; if P13 changes the candidate, rebind
the final acceptance to its own archives rather than repeating every probe
on known obsolete builds.

## P13 — Current dependency evidence and independent maintenance

**Owner:** dependency maintainer for lock and build evidence; named
application, SDK, log and human cryptography reviewers for applicable P8
dispositions. Evidence work is separate from changing dependencies.

1. Refresh [P8](docs/reviews/P8_DEPENDENCIES.md) on the precise candidate.
   Save date, scanner version, RustSec database revision, scan exit
   status, both lock digests, resolved product/fuzz dependency evidence,
   and both parser smoke results. Do not confuse a scanner failure with
   no findings or the fuzz lock with the shipped workspace lock. Use
   defensive input-validation regression tests, not exploit reproduction.
2. Record one outcome per still-applicable advisory: patched and retested,
   not in applicable product scope with evidence, accepted residual risk
   signed by the responsible owner, or blocking. Include affected
   targets, revisit trigger and unresolved families. Verify upstream
   advisories and feature/product scope; do not infer safety from a green
   wrapper or silence warnings to get a pass.
3. If approved, try the smallest compatible non-SDK lock repair first,
   starting with the P8 yanked `pin-project-lite` item after checking
   the current registry and constraints. Keep a coordinated tract update
   on a separate native-model maintenance branch, gated on the unchanged
   pinned ONNX and its licensed local known answers; no model upload.
   Require clean lock diff, current audit, native/reduced/WASM and package
   checks. If inference changes, document what evidence is still tied to
   the old runtime; do not silently reuse the P11 results.
4. Review the next scheduled workflow outcomes when they exist. Record
   separately whether audit ran, both parsers ran, and each scheduled
   SDK/trust handoff succeeded or was denied. If draft creation remains
   denied, use a human handoff after approval. No permission broadening,
   alert dismissal, or dispatch of draft-writing workflows from this plan.

**Exit:** all release-relevant P8 entries have a current disposition,
the chosen revision has parser evidence, and separate T/S decisions are
recorded. Unresolved applicable issues hold the affected channel.

### T — Certificate-list review only

Preserve `codex/p2-trust-review` (`228d108`, official sequence 9 trial
with 38 certificates). Main retains 28 reviewed anchors. On a separately
approved, clean-main **trust-only** candidate, verify official source,
sequence, digest and dated added/removed records. Have the responsible
reviewer disposition genuine affected issuer samples and historical
timestamp/Verimago behavior. Test those samples with the **unchanged SDK**,
including offline unknown/untrusted cases and production vs test signer
separation. If issuer evidence or sign-off is missing, leave the trial
unmerged and explicitly decide whether the existing distribution scope
must remain held. Do not treat retaining the old list as automatic approval.

### S — C2PA SDK review only

Preserve `codex/p2-sdk-review` (`188db55`, C2PA 0.92.10 trial).
Main is pinned to 0.90.13. The earlier opt-level=z WASM packaging trial fit
the two limits (6,262,061 raw / 2,400,243 gzip) but started from an older
baseline. On a separately approved **SDK-only** candidate from current
main, keep the same production anchor bytes and recheck upstream version,
advisory scope, native/reduced/WASM feature sets, all verdict and claim
parity (including trust/timestamp and SVG), exact fixture results, both
packages and size headroom. Record remaining issues, including dependencies
used independently by the log tool. Do not lower package or validation
gates to adopt the candidate. A current passing S test and human sign-off
are required before adopting it. If both T and S are approved later,
test the combined shipped configuration from clean source only after the
separate decisions; neither review authorizes the other.

## P14 — Decide by channel, then stop

**Owner:** maintainer with release authority, named rollback owner. Build on
[P10](docs/reviews/P10_RELEASE_READINESS.md); this milestone is a private
decision packet and dry run only.

| Channel | Must be true before it can be proposed |
|---|---|
| Private unpacked review | Exact P12 ZIP and test card, invited reviewers, clear experimental scope. No implication of store approval. |
| Public unpacked ZIP / Chrome Web Store | P12 passes or explicit scope exclusions; least-privilege review of optional image-host access, plain-language data flow, single-purpose listing and reachable matching privacy policy. Verify dashboard disclosures later with permission. |
| Firefox Add-ons | Review accurate Gecko data-collection declaration (currently absent), actual image-host request classification, Gecko ID and intended version floor, installed Firefox matrix, and reproducible generated files from a named source archive. Do not guess `none`. Test signed-delivered behavior only in a later authorized phase. |
| npm | Confirm scope ownership, target name/version availability and publishing/security settings with the authorized maintainer. Record the chosen dist-tag and recovery plan; run a fresh offline JS/TypeScript consumer test if the TGZ changes. |

1. Freeze one commit, lock, ZIP/TGZ pair, WASM digest and trust digest.
   Attach P12 matrix, P13 dispositions, explicit independent T/S decisions,
   unresolved risks, known-good artifact and rollback owner. No path is
   ready if its evidence refers to different package bytes.
2. Exercise rollback without touching a user's normal profile. For
   unpacked installs, stop scans, remove only test grants and restore the
   verified prior folder. For store or npm incidents, record the
   supported pause, correction or dist-tag procedure; do not promise
   a downgrade or version reuse.
3. Mark each channel **ready for decision**, **held** (owner + retest),
   or **out of scope**. Request explicit separate authorization before
   any tag, GitHub Release, store submission, signing, or npm publication.
   In that later phase, a rebuild that differs reopens the affected
   acceptance; CI is not evidence that the final delivered bytes match.

## P15 — Optional detector research; no stronger claims

- Keep the [P11 log and manifest](docs/reviews/P11_DETECTOR_EVIDENCE.md)
  unchanged. A 0/3,000 DWT result only narrowly met the numerical gate
  under independent-trial assumptions (0.09981% one-sided 95% upper);
  bzh 5/3,000 missed it (0.35011%). The shared eclipse event weakens the
  assumption for both. Do not remove eclipse cases, pool outcomes or tune
  and score on this cohort. Preserve the separate synthetic counterexample.
- If authorized, plan a disjoint, licensed, event-grouped negative study
  with eclipse and matched non-eclipse scenes. Set target population,
  assignment, one primary per event/source group, fixed thresholds,
  model/runtime, sample size, confidence and missingness rules **before**
  scoring. Use one prespecified analysis for the overall claim and report
  any subtype results separately. Retain negatives, hits and unavailable
  rows. Require enough independent groups for the desired bound and stop
  without a claim if independence or collection cannot be justified.
- Keep bzh sensitivity on its own track: licensed, genuine positives with
  independently documented generation, matched controls and a pinned detector.
  The vendor demo and round-tripped photo proxies are not sensitivity evidence.
  Get permission before obtaining data or running new inference.
- Recheck availability of authorized local or programmatic vendor verification,
  acceptable privacy and consent, positive and negative fixtures, and
  output wording before any Claude/SynthID work. N3 signed declarations
  already land through `77ff1e7`; do not merge the older W3 branch to
  duplicate that behavior. Registry lookup remains unavailable without a
  reviewed service, proof verification and consent. No substitutes based
  on issuer names, heuristics or uploads.

## Decisions, recovery and handoff

- The first implementation branch, if requested, should be
  `codex/p12-installed-acceptance` from verified clean `main`. This
  planning branch needs no runtime, trust, lock or workflow edits.
- Start the installed rehearsal and advisory review in parallel. Freeze
  the final candidate only after deciding what will change. Retest exact
  affected bytes once the candidate is fixed. Keep all earlier evidence
  read-only and use new run/profile directories.
- If artifact identity fails, stop and reacquire from the named run. If a
  native flow fails, record the smallest public-fixture reproduction and
  keep the prior working build. If a scope, license, security or approval
  decision is missing, name its owner and keep the affected path held.
- Record progress, discoveries, decisions and retrospective notes at
  each milestone. As of 2026-12-27, the approved P11 work is complete;
  no new candidate, acceptance run, advisory remediation, trust or SDK
  adoption, or distribution is authorized by this plan.
