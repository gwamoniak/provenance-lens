# P11 — Detector evidence, 2026-12-27

**Decision: keep current scope.** In the frozen 3,000-image run, DWT had
zero hits and narrowly passed the numerical gate under its independence
assumption. IMATAG bzh had five hits and did not pass. All five are eclipse
images; two show the same event. The DWT result is not an independence-validated
population claim. Neither result establishes sensitivity or authorizes new
browser detection, trust or SDK changes, or a release.

## Frozen Open Images run

On 2026-12-27 the approved v2 manifest was run once offline against both
detectors, on the clean checkout at `16ac26f20d8a6de273bc75eafc27fc767a441585`.
The 3,000 archived JPEGs represent 3,000 screened source groups: 2,877
retained from the initial pool and 123 replacements selected before scoring.
One primary per group was used. Historical source and exact-byte evidence
support treating these files as negatives for the two targeted watermarks;
neither the historical evidence nor a detector result establishes human
authorship. Intake preceded the code commit; this is not retrospective
preregistration. Vendor training overlap is unknown.

| Detector | Hits | Negatives | Unavailable | Missing | Observed hit rate | One-sided 95% upper bound | Numerical gate |
|---|---:|---:|---:|---:|---:|---:|---|
| DWT | 0 | 3,000 | 0 | 0 | 0% | 0.09981% | Met under model assumptions |
| IMATAG bzh | 5 | 2,995 | 0 | 0 | 0.16667% | 0.35011% | Not met |

Each detector completed 3,000/3,000 checks. The manifest-bound audit and an
independent tally agreed on all 6,000 rows, zero unverified inputs, and the
exact binomial bounds. The gate requires full coverage and an upper bound
strictly below 0.1% **per detector**. These bounds assume independent trials
and valid negative labels. Do not pool detectors, interpret zero observed
hits as zero error, or apply the bounds to a broader population.

Local run evidence (not tracked or distributed): `RESULTS.md`, `audit.json`,
`reconciled.json`, `results.ndjson` and `runtime.txt` under
`target/p11-offline-run.548nhD8G/`. The immutable v2 intake and attribution
packet is in `D:/sandbox/images/p11-openimages-v1/review-v2/`. Run environment:
Fedora WSL with only loopback, Rust 1.97.1, offline locked release build
(opt-level 3, LTO disabled), Node 24.18.0 for the audit. The detector
exited 0 with no stderr.

- Frozen manifest SHA-256: `67dea2442bb234b7ca2c207e7edd493fa66d32735ef0dac54d5c46e59e5b6d2d`.
- Result log SHA-256: `965cda611d7c93a933940a2d2777e1f8319777eb44b1e276a460f33af5ab8305`.
- Cargo.lock SHA-256: `f3e9323e036657a506215dc56fd1f7531af80e6c61e9515a98ed516b2e71b463`.
- ONNX SHA-256: `4f7d80027d5d7ecf5c176fabc3d86c8ccd791cc5c830d23a96114425cd1f3e57`.

### Review of the five bzh hits

All five are from the initial intake, with different Flickr accounts and
camera models. Each local JPEG decoded and matched the archival Open Images
size and MD5, Commons original SHA-1, and the frozen and observed SHA-256
in both detector rows. The cached Commons revisions retained the matching
historical CC BY 2.0 review. DWT was negative on all five. No changed input,
model mismatch or unavailable result explains the bzh hits.

| Open Images ID | Scene from saved source record | Camera in EXIF |
|---|---|---|
| [`fa31f050e9673345`](https://commons.wikimedia.org/w/index.php?oldid=1322458417) | 2011-06-15 lunar eclipse, Germany | Pentax K200D |
| [`5ca9b17f4623ffaa`](https://commons.wikimedia.org/w/index.php?oldid=1322483398) | 2015-09-28 lunar eclipse | Canon EOS 5D Mark II |
| [`a936663cc66ef2e0`](https://commons.wikimedia.org/w/index.php?oldid=1322459555) | 2011-06-15 lunar eclipse, Italy | Canon PowerShot G11 |
| [`31be9bde16fd52b4`](https://commons.wikimedia.org/w/index.php?oldid=1110470614) | 2012-11-13/14 solar eclipse, Australia | Nikon D5100 |
| [`6df3288942e723d8`](https://commons.wikimedia.org/w/index.php?oldid=1323338025) | 2004-10-28 lunar eclipse, United States | Kodak DX4530 |

The original byte matches and historical records support treating all five
as false positives **under the study's negative-label basis**. A classifier
hit is not evidence that these images actually carry bzh. The Italy record
has a one-day capture-date discrepancy between EXIF and Commons; that does
not affect the byte identity or the archival negative-label basis. The
event labels in the table come from the saved Commons categories.

The eclipse concentration is a post-run observation, not a causal finding
or a prespecified subtype rate. A scan of the frozen Commons categories
found 16 selected rows with an explicit solar or lunar eclipse category,
including eclipse-viewer scenes; 11 of those rows were bzh-negative. The two
2011 views are separate captures of the same event. This exposes a limit of
uploader and duplicate grouping and weakens the independence assumption
for both detectors. Keep all outcomes and denominators unchanged. If a
future study investigates this pattern, freeze an event-grouped sample and
matched non-eclipse controls separately before scoring; do not retune on
this cohort or count it as a new holdout.

## What ran in rehearsal

Based on [green P10 main](https://github.com/gwamoniak/provenance-lens/actions/runs/52015923324)
at `805f7649f81e3953b29e5ae8df0ea392338a33d0`, with local P11 edits
(`source_dirty: true`). Fedora WSL, Rust 1.97.1, Node 22.22.0 for the
round trip; Node 24.18.0 for the audit unit tests. Cargo.lock SHA-256
`f3e9323e036657a506215dc56fd1f7531af80e6c61e9515a98ed516b2e71b463`.
The local weights and 44,705,871-byte export matched the
[reviewed hashes](../CALIBRATION.md#corpus-held-out-generated-by-scriptsgen_calibration_corpuspy).
The vendor positive and negative known-answer test passed. That is a
loader and inference check, not an independent sample.

The separate intake test used two fixture groups: a generated pattern
with a non-primary crop, and IMATAG's negative example. Neither group nor
any derivative is eligible for a future holdout.

| Rehearsal | Hits | Completed negatives | Missing | Unavailable | Planned |
|---|---:|---:|---:|---:|---:|
| DWT, either build | 0 | 2 | 0 | 0 | 2 |
| bzh, no model | 0 | 0 | 0 | 2 | 2 |
| bzh, pinned model | 1 | 1 | 0 | 0 | 2 |

**Counterexample.** [The fixture generator](../../scripts/gen_watermark_vectors.py)
writes `base_image(2)` directly to `watermark/clean_base.png` without
embedding anything. SHA-256:
`b9e4815f233a970be4d4fc4136c706c406535ba1c62ab7a7a280d4a14639d416`.
The planned probe and native CLI both reported a bzh hit; the CLI verdict
was **Indicated**. This is a false positive, not evidence that the file
came from IMATAG. Keep it as a regression case for the pinned model.
Do not silently remove this file, special-case its hash or retune the
threshold. Investigate synthetic graphics separately from photographs.

## Repeat locally

From the repository root in a POSIX shell, point `PROVENANCE_LENS_BZH_ONNX`
at the reviewed local model for the optional steps. No image upload is needed.

    node scripts/calibration_audit_test.mjs
    cargo build --offline --locked -p provenance-core --example measure_fpr
    node scripts/calibration_probe_test.mjs
    cargo test --offline --locked -p provenance-core --features stable-signature --test stable_signature -- --ignored
    cargo build --offline --locked -p provenance-core --features stable-signature --example measure_fpr
    node scripts/calibration_probe_test.mjs target/debug/examples/measure_fpr --with-model --wrong-model
    cargo run --offline --locked -p provenance-cli -- verify --json --watermark-model "$PROVENANCE_LENS_BZH_ONNX" crates/provenance-core/tests/vectors/watermark/clean_base.png

The last command intentionally reports Indicated (CLI exit 10). The test
uses separate invocations for an invalid model and the real model. The
ordinary CI path needs no weights; the optional model job exercises both.
Preflight rejects absent and swapped inputs. Post-run audit checks the
SHA-256 of the entire frozen plan against every new row, rejects a relabeled
rehearsal and preserves unavailable outcomes. See the [run format](../CALIBRATION.md#prespecified-holdout-workflow-p5).

## Sourcing protocol and remaining positive evidence

1. **Clean originals:** start with the [Open Images validation index (CSV)](https://storage.googleapis.com/openimages/2018_04/validation/validation-images-with-rotation.csv).
   The metadata endpoint responded HTTP 200, 15,245,485 bytes, last modified
   2018-05-17. This predates the target schemes; it is not proof of what a
   URL serves today. See [field definitions](https://storage.googleapis.com/openimages/web/download_v7.html)
   and [Google's license caveat](https://storage.googleapis.com/openimages/web/factsfigures_v7.html).
   Images are listed as CC BY 2.0, not covered by the annotation license.
   Verify each original's permission, author, attribution and date on
   `OriginalLandingURL`. Keep records locally. Use `OriginalURL`, not the
   changing thumbnail or a resized distribution. Reconcile archived size
   and OriginalMD5 for historical identity, record SHA-256 for the plan,
   and exclude uncertain, substituted or unlicensed files before freezing.
2. **Sample without leakage:** specify the target population, random seed,
   selection order, exclusions and stopping rule before scoring. Screen for
   bursts, edits, shared authors, duplicate uploads, and overlap with DIV2K,
   prior calibration, rehearsals and training data where known. One per
   photographer is a conservative starting filter, not proof of independence.
   Group related files and manually review near duplicates. Keep a separate
   pilot out of the final sample. Log exclusions and report any unknown
   training overlap. Do not select only easy-to-classify images.
3. **Freeze at least 3,000 reviewed independent clean originals**, one
   primary per group. Preserve acquisition and permission records, label
   basis, exact code, model, detector rules and the preflight digest.
   DWT requires an exact known payload; bzh uses `logits[0] < 0`.
   Evaluate each detector separately with complete coverage. For zero
   hits in 3,000 independent trials, the one-sided 95% upper limit is
   `1 − 0.05^(1/3000)` ≈ 0.09981%. For nonzero hits use the actual
   exact bound; require strictly below 0.1%. Do not replace missing rows,
   extend the sample after seeing results or generalize to all images.
4. **Genuine bzh positives:** the [IMATAG dataset listing](https://huggingface.co/api/datasets?author=imatag)
   and [exact-name search](https://huggingface.co/api/datasets?search=stable-signature-bzh)
   returned no datasets on this check. Ask [IMATAG](https://pages.imatag.com/contact-us-imatag)
   for licensed, unseen originals with generation records matching the
   [demo detector](https://huggingface.co/imatag/stable-signature-bzh-detector-resnet18).
   Alternatively, after reviewing base-model and output terms, use their
   [watermarked SDXL VAE recipe](https://huggingface.co/imatag/stable-signature-bzh-sdxl-vae-medium)
   with independently chosen prompts and seeds, alongside matched controls.
   Confirm the watermark variant/key independently of the detector response.
   Freeze generator versions, permissions, labels, sample size and analysis
   before inference. Keep every generated original, including misses.
   Report hits, misses, unavailable and missing, completed sensitivity and
   uncertainty separately from FPR. Label local generations as such, not
   independent vendor field data. Never use VAE-roundtripped photos, the
   demo pair or detector-selected positives as a sensitivity study.

No new corpus was collected or scored **during the rehearsal**. The local
DIV2K and proxy sets are historical material, not fresh evidence.

## Open Images intake after the rehearsal

The initial 3,000 downloads are a candidate pool, not an approved study.
The local-only review permits a historical source record when the Open Images
original size and MD5, Commons original SHA-1, Flickr photo and account,
dated CC BY 2.0 review and page evidence agree. Preserve the full attribution
and revision. This exception is not a live Flickr check, a rights guarantee
or permission to redistribute. Exclude disputes and unresolved restrictions.

For the local selection, retain the established seeded profile-first order
(`p11-openimages-v1:` + ImageID, SHA-256), screen against previous material,
and keep the first eligible original per connected source group. Group
ambiguous shared credits, devices, events and visual matches conservatively.
Refill in order with the same checks to 3,000 groups before scoring. Preserve
the decision ledger, attribution and inputs outside Git. Record unknown
training overlap and check the earlier 61 private photographs separately.
Do not claim retrospective preregistration or infer independence from counts.

Use the unchanged thresholds above. Freeze only after a clean local commit;
record the digest from the manifest-only audit. Obtain separate approval of
that exact manifest before inference. No numerical claim follows from intake.

## Access checks, 2026-12-27

- [Anthropic](https://support.claude.com/en/articles/16266773-how-claude-marks-ai-generated-content)
  describes private-preview text detection for eligible organizations.
  Its file Content Checker is separate. No project API access, independent
  marked text set, genuine signed Anthropic positive or per-use consent
  established. Keep Claude text disabled.
- [Google DeepMind](https://deepmind.google/models/synthid/) describes
  expanding its interactive SynthID Detector to everyone. This does not
  supply the project with a local decoder or programmatic verification
  contract. [Google Cloud Verify AI](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/ai-content-detection)
  requires allowlisting and describes a statistical likelihood and C2PA,
  not a SynthID detection result. No independent fixture set, approved
  upload exception or per-use consent. Keep SynthID disabled.
- [Registry](../../crates/provenance-core/src/layers/registry.rs) remains
  NotEvaluated. No reviewed deployment, pinned operator trust, approved
  client proof verification or lookup consent established. An offline
  prototype is not a service.

No sample was sent, access requested or external account used. Signed
declarations remain descriptive; no heuristic replaces an unavailable check.
