#!/usr/bin/env bash
# Sourced by the draft workflow; the read-only rehearsal stops at this check.
set -euo pipefail
manifest=crates/provenance-core/Cargo.toml
pin=$(sed -nE 's/^c2pa = \{ version = "=([0-9]+\.[0-9]+\.[0-9]+)".*/\1/p' "$manifest")
if [[ -z "$pin" ]]; then
  echo 'Cannot prepare an SDK candidate from a manifest without an exact pin.' >&2
  exit 1
fi
latest=$(curl -fsS --max-time 30 -A 'provenance-lens-bot (github actions)' https://crates.io/api/v1/crates/c2pa |
  node -e 'const v=JSON.parse(require("node:fs").readFileSync(0,"utf8")).crate.max_stable_version;
    if(typeof v !== "string" || !/^\d+\.\d+\.\d+$/.test(v)) throw Error("Invalid stable SDK version");
    console.log(v)')
echo "pinned=$pin latest=$latest" >> "$GITHUB_STEP_SUMMARY"
if [[ "$pin" == "$latest" || "$(printf '%s\n%s\n' "$pin" "$latest" | sort -V | tail -1)" != "$latest" ]]; then
  echo 'No newer stable SDK.' >> "$GITHUB_STEP_SUMMARY"
  exit 0
fi
boxes=$(curl -fsS --max-time 30 "https://raw.githubusercontent.com/contentauth/c2pa-rs/c2pa-v$latest/sdk/src/jumbf/boxes.rs")
if ! grep -Fq 'checked_sub(header.size)' <<< "$boxes" || grep -Fq 'bytes_left -= header.size;' <<< "$boxes"; then
  echo 'SDK candidate failed the existing SaltHash compatibility gate.' >> "$GITHUB_STEP_SUMMARY"
  exit 1
fi
echo "SDK $latest passed the source compatibility check." >> "$GITHUB_STEP_SUMMARY"
