#!/usr/bin/env bash
set -euo pipefail
export GITHUB_STEP_SUMMARY
GITHUB_STEP_SUMMARY=$(mktemp)
trap 'rm -f -- "$GITHUB_STEP_SUMMARY"' EXIT
curl() {
  case "${@: -1}" in
    https://crates.io/api/v1/crates/c2pa)
      [[ "$mode" != offline ]] || return 22
      printf '{"crate":{"max_stable_version":"%s"}}' "$version" ;;
    https://raw.githubusercontent.com/contentauth/c2pa-rs/c2pa-v"$version"/sdk/src/jumbf/boxes.rs)
      [[ "$mode" != missing ]] || return 22
      echo 'checked_sub(header.size)'
      if [[ "$mode" == incompatible ]]; then echo 'bytes_left -= header.size;'; fi ;;
    *) return 99 ;;
  esac
}
export -f curl
export mode version
for mode in current newer offline malformed missing incompatible; do
  : > "$GITHUB_STEP_SUMMARY"
  version=99.0.0
  if [[ "$mode" == current ]]; then version=$(sed -nE 's/^c2pa = \{ version = "=([^"]+)".*/\1/p' crates/provenance-core/Cargo.toml); fi
  if [[ "$mode" == malformed ]]; then version=unexpected; fi
  rc=0
  bash -c 'source scripts/check_sdk_update.sh; echo "draft $pin $latest" >> "$GITHUB_STEP_SUMMARY"' 2>/dev/null || rc=$?
  case "$mode" in
    current) [[ $rc == 0 ]]; grep -q '^No newer stable SDK' "$GITHUB_STEP_SUMMARY" ;;
    newer) [[ $rc == 0 ]]; grep -q '^draft .* 99.0.0$' "$GITHUB_STEP_SUMMARY"; continue ;;
    *) [[ $rc != 0 ]] ;;
  esac
  if grep -q '^draft ' "$GITHUB_STEP_SUMMARY"; then exit 1; fi
done
echo 'SDK metadata, compatibility and failure handling passed.'
