#!/usr/bin/env bash
# Tests every lib whose local version is not on npm yet (new libs included).
set -e
. "$(dirname "$0")/libs.sh"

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
  echo ""
  echo "==> Testing $name (${published:-new} -> $version)"
  test_lib "$kind" "$project" < /dev/null
done <<< "$(list_libs)"
