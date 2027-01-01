#!/usr/bin/env bash
# publish-tables.sh: commit one tables.json to main. Used by .github/workflows/tables.yml only.
#
# Usage:  bash scripts/wire/publish-tables.sh <new-tables.json> <base-blob>
#
# <base-blob> is the git blob of tables.json the new file was built from. If main holds another one
# by now, a desk has written the tables since, and its copy stands. Other desks commit to main all
# morning, so a refused push is retried on the newest main. Never a force push.
# Writes published=true or published=false to $GITHUB_OUTPUT.
set -euo pipefail
new="$1"; base="$2"; file="scripts/data/daily/tables.json"
out="${GITHUB_OUTPUT:-/dev/stdout}"
cd "$(git rev-parse --show-toplevel)"
jq -e '.version == 1 and (.sports | length > 0)' "$new" > /dev/null

for attempt in 1 2 3 4 5; do
  git fetch --quiet --depth=1 origin main
  git checkout --quiet --detach FETCH_HEAD
  if [ "$(git rev-parse "HEAD:$file")" != "$base" ]; then
    echo "::notice::tables.json changed on main while this run was working. That copy stands."
    echo "published=false" >> "$out"
    exit 0
  fi
  cp "$new" "$file"
  git add -- "$file"
  git -c user.name="github-actions[bot]" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
    commit --quiet -m "Tables: $(TZ=America/Toronto date +%F), scheduled update"
  if git push --quiet origin HEAD:refs/heads/main; then
    echo "Committed $(git rev-parse --short HEAD) to main."
    echo "published=true" >> "$out"
    exit 0
  fi
  echo "main moved (attempt $attempt); trying again on the newest commit."
  sleep $((attempt * ${RETRY_SECONDS:-5}))
done
echo "::error::Could not push tables.json to main after 5 attempts. The site keeps the last good tables."
exit 1
