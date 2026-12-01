#!/usr/bin/env bash
# Tests, builds and publishes every lib whose local version is not on npm yet (new libs included).
# Refuses a lib with uncommitted changes: what goes to npm has to be what is in git.
# --dry-run: does everything except sending to npm.
set -e
. "$(dirname "$0")/libs.sh"
DRY_RUN=""
if [ "$1" = --dry-run ]; then
  DRY_RUN="--dry-run"
fi

pending=()
while read -r kind project name version; do
  state=$(version_state "$name" "$version")
  published=$(published_version "$name")
  if [ "$state" = same ]; then
    echo ""
    echo "==> Skipping $name (version $version already published, unchanged)"
    continue
  fi
  if [ "$state" = behind ]; then
    echo ""
    echo "==> Skipping $name: local $version is below npm $published (this branch is behind; bump or switch branch)"
    continue
  fi
  if [ -n "$(cd "$ROOT" && git status --porcelain -- "projects/$project")" ]; then
    echo ""
    echo "==> $name has uncommitted changes in projects/$project; commit before publishing."
    exit 1
  fi
  pending+=("$kind $project $name $version ${published:-new}")
done <<< "$(list_libs)"

if [ ${#pending[@]} -eq 0 ]; then
  echo ""
  echo "==> Nothing to publish"
  exit 0
fi

echo ""
echo "==> Branch: $(cd "$ROOT" && git branch --show-current). To publish:"
for row in "${pending[@]}"; do
  set -- $row
  echo "    $3 ($5 -> $4)"
done

for row in "${pending[@]}"; do
  set -- $row
  echo ""
  echo "==> Testing $3"
  test_lib "$1" "$2" < /dev/null
done

for row in "${pending[@]}"; do
  set -- $row
  echo ""
  echo "==> Building $3"
  build_lib "$1" "$2" < /dev/null
  echo "==> Publishing $3 ($5 -> $4)"
  publish_lib "$1" "$2" $DRY_RUN < /dev/null
done
