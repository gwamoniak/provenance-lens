# P15 — Synthetic offline implementation review

**Local result: 15 passed, 0 failed, 0 skipped** on Windows, Node
24.18.0. No images, models, personal files, prior study records or
live services are inputs. This tests the [protocol](P15_ECLIPSE_STUDY_PLAN.md),
not the detector or the feasibility of assembling a real cohort.

From the repository root, no install or build required:

```sh
node scripts/p15_test.mjs
```

The [normal CI job](../../.github/workflows/ci.yml) now invokes this
command after the existing calibration audit tests. Local verification
also passed with Node file access restricted to the suite:

```sh
node --permission --allow-fs-read=scripts/p15 --allow-fs-read=scripts/p15_test.mjs scripts/p15_test.mjs
```

The [fixture builders and checks](../../scripts/p15_test.mjs) generate
records in memory. An import allowlist limits helper dependencies to
the four P15 modules and Node crypto. A5 also traps fetch and console
writes while processing invalid records. These checks are regression
guards, not a sandbox for arbitrary code.

## Contracts and observed behavior

- **A1–A5:** [metadata](../../scripts/p15/metadata.mjs) accepts a
  `p15-synthetic-v1` object: catalog (body, ID and inclusive event window),
  typed prior-use exclusions, sources of mock JSON pages, and config
  (seed, page and record caps per source). Pages link by cursor from
  `start` to null. Only offset-qualified capture and archive times are
  accepted; the archive cutoff is inclusive. File identity is the
  archive/ID/revision tuple. The report separates leads, simulated
  eligibility, exclusion reasons and source coverage. Link identifiers
  must be opaque. Title and category clues are already mapped to event
  IDs; this is not a raw Commons parser or a license adjudicator.
- **B1–B5:** [matching](../../scripts/p15/match.mjs) maximizes joint
  cardinality with an exact branch-and-bound search over sorted edges.
  The first-fit trap yielded A–Y and B–X. Only the balanced independent
  fixture met both quotas. The 51/49 and shared-device fixtures yielded
  99 pairs each. Incomplete pages or a node budget exhaustion give
  `unresolved`, not a claim about a full archive. The default 100,000
  search nodes bound exploration, not edge construction or wall time.
  The [validator](../../scripts/p15/validate.mjs) re-screens inputs and
  traverses links independently of solver group IDs. It checks feasibility,
  not optimality; a small exhaustive test checks the tie-break.
- **C1–C5:** [analysis](../../scripts/p15/analysis.mjs) binds the
  `p15-simulation-v1` plan digest to run, revision, input and pair hashes,
  both arm hashes and detector identities. Simulated rows repeat these
  bindings via the plan hash, event, arm, detector and observed identities.
  The 200-row and optional 400-row fixtures use invented outcomes only.
  Missing or unavailable rows suppress the primary test; a lone hit with
  unknown control gave [0, +1] percentage points. Four versus five
  eclipse-only hits gave p = 0.0625 versus 0.03125. An independent
  probability enumeration reproduced both planning scenarios.

Hashes use SHA-256 over UTF-8 compact JSON with sorted object keys and
preserved array order. The tie rank hashes `[seed, event, eclipseKey,
controlKey]`, where each key joins archive, ID and revision with colons.
Equal hashes fall back to stable IDs. Raw snapshot order can change the
input hash; the selected pair list and its own hash remain stable.

## Still open

Hosted CI is separate from this local result. No historical cache replay,
second metadata pass, real-source independence review, image acquisition,
model validation or native execution was performed. The synthetic review
flags are not evidence of rights. Large-frame performance is unverified.
Keep the study on hold pending the [approval steps](P15_ECLIPSE_STUDY_PLAN.md#delivery-and-acceptance);
no calibration, release or detector claim follows from these checks.
