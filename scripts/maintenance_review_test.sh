#!/usr/bin/env bash
set -euo pipefail

testdir=$(mktemp -d)
trap 'rm -f -- "$testdir/trace" "$testdir/summary" "$testdir/body"; rmdir "$testdir"' EXIT
export GITHUB_STEP_SUMMARY="$testdir/summary"
export GITHUB_SERVER_URL=https://example.invalid GITHUB_REPOSITORY=test/lens
trace="$testdir/trace"
branch=candidate
sha=0123456789abcdef0123456789abcdef01234567
printf 'review\n' > "$testdir/body"

gh() {
  case "$1 $2" in
    'pr list')
      if [[ $mode == open ]]; then echo https://example.invalid/review/1; fi ;;
    'pr create')
      [[ $* == *'--draft --base test-base --head candidate'* ]] || return 99
      echo draft >> "$trace"
      if [[ $mode == denied ]]; then echo 'PR creation denied' >&2; return 1; fi
      echo https://example.invalid/review/1 ;;
    *) return 99 ;;
  esac
}
git() {
  case "$1" in
    ls-remote)
      case "$mode" in
        fresh) return 2 ;;
        unreachable) return 128 ;;
        *) printf '%s\trefs/heads/%s\n' "$sha" "$branch" ;;
      esac ;;
    -c) echo "${5}" >> "$trace" ;;
    rev-parse) echo "$sha" ;;
    push) echo push >> "$trace" ;;
    *) return 99 ;;
  esac
}
export -f gh git
export sha branch trace
for mode in open fresh existing denied unreachable; do
  : > "$trace"
  : > "$GITHUB_STEP_SUMMARY"
  rc=0
  mode="$mode" bash scripts/maintenance_review.sh "$branch" test-base 'Candidate' "$testdir/body" Cargo.lock || rc=$?
  case "$mode" in
    open) [[ $rc == 0 && ! -s "$trace" ]]; grep -Fq 'Review already open' "$GITHUB_STEP_SUMMARY" ;;
    fresh) [[ $rc == 0 && $(<"$trace") == $'add\ncommit\npush\ndraft' ]] ;;
    existing) [[ $rc == 0 && $(<"$trace") == draft ]] ;;
    denied)
      [[ $rc == 1 && $(<"$trace") == draft ]]
      grep -Fq "$sha" "$GITHUB_STEP_SUMMARY"
      grep -Fq 'PR creation denied' "$GITHUB_STEP_SUMMARY"
      grep -Fq '/compare/test-base...candidate' "$GITHUB_STEP_SUMMARY" ;;
    unreachable) [[ $rc == 1 && ! -s "$trace" ]] ;;
  esac
done
echo 'Maintenance handoff: new/existing branch, existing review, denied draft and failed remote read passed.'
