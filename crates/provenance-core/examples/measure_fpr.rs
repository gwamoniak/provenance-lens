//! False-positive-rate measurement for the watermark detectors (roadmap
//! plan, W1 historical observation gate; N6 requires source-grouped holdout evidence).
//!
//! Point it at a directory of images KNOWN to carry no Stable Diffusion
//! watermark (personal photos, a stock-photo dump, …); it runs the exact
//! production probe on every .jpg/.jpeg/.png and reports the hit rate.
//! Every hit on a clean corpus is a false positive. The corpus is NOT part
//! of the repo (bare-machine rule: repo tests use only the committed
//! vectors); record the measured number in the roadmap plan.
//!
//!     cargo run --release -p provenance-core --example measure_fpr -- <dir>
//!
//! With `--model <bzh.onnx>` (needs `--features stable-signature`) the
//! IMATAG bzh classifier is measured over the same corpus alongside the
//! DWT detector; hits are reported per detector.

use std::io::Read;
use std::path::Path;

use provenance_core::layers::sd_dwt::SdInvisibleWatermark;
use provenance_core::layers::watermark::{
    decode_rgb, DecodedImage, DetectorResult, WatermarkDetector,
};

#[path = "measure_fpr/planned.rs"]
mod planned;

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.first().is_some_and(|arg| arg == "--manifest") {
        if let Err(err) = planned::run(&args[1..]) {
            eprintln!("measure_fpr: {err}");
            std::process::exit(2);
        }
        return;
    }
    let mut dir = None;
    let mut model = None;
    let mut it = args.iter();
    while let Some(arg) = it.next() {
        match arg.as_str() {
            "--model" if model.is_none() => {
                model = Some(it.next().unwrap_or_else(|| usage()).clone())
            }
            other if dir.is_none() && !other.starts_with("--") => dir = Some(other.to_string()),
            _ => usage(),
        }
    }
    let dir = dir.unwrap_or_else(|| usage());
    let detectors: Vec<Box<dyn WatermarkDetector>> = vec![Box::new(SdInvisibleWatermark)];
    #[cfg(feature = "stable-signature")]
    let mut detectors = detectors;
    #[cfg(feature = "stable-signature")]
    if let Some(model_path) = &model {
        use provenance_core::layers::stable_signature::StableSignatureBzh;
        match read_bounded(
            Path::new(model_path),
            provenance_core::layers::stable_signature::MAX_MODEL_BYTES,
        )
        .map_err(|e| e.to_string())
        .and_then(|bytes| StableSignatureBzh::from_onnx_bytes(&bytes))
        {
            Ok(det) => detectors.push(Box::new(det)),
            Err(err) => {
                eprintln!("measure_fpr: cannot load model {model_path}: {err}");
                std::process::exit(2);
            }
        }
    }
    #[cfg(not(feature = "stable-signature"))]
    if model.is_some() {
        eprintln!("measure_fpr: --model needs --features stable-signature");
        std::process::exit(2);
    }
    let (mut examined, mut skipped) = (0u64, 0u64);
    let mut hits_per: Vec<u64> = vec![0; detectors.len()];
    let mut completed_per = vec![0u64; detectors.len()];
    let mut unavailable_per = vec![0u64; detectors.len()];

    let mut stack = vec![std::path::PathBuf::from(&dir)];
    while let Some(current) = stack.pop() {
        let entries = match std::fs::read_dir(&current) {
            Ok(entries) => entries,
            Err(err) => {
                eprintln!("skipping {}: {err}", current.display());
                continue;
            }
        };
        for entry in entries.flatten() {
            let path = entry.path();
            if entry.file_type().is_ok_and(|kind| kind.is_dir()) {
                stack.push(path);
                continue;
            }
            if !matches!(
                path.extension()
                    .and_then(|e| e.to_str())
                    .map(str::to_ascii_lowercase)
                    .as_deref(),
                Some("jpg" | "jpeg" | "png")
            ) {
                continue;
            }
            match load_rgb(&path) {
                Some(image) => {
                    examined += 1;
                    for (idx, detector) in detectors.iter().enumerate() {
                        match detector.probe(&image) {
                            DetectorResult::Detected(hit) => {
                                hits_per[idx] += 1;
                                completed_per[idx] += 1;
                                println!("FALSE POSITIVE  {}  ({})", path.display(), hit.source);
                            }
                            DetectorResult::NotDetected => completed_per[idx] += 1,
                            DetectorResult::Unavailable { reason } => {
                                unavailable_per[idx] += 1;
                                eprintln!(
                                    "{} unavailable on {}: {reason}",
                                    detector.vendor(),
                                    path.display()
                                );
                            }
                        }
                    }
                }
                None => skipped += 1,
            }
        }
    }

    println!("examined {examined} images, skipped {skipped} (undecodable/too small)");
    for (idx, detector) in detectors.iter().enumerate() {
        let hits = hits_per[idx];
        print!("{}: {hits} false positives", detector.vendor());
        let completed = completed_per[idx];
        if completed > 0 {
            print!(
                " ({:.4}% of {completed} completed checks)",
                hits as f64 / completed as f64 * 100.0
            );
        }
        println!(", {} unavailable", unavailable_per[idx]);
    }
    println!("These are file observations, not verified independent sources. Use the N6 source-group audit and confidence bounds before any population-rate claim.");
}

fn load_rgb(path: &Path) -> Option<DecodedImage> {
    let bytes = read_bounded(path, provenance_core::pipeline::MAX_ASSET_BYTES).ok()?;
    decode_rgb(&bytes).ok()
}

fn usage() -> ! {
    eprintln!("usage: measure_fpr <directory of clean images> [--model <bzh.onnx>]\n       measure_fpr --manifest <plan.json> [--model <bzh.onnx>]");
    std::process::exit(2);
}

fn read_bounded(path: &Path, max: usize) -> std::io::Result<Vec<u8>> {
    if !path.metadata()?.is_file() {
        return Err(std::io::Error::other("expected a regular file"));
    }
    let mut bytes = Vec::new();
    std::fs::File::open(path)?
        .take(max as u64 + 1)
        .read_to_end(&mut bytes)?;
    if bytes.len() > max {
        return Err(std::io::Error::new(
            std::io::ErrorKind::FileTooLarge,
            "byte limit exceeded",
        ));
    }
    Ok(bytes)
}
