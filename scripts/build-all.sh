#!/usr/bin/env bash
# Builds every lib, then the test-libs app.
set -e
. "$(dirname "$0")/libs.sh"

while read -r kind project name version; do
  echo ""
  echo "==> Building $name ($version)"
  build_lib "$kind" "$project" < /dev/null
done <<< "$(list_libs)"

echo ""
echo "==> Building test-libs"
(cd "$ROOT" && npx ng build test-libs)
