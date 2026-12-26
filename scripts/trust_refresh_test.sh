#!/usr/bin/env bash
# Simulate upstream responses without changing the project's anchors.
set -euo pipefail
root=$PWD
stage=$(mktemp -d)
trap 'rm -f -- "$stage/scripts" "$stage/extension/trust/anchors.pem" "$stage/upstream.pem"; rmdir "$stage/extension/trust" "$stage/extension" "$stage"' EXIT
mkdir -p "$stage/extension/trust"
ln -s "$root/scripts" "$stage/scripts"
cd "$stage"
output=extension/trust/anchors.pem
cp "$root/$output" "$output"
cp "$output" upstream.pem
curl() {
  [[ ${UNAVAILABLE:-0} == 0 ]] || return 22
  cp upstream.pem "${@: -1}"
}
export -f curl

# bash is used here so the child sees the curl test double.
baseline=$(sha256sum "$output")
bash scripts/update_trust_list.sh
[[ $(sha256sum "$output") == "$baseline" ]]
if UNAVAILABLE=1 bash scripts/update_trust_list.sh; then exit 1; fi
[[ $(sha256sum "$output") == "$baseline" ]]
printf '\n-----BEGIN CERTIFICATE-----\n' >> upstream.pem
if bash scripts/update_trust_list.sh 2>/dev/null; then exit 1; fi
[[ $(sha256sum "$output") == "$baseline" ]]
cp "$root/crates/provenance-core/tests/vectors/test_ca.pem" upstream.pem
bash scripts/update_trust_list.sh
grep -Fq 'Certificates: 1' "$output"
cmp <(sed '1,4d' "$output") upstream.pem
echo 'Trust updater: unchanged, failed upstream, malformed input, and valid isolated replacement passed.'
