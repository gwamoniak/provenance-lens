use std::{
    collections::HashSet,
    io::{self, Write},
    path::Path,
    process::Command,
};

use provenance_core::pipeline::MAX_ASSET_BYTES;
use serde_json::{json, Value};
use sha2::{Digest, Sha256};

use super::{decode_rgb, read_bounded, DetectorResult, SdInvisibleWatermark, WatermarkDetector};

const BZH: &str = "imatag-stable-signature-bzh";
const MODEL_SHA256: &str = "4f7d80027d5d7ecf5c176fabc3d86c8ccd791cc5c830d23a96114425cd1f3e57";

fn git(args: &[&str]) -> Result<String, String> {
    let output = Command::new("git")
        .current_dir(env!("CARGO_MANIFEST_DIR"))
        .args(args)
        .output()
        .map_err(|e| e.to_string())?;
    if !output.status.success() {
        return Err("cannot identify source checkout".into());
    }
    Ok(String::from_utf8_lossy(&output.stdout).trim().to_owned())
}

fn field<'a>(value: &'a Value, key: &str) -> Result<&'a str, String> {
    value[key]
        .as_str()
        .filter(|s| !s.trim().is_empty())
        .ok_or_else(|| format!("missing {key}"))
}

fn is_sha256(value: &str) -> bool {
    value.len() == 64
        && value
            .bytes()
            .all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
}

fn hash(bytes: &[u8]) -> String {
    format!("{:x}", Sha256::digest(bytes))
}

fn load_model(path: Option<&Path>) -> (Result<Box<dyn WatermarkDetector>, String>, Option<String>) {
    let Some(path) = path else {
        return (Err("model file not provided".into()), None);
    };
    #[cfg(not(feature = "stable-signature"))]
    {
        let _ = path;
        (
            Err("stable-signature is not compiled into this build".into()),
            None,
        )
    }
    #[cfg(feature = "stable-signature")]
    {
        use provenance_core::layers::stable_signature::{StableSignatureBzh, MAX_MODEL_BYTES};
        let bytes = match read_bounded(path, MAX_MODEL_BYTES) {
            Ok(bytes) => bytes,
            Err(e) => return (Err(e.to_string()), None),
        };
        let observed = hash(&bytes);
        let detector = StableSignatureBzh::from_onnx_bytes(&bytes)
            .map(|det| Box::new(det) as Box<dyn WatermarkDetector>);
        (detector, Some(observed))
    }
}

pub(super) fn run(args: &[String]) -> Result<(), String> {
    let (manifest, model_path) = match args {
        [manifest] => (Path::new(manifest), None),
        [manifest, flag, model] if flag == "--model" => {
            (Path::new(manifest), Some(Path::new(model)))
        }
        _ => super::usage(),
    };
    let bytes = read_bounded(manifest, MAX_ASSET_BYTES).map_err(|e| e.to_string())?;
    let plan_sha256 = hash(&bytes);
    let plan: Value = serde_json::from_slice(&bytes).map_err(|e| e.to_string())?;
    if plan.get("results").is_some() {
        return Err("probe requires a plan without embedded results".into());
    }
    let run = &plan["run"];
    if let Some(purpose) = run.get("purpose") {
        if !matches!(purpose.as_str(), Some("rehearsal" | "clean-fpr")) {
            return Err("invalid run purpose".into());
        }
    }
    let run_id = field(run, "id")?;
    let revision = git(&["rev-parse", "HEAD"])?;
    if field(run, "revision")? != revision {
        return Err("planned revision does not match source checkout".into());
    }
    let source_dirty = !git(&["status", "--porcelain"])?.is_empty();
    let planned = run["detectors"]
        .as_object()
        .ok_or("requested detectors required")?;
    let dwt = SdInvisibleWatermark;
    if planned.get(dwt.vendor()) != Some(&Value::Null)
        || planned.keys().any(|key| key != dwt.vendor() && key != BZH)
        || planned
            .get(BZH)
            .is_some_and(|model| model.as_str() != Some(MODEL_SHA256))
    {
        return Err("unknown detector or unreviewed model".into());
    }
    if model_path.is_some() && !planned.contains_key(BZH) {
        return Err("model supplied for an unrequested detector".into());
    }
    let samples = plan["samples"].as_array().ok_or("samples required")?;
    let mut primaries = Vec::new();
    let mut holdout = HashSet::new();
    let mut selected = HashSet::new();
    for sample in samples {
        let source = field(sample, "source_id")?;
        match field(sample, "split")? {
            "holdout" => {
                holdout.insert(source);
            }
            "calibration" => {}
            _ => return Err("invalid split".into()),
        }
        let primary = sample
            .get("primary")
            .map(|v| v.as_bool().ok_or("invalid primary flag"))
            .transpose()?
            .unwrap_or(false);
        if !primary {
            continue;
        }
        if sample["split"] != "holdout" || !selected.insert(source) {
            return Err("one primary per holdout source required".into());
        }
        let expected = field(sample, "sha256")?;
        if !is_sha256(expected) {
            return Err("invalid primary digest".into());
        }
        primaries.push((source, expected, field(sample, "path")?));
    }
    if selected.is_empty() || selected != holdout {
        return Err("missing primary holdout file".into());
    }

    let (bzh, observed_model) = load_model(model_path);
    let base = manifest.parent().unwrap_or_else(|| Path::new("."));
    let mut out = io::BufWriter::new(io::stdout().lock());
    for (source, expected, path) in primaries {
        let mut observed = None;
        let decoded = match read_bounded(&base.join(path), MAX_ASSET_BYTES) {
            Ok(bytes) => {
                let actual = hash(&bytes);
                let matches = actual == expected;
                observed = Some(actual);
                if matches {
                    decode_rgb(&bytes).map_err(|e| ("decode_failed", e))
                } else {
                    Err((
                        "digest_mismatch",
                        "file differs from the planned digest".into(),
                    ))
                }
            }
            Err(e) => {
                let reason = if e.kind() == io::ErrorKind::FileTooLarge {
                    "too_large"
                } else {
                    "read_failed"
                };
                // OS error codes are useful; paths are not written into the rows.
                Err((reason, e.to_string()))
            }
        };
        for (detector, model) in planned {
            let outcome = match (&decoded, detector.as_str()) {
                (Err((reason, detail)), _) => ("unavailable", Some(*reason), Some(detail.clone())),
                (Ok(image), BZH) => match &bzh {
                    Ok(probe) => describe(probe.probe(image)),
                    Err(detail) => (
                        "unavailable",
                        Some("model_unavailable"),
                        Some(detail.clone()),
                    ),
                },
                (Ok(image), _) => describe(dwt.probe(image)),
            };
            let row = json!({
                "source_id": source, "sha256": expected, "observed_sha256": observed,
                "run_id": run_id, "plan_sha256": plan_sha256, "revision": revision, "source_dirty": source_dirty,
                "detector": detector, "model_sha256": model,
                "observed_model_sha256": if detector == BZH { observed_model.as_deref() } else { None },
                "outcome": outcome.0, "reason": outcome.1, "detail": outcome.2,
            });
            writeln!(out, "{row}").map_err(|e| e.to_string())?;
        }
    }
    out.flush().map_err(|e| e.to_string())
}

fn describe(result: DetectorResult) -> (&'static str, Option<&'static str>, Option<String>) {
    match result {
        DetectorResult::Detected(hit) => ("hit", None, Some(hit.source)),
        DetectorResult::NotDetected => ("negative", None, None),
        DetectorResult::Unavailable { reason } => {
            ("unavailable", Some("probe_unavailable"), Some(reason))
        }
    }
}
