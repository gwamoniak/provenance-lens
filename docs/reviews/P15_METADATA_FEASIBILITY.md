# P15 — Metadata-only feasibility check

2026-12-28. Tested the [P15 sourcing proposal](P15_ECLIPSE_STUDY_PLAN.md)
at `d309dc20c1f0d2c05e57a98964408e52a8ea0938`.
**Do not start confirmatory collection under the current 50 solar +
50 lunar design.** The bounded Commons sample does not support either
quota. That is not proof that the full archive cannot support a revised
study. No image bytes or thumbnails fetched; no inference, upload,
runtime change, or release action.

## What the sources support

The [NASA solar](https://eclipse.gsfc.nasa.gov/SEcat5/SEcatalog.html) and
[lunar](https://eclipse.gsfc.nasa.gov/LEcat5/LEcatalog.html) catalogs
provided consecutive, unique ID ranges spanning 1990–2018 inclusive.
The [saved P11](P11_DETECTOR_EVIDENCE.md) attribution and Commons category
records, joined to the 3,000 frozen manifest IDs without reading outcome
labels, identified 11 distinct catalog events. A separate Commons
[source-description revision](https://commons.wikimedia.org/w/index.php?oldid=1068414628)
confirmed an additional title-only observation of the May 2012 annular
eclipse (`SE09535`); exclude all its views too. No P11 bytes or result
rows were changed. Category/date discrepancies still require reviewer
adjudication before any frozen selection. Catalog dates are grouping
references, not substitutes for reviewing local capture time.

| Screen | Solar | Lunar |
|---|---:|---:|
| In-window catalog events | 64 | 66 |
| P11 events blocked, including source-description match | 8 | 4 |
| Events remaining before asset eligibility | 56 | 62 |
| Standard Commons event categories found | 48 | 61 |
| Events with at least one JPEG record on the bounded category route | 39 | 32 |
| Eclipse-file metadata records checked | 183 | 159 |
| Events with at least one archival/license proxy JPEG | 19 | 23 |
| Non-eclipse control metadata records checked | 130 | 176 |
| Control files passing initial archival/license proxy | 41 | 29 |
| Optimistic unique-control matches, ignoring optical class | 11 | 16 |
| Optimistic matches with a known compatible optical clue | 1 | 0 |

These are nested *screens*, not independently reviewed eligible pairs.
The matching counts are maximum bipartite matches over the sampled
event/control records, not an outcome-dependent selection or the
study's proposed seeded selection order. The high-level matching
check uses body, recorded capture year within five years, pixel area
ratio at most 2:1, compatible aspect band, and rejects same normalized
artist strings and equal recorded SHA-1 for each proposed pairing.
It does **not** establish global creator/device/session disjointness,
direct-scene or non-eclipse status, editing class, or original bytes.
Even the single solar optical-clue match is a lead, not a cleared pair.

## How to interpret the gap

- **Frame coverage:** queried expected Commons event category titles
  for all 119 initially remaining events; the extra P11 event was
  removed before detailed metadata screening. Used at most 12 direct
  file records plus up to two immediate child categories with up to
  eight file records each; then at most six JPEG metadata queries per
  event. Among the 118 remaining events, 38 had at least one sampled
  category with continuation. Missing titles and deeper trees were not
  exhaustively searched. A standard-category count below quota is not
  a whole-archive bound.
- **Temporal and licensing support:** the proxy requires a recorded
  pre-2019 file revision matching the current recorded SHA-1,
  JPEG within plan size bounds, a clear CC BY 2.0/CC0/PD indication,
  attribution and no explicit restrictions or non-photo hints. A
  pre-2019 file revision is stronger than EXIF alone; current license
  metadata is not proof of rights at that revision. Earlier differing
  revisions and other licenses were put aside, not declared unlawful.
  Exact bytes, historical permission, eligibility and all-disjoint
  checks remain unverified. Of 342 eclipse file records, 124 had no
  pre-2019 file revision in the response and 97 failed the strict
  license proxy; these are screening reasons, not population rates.
- **Controls and optics:** direct Commons category-member queries
  for Sunspots, photographs of the Sun, and waxing/waning gibbous
  Moon were bounded to 45 entries per category/order. Commons search
  was busy, and a membership-timestamp cutoff returned an empty set;
  neither is evidence of absent historical files. Recent and older
  category samples were deduplicated and screened using actual file
  revision dates. Among proxy eclipse files, optical clues were
  unknown for 41/44 solar and 48/57 lunar. Among proxy controls,
  the counts were 38/41 and 20/29. The heuristic spots text hints for
  cameras or telescopes; do not promote them to observed equipment.
  Simply dropping the optics rule still leaves the sampled frame far
  short and would answer a different comparison.

Local metadata, snapshot hashes, machine-readable counts and an
offline reconciliation notebook are under `target/p15-feasibility/`;
methods are in the local `target/p15_*.py` helpers. The archived and
current revision timestamp/recorded digest checks were independently
reconciled from the cached records. The API used catalog HTML and
Commons JSON only, never a media endpoint.

## Decision and next approval

**Hold collection and scoring.** Recommend one of two explicit choices:

1. If the balanced 100-pair study is required, authorize a new bounded
   metadata pass first: look up alternate event titles and date
   transitions, broaden the pre-ledger control source frame, and seek
   stronger optical, capture-session and archive-license metadata.
   Recalculate achievable coverage before committing to the quota.
2. If the goal is diagnostic, revise the plan before any scoring into
   a smaller **descriptive pilot**, likely with separately reported
   solar/lunar feasibility. Freeze objective inclusion rules and
   proposed count first; do not count it as confirmation, sensitivity,
   or a false-positive gate.

Neither choice is collection/inference permission. Preserve the P11
results and the P14 release hold. Trust-list and SDK reviews remain
separate; no tag or publication.
