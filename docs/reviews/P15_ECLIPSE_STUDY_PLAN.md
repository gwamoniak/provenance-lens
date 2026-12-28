# P15 — Eclipse follow-up study protocol

Planning draft v2, 2026-12-28. Branch `codex/p15-eclipse-study-plan` from
`469d6fc47984e456d47c65f3928826088de58e73`;
[post-P14 CI #94](https://github.com/gwamoniak/provenance-lens/actions/runs/52301981194)
passed. This document proposes a study. It does not preregister a cohort,
authorize collection or inference, revise P11 results, or change the
[P14 public-release hold](P14_RELEASE_DECISION.md).

## Decision after the first metadata pass

**Hold image collection and scoring.** Keep the proposed 50 solar +
50 lunar pairs. The [offline implementation review](P15_OFFLINE_REVIEW.md)
records synthetic checks only, not a detector run.
See [Sol's implementation and test checklist](#sol-implementation-and-test-checklist).

The [first feasibility pass](P15_METADATA_FEASIBILITY.md) evaluated the
original plan at `d309dc2` using NASA catalog entries and a bounded
sample of Wikimedia Commons metadata. It examined records for 342
eclipse files and 306 potential controls, without fetching media.

| What the first pass found | Solar | Lunar |
|---|---:|---:|
| Catalog events in the window | 64 | 66 |
| Events excluded because of P11 | 8 | 4 |
| Remaining events before eligibility checks | 56 | 62 |
| Events with a candidate passing preliminary archive and license checks | 19 | 23 |
| Possible pairs with distinct controls, ignoring optics | 11 | 16 |
| Possible pairs also sharing an optical equipment clue | 1 | 0 |

These are leads, **not approved pairs**. Neither the text clues nor
the recorded file hashes establish equipment, historical rights, exact
original bytes or independence. Even with perfect matching, 50 pairs
would require qualifying all but six remaining solar events and all
but twelve lunar events. The sample falls short; it was not an
exhaustive search. A better matcher alone cannot close this gap.

**Second pass completed:** see the [metadata-only results](P15_METADATA_PASS_2.md).
The expanded sample did not support either quota. Keep collection and
scoring on hold. The following limits governed the proposed follow-up:
freeze sources, query
variants, per-source request and record caps, retry limits and retention
before querying. Try alternate event names, adjacent local dates and
deeper categories. Expand non-eclipse control searches for both bodies.
Look for archived license revisions and explicit lens, telescope,
processing and session evidence. Record any new archive separately
and require a matching control from the same archive family. Do not
relax eligibility, infer equipment from a brand, or assume a missing
field is a negative. Recheck P11 timestamps and unresolved aliases
without reading detector outcomes.

Report events, files, exclusions by reason, unique controls, unresolved
records and simultaneous matches by body and archive. Distinguish
unqueried, truncated, failed and exhausted searches. If both quotas
remain plausible, submit the evidence for **sourcing review only**.
Otherwise stop; propose a separately approved descriptive pilot with
its own frozen count and no confirmatory test or rate claim. Do not
silently convert the study into a pilot.

## Question and limits

**Primary question:** on plausibly unwatermarked historical JPEGs from
the eligible archive frame below, does pinned IMATAG bzh report more
hits on direct eclipse photographs than on matched photographs of the
same celestial body without an eclipse?

The [frozen P11 run](P11_DETECTOR_EVIDENCE.md#frozen-open-images-run) is
the discovery set, not evidence from this study. It recorded DWT 0/3,000
and bzh 5/3,000. All five bzh hits had eclipse source categories; two
different captures show the June 2011 lunar eclipse. There were 16
eclipse-category rows, including viewer scenes, which were counted only
after scoring. Do not treat 5/16 as a prespecified subtype rate or a
power estimate. Do not remove the eclipse rows, recompute P11's gate,
or transfer its DWT independence assumption to P15. Preserve the
separate synthetic counterexample and all P11 outcomes.

This is an observational, matched comparison, not a causal test or a
general false-positive rate measurement. The target is eligible archived
eclipse photographs with an eligible match, not all astronomy photos or
all images. A historical negative label is support for absence of the
two targeted watermarks, not proof of human origin. Vendor training
overlap remains unknown. Genuine bzh-positive sensitivity needs its
own data and approval; it is not part of this study.

## Frame, events and eligibility

Use the [NASA solar catalog](https://eclipse.gsfc.nasa.gov/SEcat5/SEcatalog.html)
and [NASA lunar catalog](https://eclipse.gsfc.nasa.gov/LEcat5/LEcatalog.html)
as proposed event authorities. Save the catalog version, retrieval date
and catalog entry; use the **catalog event ID/UTC date**, not country,
uploader, or local camera date. Confirm type, time zone and event window
from the source record. A capture date on either side of local midnight
can still be the same event. Flag unresolved dates before selection.

- **Time window:** catalog events from 1990-01-01 through 2018-12-31
  inclusive; both arms require an independently dated archive record
  identifying the exact original bytes by the end of 2018 UTC. EXIF,
  an upload title, a thumbnail, or a current creator label alone cannot
  establish that cutoff. Unknown bytes or chronology are ineligible.
- **Eclipse arm:** the eclipsed Sun or Moon must be directly visible.
  Tags alone do not qualify. Exclude spectators-only, diagrams,
  composites, drawings, renders, screenshots, and undocumented
  derivatives. Allow documented ordinary photographic processing if
  that archival JPEG is the original eligible record and the treatment
  can be classified for matching. No transforms for the primary test.
- **Control arm:** a direct non-eclipse image of the corresponding
  body from a separate session. Verify date/context against the
  appropriate eclipse catalog; if the session falls in an ambiguous
  window and cannot be resolved, exclude it. Use the same format, size,
  licensing and negative-label requirements as the eclipse arm.
- **Rights and integrity:** prefer clear CC BY 2.0, CC0/public-domain,
  or explicit permission for local research; do not assume catalog
  inclusion conveys rights. Verify author, source, applicable license
  and archived version; retain required attribution. Confirm original
  size, SHA-256, and any independently supplied archival digest. Reject
  disputed rights, stale thumbnails, edited substitutes and unavailable
  exact originals. Apply the same existing probe eligibility limits to
  both arms: JPEG at most 25 MiB and 65,536–40,000,000 decoded pixels.
  No publication or upload of sample files.
- **Disjointness:** exclude every resolved eclipse event already in
  P11, not just the five hits. Audit the P11 categories, titles and
  timestamp records without consulting result labels to form that list.
  Exclude shared source/creator/session/duplicate families with the P11
  cohort, its pilots and earlier calibration where recoverable; compare
  exact digests, approved near-duplicate screening and lineage.
  Keep the private-library check local only, using an already approved
  fingerprint comparison if available. If exclusion evidence cannot be
  established, record the gap and stop short of a confirmatory claim.

## Selection and matching before scoring

The statistical unit is **one matched pair per eligible eclipse event**.
One licensed original from the event is the eclipse primary. The
control is one original from a non-eclipse session. Do not reuse a
control, creator/source family, camera serial group, burst, near
duplicate, or acquisition family anywhere in the primary cohort or
across arms. Build connected groups using event, uploader/creator
aliases, device, capture session and duplicate provenance before
selection; if one link joins two events, keep at most one pair.
Do not treat these checks as proof of independence.

Freeze the allowed archive sources, query/index range, access and
retention permissions, archive revisions, eligibility rubric and
fixed seed before intake. Use archive query order only to enumerate
candidates, not to choose the best-looking images. Log all eligibility
decisions and uncertainty. Two outcome-blind reviewers resolve event,
rights and matching disputes; unresolved cases stay out. Freeze the
control pool before assignment. Never let a detector result change
the list, order, matching, or group assignments.

Proposed match rule (finalize and version before intake): require
the same celestial body, archive family and broad capture context
(solar/daylight versus lunar/night, and optical acquisition class:
ordinary camera/telephoto versus telescope). Require the same editing
class, capture year within five years, image area ratio within 2:1, and
same aspect band (portrait below 0.9, square 0.9–1.1, landscape above
1.1). Document unknown optical or editing classes as unmatched in
the primary design. Report matched
and unmatched counts by solar/lunar category and by source. Do not
match on the exact eclipse appearance or any detector output. Scene
brightness, framing and similar visual properties may be recorded
as prespecified descriptive covariates, not proof of what caused a hit.

**Assignment rule (replaces first-available selection):**

1. Enumerate all eligible (event, eclipse original, control) triples.
   Exclude triples whose arms share a disallowed group. Keep the
   archive family used for matching distinct from the creator/source
   family used for exclusion. A possible match is not a family link.
2. Maximize the number of selected triples **jointly**, with at most
   50 per body, one per event and one use of each original, control
   and connected independence group across both bodies and arms.
   Two independent per-body maxima are not proof of a joint solution.
   Plain event/control matching is only a preliminary screen if it
   ignores group conflicts. A timeout is unresolved, not a shortfall.
3. Among equal-size solutions prefer the lexicographically earliest
   sorted list of triples ranked by absolute year gap, then larger
   area divided by smaller area (compare exact ratios), then seeded
   SHA-256 rank and finally stable IDs. Freeze the seed, ID encoding
   and algorithm version. Use the same rule for all events.
4. Save the candidate and assignment ledgers, reasons for exclusions
   and unused alternatives, input/config hashes and solver status.
   Independently verify every selected constraint. Only a joint 50/50
   selection from fully reviewed originals can enter manifest review.

## Sample size and analysis to freeze

**Proposal: 100 independent matched pairs**, 50 solar and 50 lunar
if the licensed frame can supply them. Require the exact frozen count
and quotas before scoring. Metadata screening is a separate step
from permission to collect files. If short, stop before scoring
and request review of a revised unscored protocol or a clearly
descriptive pilot. Do not fill the shortfall with other views of an
event, old P11 inputs, or altered ratios after observing results.

- **Single primary test:** bzh, one-sided exact paired McNemar test at
  `alpha = 0.05`. For `b` eclipse-only hits and `c` control-only hits
  among complete pairs, calculate `Pr(Binomial(b+c, 0.5) >= b)`; when
  `b+c = 0`, report `p = 1`. Report the four paired outcome counts
  and `100 × (b-c)/N` percentage points, where `N = 100`. Report a
  conservative two-sided 95% interval by subtracting simultaneous 97.5% two-sided
  Clopper–Pearson marginal intervals for `b/100` and `c/100`:
  `100 × [L_b - U_c, U_b - L_c]` in percentage points, assuming
  identically distributed independent pairs. With material stratum heterogeneity,
  report it only as a model-based sensitivity summary, not as exact
  coverage for the fixed quotas. The primary conditional test assumes
  independent pairs and equal probabilities of the two directions of
  discordance under the null within each stratum.
- **Planning scenarios, not measured rates:** under independent
  identically distributed pairs with assumed discordance probabilities
  10% eclipse-only and 1% control-only, 100 pairs give about 84% exact
  one-sided power. At 5% and 1% it is only about 31%; a null result does
  not rule out a modest excess. Calculation: sum over
  `D ~ Binomial(n, p_b+p_c)` the chance that
  `B ~ Binomial(D, p_b/(p_b+p_c))` falls in the null upper-tail
  rejection region. Stratified dependence or different discordance
  probabilities change these scenarios.
- **Coverage gate:** require both arms completed and byte/model verified
  for all 100 pairs before the primary inference. Preserve hit,
  completed negative, unavailable, missing, and reason per arm. If any
  pair is incomplete, report denominators and descriptive complete-case
  counts plus a missing-outcome sensitivity range on the full planned
  difference (score each unresolved arm as 0 or 1 to bound the range).
  Do not declare the primary test passed or replace a missing/unavailable
  primary after inference. Log and stop on integrity/identity failure.
- **Secondary, descriptive only:** report lunar/solar splits and,
  if separately approved, paired DWT as a comparison detector. No other
  significance tests or calibration claim. Do not pool detectors, treat
  DWT as ground truth, or infer real-world sensitivity.
- **Not the P11 numerical gate:** even zero hits in 100 independent
  eclipse primaries would give about a 2.95% one-sided exact upper
  bound. A strict <0.1% bound with zero hits alone requires at least
  2,995 independent trials; the project gate additionally requires
  3,000 fully completed. This matched, enriched design cannot pass
  or revise that gate.

## Intake, audit, and explicit stops

| Step | Evidence to freeze and review | Stop condition |
|---|---|---|
| 1. Approve sourcing | Named owner, archive eligibility, date window, licensing, retention, storage, and acquisition cap. | No collection or image download until approved. Record catalog-only feasibility first. |
| 2. Review blind intake | Candidate and exclusion ledgers with source, archive date/bytes, license, attribution, event/session/group IDs, match attributes, and reviewer decisions. Freeze pair IDs, arm labels, source links, exact sample digests, and matching script/config/seed. | Unresolved rights, overlap, group conflict or shortfall blocks confirmatory manifest. Exclusions cannot be correlated with detector outcomes. |
| 3. Approve exact execution | Clean code SHA, Cargo lock, toolchain/build/runtime, model SHA, thresholds, protocol digest and manifest digest, expected row counts, offline environment, versioned output location. Preflight every local input. | Separate approval of the exact paired manifest before any inference. No model or image uploads, downloads during inference, threshold or runtime swaps. |
| 4. Audit and decide | Retain original manifest and result hashes; independently reconcile every row to its planned pair/arm/file and summarize coverage, outcome counts, interval, and exact test. Record any predeclared deviation. | Confirmatory inference fails closed on missing/duplicate/extra rows, digest drift, dirty checkout, incomplete coverage or unresolved dependence. Report as reviewed-cohort evidence only. |

Use the reviewed IMATAG ONNX SHA-256
`4f7d80027d5d7ecf5c176fabc3d86c8ccd791cc5c830d23a96114425cd1f3e57`
and unchanged `logits[0] < 0` rule. If DWT is included, preserve the
exact known-payload rule. Select the clean execution revision and confirm
runtime parity against the licensed known-answer controls before the
study; do not score P11 again or treat test fixtures as study data.

The current [calibration audit](../../scripts/calibration_audit.mjs)
binds inputs, plan and result rows, but it does not validate pair
matching or event independence; the current runner and audit require
DWT when bzh is requested. Before integrating with the runner, agree on a dedicated
P15 plan/sidecar schema and matching validator (or an explicit new run
purpose) so this cannot be mislabeled as `clean-fpr`. Either separately
approve DWT as a descriptive control and bind both detectors to the
plan, or require a reviewed bzh-only harness before scoring. The
pair/group validator must not be bypassed by substituting the existing
unpaired manifest workflow.

## Sol: implementation and test checklist

These are the acceptance criteria for A/B and the separate C analysis
module. See the [local results](P15_OFFLINE_REVIEW.md) for what was
tested. Use synthetic JSON records and mock responses only. No live
API calls, images, thumbnails, model files, detector calls, personal
libraries or P11 result rows. No changes to the browser or detector
runtime. Keep the trust list and SDK in separate reviews.

### A. Reproduce the metadata screen offline

Proposed entry point: `scripts/p15/metadata.mjs`. Accept versioned
catalog, exclusion, archive and config snapshots as inputs. Separate
normalization from eligibility. Emit a per-record decision with reason
codes, a source coverage ledger and aggregate counts. Record snapshot
digests, cutoff, caps and rule version. Keep raw records local. Use
opaque group IDs; omit GPS, serials, owner names and private paths
from reports and logs. A metadata result must never authorize intake.

| ID | Synthetic test | Required result |
|---|---|---|
| A1 | Two countries, two local dates, same UTC event; title-only P11 match `SE09535`; conflicting date and category | Group the first two as one event. Exclude every view of the P11 event. Quarantine the conflict; do not guess. |
| A2 | Archive timestamps at 2018-12-31 23:59:59 UTC and one second later; old EXIF alone; historical/current hash mismatch | Only the first can pass the time screen. Missing archive evidence or changed bytes cannot qualify as the same original. |
| A3 | Current license only, disputed rights, missing attribution, unknown optics or editing class, or eclipse clue on a control | Keep preliminary leads separate from strict eligibility. No affected record clears the primary review. Preserve reasons. |
| A4 | Overlapping pages, repeated cursor, capped child category, rate limit, exhausted empty result | Count each archive ID/revision once. Stop on loops or caps. Report incomplete coverage separately from a confirmed empty page. |
| A5 | Mock media URL, redirect, non-JSON API response, unexpected outcome field and sensitive metadata | Reject invalid inputs without following links or opening files. Assert zero network and detector calls and no sensitive output, including error paths. |

Optional **local** regression for the unchanged first-pass snapshots
only: reconcile 342 + 306 distinct file records, 19/23 preliminary
events, 11/16 relaxed matches and 1/0 clue matches against the
[original screen](P15_METADATA_FEASIBILITY.md). Do not require the
ignored `target/` cache in CI, hard-code those counts into the matcher,
or apply them to an expanded frame. A missing cache means not checked.

### B. Select pairs and independently validate the selection

Proposed modules: `scripts/p15/match.mjs` and `scripts/p15/validate.mjs`.
The validator must reconstruct permissions, edges and group conflicts
from the frozen inputs, not trust the matcher's eligibility flags.
Use explicit review records for rights and independence; code cannot
establish them. Compare small synthetic cases to an independent
exhaustive enumeration of valid subsets, including the tie-break.

| ID | Synthetic test | Required result |
|---|---|---|
| B1 | Event A can use X or Y; B can use only X. A prefers X. | Select A–Y and B–X. A first-fit result of one pair fails. |
| B2 | Different event IDs linked transitively through creator aliases and a session; reused digest across arms; solar and lunar candidates sharing a device group | At most one use of each connected group globally. Reject shared arms and any injected duplicate, even if each body passes separately. |
| B3 | Vary one field at a time: year gap 5 vs 6, area ratio 2 vs greater, aspect ratios 0.9 and 1.1, pixel and byte limits and one unit outside | Inclusive limits pass; both aspect endpoints are square. Reject out-of-range values and incompatible bands. Reject missing or mismatched required classes. |
| B4 | Shuffle files and pages, reverse edge order, repeat with the same seed, and force equal ranks | Same canonical pair list and digest every time; stable IDs resolve final ties. Exclude volatile timestamps from the digest. |
| B5 | 50/50 independent pairs, then 51/49, then 50/50 with one cross-body conflict and no alternate; simulate solver timeout | Only the first satisfies the quota check. Never transfer a spare slot. A timeout cannot establish infeasibility. No fixture authorizes scoring. |

### C. Audit simulated rows and check the statistical calculations

Proposed module: `scripts/p15/analysis.mjs`. Keep it independent of the
native runner. Use a proposed P15-specific schema, not `clean-fpr`.
Bind each synthetic row to the frozen plan, pair, arm, file, run,
revision, detector and model. Require one row per planned arm per
detector: 200 for bzh alone, 400 if DWT is separately approved too.
Do not treat simulated results as evidence of runtime parity.

| ID | Synthetic test | Required result |
|---|---|---|
| C1 | Swap arms, duplicate a row while dropping another, add an unplanned detector, change any bound identity, mark checkout dirty or relabel as `clean-fpr` | Block inference even when the row count is correct. Identify the mismatch; never emit a calibration pass. |
| C2 | 99 double negatives plus one eclipse hit with control unavailable; repeat with the control row missing | Report 99 complete pairs, 199 completed arms and one unavailable **or** missing. Full-cohort difference spans 0 to +1 percentage point. No primary p-value or replacement. |
| C3 | Fill all remaining pairs with double negatives. Test `(b,c) = (0,0), (4,0), (5,0), (0,5)` | One-sided p-values are 1, 0.0625, 0.03125 and 1. Only (5,0) rejects at 0.05. Differences are 0, +4, +5 and −5 percentage points. |
| C4 | 100 concordant pairs; then change some double negatives to double hits | Four cells still sum to 100. Difference remains zero; the specified conservative interval is approximately [−4.287403, +4.287403] percentage points. |
| C5 | Independently enumerate the two planning scenarios and check zero-hit upper bounds | Power ≈ 0.844037 and 0.308892 (absolute tolerance 0.000001). At 100 trials the upper bound is ≈ 2.9513%; 2,994 fails and 2,995 clears the strict 0.1% mathematical threshold, neither clears the project's 3,000 minimum. |

### Delivery and acceptance

- [x] Sol: provide a single command, `node scripts/p15_test.mjs`,
  using Node built-ins and synthetic fixtures. A clean checkout with no
  model or local corpus must run it offline. Fail nonzero on any unmet
  expectation. Include the case IDs in failures.
- [x] Add that command beside `node scripts/calibration_audit_test.mjs`
  in the [normal CI job](../../.github/workflows/ci.yml). Keep the
  existing audit tests intact. Do not depend on the optional model job
  or upload study records. Document the schema, command, fixture
  results and remaining unverified checks in the implementation review.
- [ ] Maintainer: review A/B and approve a bounded second metadata pass
  separately. Review its output before considering image acquisition.
  Complete C and review the execution path before asking for approval
  of an exact paired manifest. Passing tests never grants permission
  to collect files, run detectors, tag or publish.
