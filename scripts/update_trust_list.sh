#!/bin/sh
# Refresh extension/trust/anchors.pem from the official C2PA conformance
# trust list. Run from the repo root; commit the result. The provenance
# header (source, date, sha256) makes every refresh auditable.
set -eu

URL="https://raw.githubusercontent.com/c2pa-org/conformance-public/main/trust-list/C2PA-TRUST-LIST.pem"
OUT="extension/trust/anchors.pem"
TMP="$(mktemp)"
trap 'rm -f -- "$TMP" "${PENDING:-}"' EXIT
PENDING="$(mktemp "${OUT}.XXXXXX")"

curl -sSf --max-time 60 --max-filesize 1048576 "$URL" -o "$TMP"
metadata="$(node --input-type=module -e '
import {existsSync,readFileSync} from "node:fs";
import {checkAnchors} from "./scripts/package_checks.mjs";
const [candidate,installed]=process.argv.slice(1);
const next=checkAnchors(readFileSync(candidate,"utf8"),true);
const old=existsSync(installed) ? checkAnchors(readFileSync(installed,"utf8"),true) : null;
console.log(old?.certificate_content_sha256===next.certificate_content_sha256 ? "unchanged" : `${next.certificates} ${next.sha256}`);
' "$TMP" "$OUT")"
if [ "$metadata" = unchanged ]; then
  echo "trust list unchanged"
  exit 0
fi
COUNT="${metadata%% *}"
SHA="${metadata#* }"

{
  echo "# Provenance Lens trust anchors — official C2PA conformance trust list."
  echo "# Source: $URL"
  echo "# Fetched: $(date -u +%Y-%m-%dT%H:%M:%SZ)   Certificates: $COUNT   sha256: $SHA"
  echo "# Refresh with: sh scripts/update_trust_list.sh   (commit the result)"
  cat "$TMP"
} > "$PENDING"
chmod 644 "$PENDING"
mv -f -- "$PENDING" "$OUT"
echo "wrote $OUT ($COUNT certificates, sha256 $SHA)"
