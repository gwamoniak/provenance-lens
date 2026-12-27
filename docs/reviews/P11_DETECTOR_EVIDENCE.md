# P11 — Detector evidence, 2026-12-27

**Decision: keep current scope.** The offline rehearsal passed, but the
optional bzh model flagged a known unwatermarked pattern. No new population
false-positive or sensitivity estimate. No new browser detection, release
authorization, trust change or SDK change.

## What ran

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

## How to obtain the missing inputs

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
