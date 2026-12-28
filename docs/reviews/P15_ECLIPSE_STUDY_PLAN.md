# P15 — Eclipse follow-up study protocol

Planning draft, 2026-12-28. Branch `codex/p15-eclipse-study-plan` from
`469d6fc47984e456d47c65f3928826088de58e73`;
[post-P14 CI #94](https://github.com/gwamoniak/provenance-lens/actions/runs/52301981194)
passed. This document proposes a study. It does not preregister a cohort,
authorize collection or inference, revise P11 results, or change the
[P14 public-release hold](P14_RELEASE_DECISION.md).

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
rights and matching disputes; unresolved cases stay out. Rank eligible
primaries and control ties deterministically (e.g. SHA-256 of a fixed
seed plus typed stable IDs). Within each quota, visit events in the
seeded order, try the event's originals in seeded order, and take the
first claimable match under the rule below. Keep the candidate and
matching ledgers (including unmatched events and collision reasons).
Predefine the control pool and exhaust it before declaring a pair
unmatched. Never let a detector result change the list, order, matching,
or group assignments.

Proposed match rule (finalize and version before intake): require
the same celestial body, archive family and broad capture context
(solar/daylight versus lunar/night, and optical acquisition class:
ordinary camera/telephoto versus telescope). Require the same editing
class, capture year within five years, image area ratio within 2:1, and
same aspect band (portrait below 0.9, square 0.9–1.1, landscape above
1.1). On ties prefer the smallest absolute year gap, then smallest
absolute log area ratio, then seeded rank. Document unknown optical or
editing classes as unmatched in the primary design. Report matched
and unmatched counts by solar/lunar category and by source. Do not
match on the exact eclipse appearance or any detector output. Scene
brightness, framing and similar visual properties may be recorded
as prespecified descriptive covariates, not proof of what caused a hit.

## Sample size and analysis to freeze

**Proposal: 100 independent matched pairs**, 50 solar and 50 lunar
if the licensed frame can supply them. Require the exact frozen count
and quotas before scoring. First assess feasibility from catalog and
archive metadata (after collection approval); the quotas are not a
claim that enough usable archives exist. If short, stop before scoring
and request review of a revised unscored protocol or a clearly
descriptive pilot. Do not fill the shortfall with other views of an
event, old P11 inputs, or altered ratios after observing results.

- **Single primary test:** bzh, one-sided exact paired McNemar test at
  `alpha = 0.05`. For `b` eclipse-only hits and `c` control-only hits
  among complete pairs, calculate `Pr(Binomial(b+c, 0.5) >= b)`; when
  `b+c = 0`, report `p = 1`. Report the four paired outcome counts
  and `(b-c)/100` as a percentage-point difference. Report a conservative
  two-sided 95% interval by subtracting simultaneous 97.5% two-sided
  Clopper–Pearson marginal intervals for `b/100` and `c/100`:
  `[L_b - U_c, U_b - L_c]` as a working model for identically
  distributed independent pairs. With material stratum heterogeneity,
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
DWT when bzh is requested. Before implementation, agree on a dedicated
P15 plan/sidecar schema and matching validator (or an explicit new run
purpose) so this cannot be mislabeled as `clean-fpr`. Either separately
approve DWT as a descriptive control and bind both detectors to the
plan, or require a reviewed bzh-only harness before scoring. The
pair/group validator must not be bypassed by substituting the existing
unpaired manifest workflow.
Test with synthetic records only: repeated events across countries,
cross-arm reused source/group/digest, unmatched or duplicate pairs,
wrong plan/model/row digests, missing/unavailable rows, and exact-test
boundary cases. Record analysis code and exact checks separately from
the plan. No runtime, SDK, trust-list or detector changes in this draft.

**Next approval:** approve a metadata-only feasibility pass for the two
proposed catalogs, P11 exclusion records, and one proposed archive
(Wikimedia Commons revision metadata). Enumerate only in-window events,
check licensing and archive-date coverage, and report likely match
yield by body/acquisition class without downloading image bytes. Then
decide whether to collect the licensed frame. Keep the trust-list and
SDK reviews separate and the P14 release hold in force. No tag or
publication is part of P15.
