#!/usr/bin/env bash
# Run one existing parser test and keep its evidence even on failure.
set -euo pipefail

target=${1:-}
case "$target" in
  manifest_parsing)
    test -n "$(find fuzz/corpus_seed -maxdepth 1 -type f -print -quit)"
    seeds=(fuzz/corpus_seed)
    limits=(-max_total_time=300)
    ;;
  registry_parsing)
    seeds=()
    limits=(-max_total_time=60 -max_len=2048)
    ;;
  *) echo "usage: $0 manifest_parsing|registry_parsing" >&2; exit 2 ;;
esac
corpus="fuzz/corpus/$target"
mkdir -p "$corpus" "fuzz/artifacts/$target"
artifacts=$(mktemp -d "fuzz/artifacts/$target/run.XXXXXX")
start=$SECONDS
status=0
cargo +nightly fuzz run "$target" "$corpus" "${seeds[@]}" -- "${limits[@]}" \
  -print_final_stats=1 2>&1 | tee "$artifacts/run.log" || status=$?
iterations=$(awk '/^stat::number_of_executed_units:[[:space:]]+[0-9]+$/ {count=$2} END {print count+0}' "$artifacts/run.log")
if (( status == 0 && iterations == 0 )); then
  echo "No executed inputs were reported" >&2
  status=1
fi
printf '%s: %s inputs, %ss elapsed, exit %s. Artifacts: %s\n' \
  "$target" "$iterations" "$((SECONDS-start))" "$status" "$artifacts" | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"
if [[ -f fuzz/Cargo.lock ]]; then
  sha256sum fuzz/Cargo.lock | tee "$artifacts/lock.sha256" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
fi
exit "$status"
