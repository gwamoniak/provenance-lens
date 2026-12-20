#!/usr/bin/env bash
# Publish a candidate branch for review only. Never force-push or merge.
set -euo pipefail

branch=$1
base=$2
title=$3
body=$4
shift 4
open=$(gh pr list --state open --base "$base" --head "$branch" --json url --jq '.[].url')
if [[ -n "$open" ]]; then
  printf 'Review already open: %s\n' "$open" >> "$GITHUB_STEP_SUMMARY"
  exit 0
fi

if remote=$(git ls-remote --exit-code origin "refs/heads/$branch"); then
  candidate=${remote%%[[:space:]]*}
  note="Reused candidate from an earlier run. See its checks for validation."
else
  [[ $? == 2 ]] || { echo "Could not read candidate branch" >&2; exit 1; }
  git -c user.name='provenance-lens maintenance' -c user.email='actions@github.com' add -- "$@"
  git -c user.name='provenance-lens maintenance' -c user.email='actions@github.com' commit -m "$title"
  candidate=$(git rev-parse HEAD)
  git push origin "HEAD:refs/heads/$branch"
  note="Prepared candidate in this run. See its checks for validation."
fi

compare="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/compare/$base...${branch}?expand=1"
if output=$(gh pr create --draft --base "$base" --head "$branch" --title "$title" --body-file "$body" 2>&1); then
  printf 'Opened draft review: %s\n' "$output" >> "$GITHUB_STEP_SUMMARY"
else
  printf 'Review incomplete. Open a draft manually from %s.\n\nCandidate: `%s`. %s\n\nGitHub response:\n\n```\n%s\n```\n' \
    "$compare" "$candidate" "$note" "$output" >> "$GITHUB_STEP_SUMMARY"
  exit 1
fi
