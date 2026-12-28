# P15 — Second metadata-only feasibility pass

2026-12-28 · Base `e746139` · [Study protocol](P15_ECLIPSE_STUDY_PLAN.md) ·
[First metadata pass](P15_METADATA_FEASIBILITY.md)

**Decision: keep image acquisition and scoring on hold.** The expanded
sample still does not support a confirmatory 50 solar + 50 lunar study.
It yielded three lunar leads with compatible equipment clues and none
for solar. No pair was cleared. This was a bounded discovery exercise,
not a census or evidence that the full archives lack eligible originals.

## Results

| Screen on the combined Commons sample | Solar | Lunar |
|---|---:|---:|
| Catalog events after known P11 exclusions | 56 | 62 |
| Events represented by sampled eclipse file records | 39 | 32 |
| Eclipse file metadata records checked | 350 | 395 |
| Events with at least one archive and license proxy | 23 | 25 |
| Those events also supported by a recorded capture date | 20 | 23 |
| Candidate control file metadata records checked | 159 | 261 |
| Control proxies before date and eclipse-context checks | 54 | 61 |
| Control proxies after those checks | 29 | 57 |
| Maximum distinct-control matches in the proxy graph, ignoring optics | 13 | 22 |
| Maximum distinct-control matches with compatible optical clues | 0 | 3 |
| Fully cleared pairs | 0 | 0 |

All 1,165 requested Commons page IDs returned metadata records, with no
ID shared between arms. The 745 eclipse and 420 control records include
403 and 114 new IDs, respectively. Matching used same archive and body,
capture year within five years, a pixel area ratio no greater than 2:1,
the same aspect band, and no identical recorded digest or normalized
creator string within a pair. An independent vertex-cover check verified
the maximum matching sizes on those proxy graphs. This does **not**
check full creator aliases, session/device overlap, editing class, or
exact original bytes. No result file, photo or ONNX model was read.

The first pass reported 11/16 relaxed matches and 1/0 with its optical
text heuristic. The new counts aren't a like-for-like increase: this
pass also required recorded days compatible with the event, excluded
ambiguous control dates, and used a narrower lens/telescope screen.
In particular, the first-pass solar lead was **not reproduced under
the new screen**; that's not a ruling on the underlying photos.

## What limits the cohort

- **Archive dates and rights.** 150 of 350 solar and 125 of 395 lunar
  eclipse records lacked an observed pre-2019 file revision. 159 and
  204 respectively did not pass the recorded license/attribution
  proxy. Reasons can overlap. An archive date paired with a matching
  recorded SHA-1 is evidence about the revision, not verification
  of the bytes. A present-day license label does not establish
  historical permission. Separate pre-2019 description-page checks
  found an explicit license-template clue for all six files in the
  three provisional pairs. That does not verify the license
  chain, author, or its application to the exact version.
- **Optics and processing.** 28 of 29 date-screened solar control
  proxies and 48 of 57 lunar controls lacked a usable equipment clue.
  Two lunar leads rely on descriptive telescope clues; the third has
  lens fields on both arms. Software metadata is not evidence that
  editing class matches. Capture-session independence and direct
  non-eclipse scene status were not adjudicated.
- **P11 independence.** The frozen 3,000-row manifest, attribution and
  Commons metadata join matched. A title/category/description keyword
  recheck with additional eclipse variants found no extra keyword
  rows beyond the saved screen. 109 records had no parseable capture
  date, 48 shared a date with a catalog event, and 74 were one day
  from an event; same-day and adjacent-day sets need not be disjoint.
  Every shortlisted lunar event had at least one such P11 date
  coincidence. These are review flags, not proof of overlap or
  independence. The known exclusion set stays at 8 solar and 4 lunar;
  ambiguous P11 records, earlier calibration and pilots remain open.
- **Source coverage.** The Commons API yielded 6 completed and 18
  busy responses on 24 alternate-title/date searches. The 18 are
  unresolved, not empty. In 124 event file queries, six returned
  continuations; search and category results are not exhaustive.
  A separate [NASA Image and Video Library API](https://images-api.nasa.gov/search)
  screen returned 150 sampled catalog records across six queries
  (25 per query, not deduplicated across queries). Search dates
  and center fields did not identify exact archived JPEG bytes.
  NASA lead counts are not added to Commons; the protocol requires
  matching within archive family.

## Reproducibility and next decision

The source frame used the cached NASA event catalogs for 1990–2018;
only Wikimedia Commons Action API JSON and NASA catalog JSON were
fetched. The Commons pass plus license checks used 325 requests,
below the 370-request cap, plus one availability probe. The scan
capped direct event lists at 65, extra subcategory requests at 48,
date/alias queries at 24, new case records at 12 per event, and
control category lists at 60. Requests did not follow redirects
or media URLs. The scope, exact queries, sanitized metadata,
verification script and counts are retained locally under ignored
`target/p15-second/`. No raw page text, EXIF GPS or serials were saved.

| Local evidence | SHA-256 |
|---|---|
| `scope.json` | `4f2266e23d10c8453421f649e7270ae77ec83af733d9581e29165bb5d8392b77` |
| `metadata.json` | `1af0704e73ea909911b5ee4c2ff7a4e4d7195081e63455ecf32e3b35394be7af` |
| `summary.json` | `c8b88d162768b841e23482f336e2cc43913dfe3c82de9ef9845d2281c649f033` |
| `license-clues.json` | `dc7613d8a57934906af0e0294f9f96e0e4491c44fb7b832694ac1cf13222cc26` |

**Recommendation:** defer the balanced study. If the diagnostic
question is still worth pursuing, draft a separately scoped lunar
descriptive pilot on paper. Resolve P11 date coincidences and source
lineage, verify historical rights, and set a realistic minimum pair
count before requesting acquisition approval. Three leads alone do
not justify a new sample quota. No image download, detector execution,
changed release claim, or publication is authorized by this report.
The trust list and SDK remain separate.
