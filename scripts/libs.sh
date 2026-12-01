#!/usr/bin/env bash
# Shared by build-all.sh, test-all.sh and publish-all.sh: finds the publishable libs by itself.
# - Angular library: project with "projectType": "library" in angular.json; built with ng-packagr into dist/<project>.
# - Plain npm package: projects/<dir>/package.json outside angular.json and without "private": true;
#   uses its own scripts (test, e2e, build) and is published from its own folder.

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REGISTRY="https://registry.npmjs.org/"

# One line per lib: "<kind> <project> <package name> <version>" (kind: ng or npm).
list_libs() {
  (cd "$ROOT" && node -e '
    const fs = require("fs");
    const path = require("path");
    const angular = JSON.parse(fs.readFileSync("angular.json", "utf8")).projects;
    const roots = new Set();
    const rows = [];
    for (const [project, config] of Object.entries(angular)) {
      roots.add(path.normalize(config.root));
      if (config.projectType !== "library") {
        continue;
      }
      const pkg = JSON.parse(fs.readFileSync(path.join(config.root, "package.json"), "utf8"));
      rows.push(["ng", project, pkg.name, pkg.version]);
    }
    for (const dir of fs.readdirSync("projects").sort()) {
      const root = path.join("projects", dir);
      const file = path.join(root, "package.json");
      if (roots.has(root) || !fs.existsSync(file)) {
        continue;
      }
      const pkg = JSON.parse(fs.readFileSync(file, "utf8"));
      if (pkg.private !== true && pkg.name && pkg.version) {
        rows.push(["npm", dir, pkg.name, pkg.version]);
      }
    }
    console.log(rows.map(row => row.join(" ")).join("\n"));
  ')
}

published_version() {
  npm view "$1" version --registry="$REGISTRY" 2>/dev/null || echo ""
}

# "new" (never published), "publish" (above latest), "same" (already on npm) or "behind" (below latest).
version_state() {
  local name=$1 version=$2
  local versions
  versions=$(npm view "$name" versions --json --registry="$REGISTRY" 2>/dev/null || echo "")
  node -e '
    const [version, raw] = process.argv.slice(1);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed === null || parsed.error) {
      console.log("new");
      process.exit(0);
    }
    const list = [].concat(parsed);
    if (list.includes(version)) {
      console.log("same");
      process.exit(0);
    }
    const parts = text => text.split("-")[0].split(".").map(Number);
    const [a, b] = [parts(version), parts(list.at(-1))];
    const diff = a.map((n, i) => n - b[i]).find(n => n !== 0) ?? 0;
    console.log(diff > 0 ? "publish" : "behind");
  ' "$version" "$versions"
}

has_script() {
  (cd "$ROOT/projects/$1" && node -e 'process.exit(require("./package.json").scripts?.[process.argv[1]] ? 0 : 1)' "$2")
}

# Plain npm packages keep their own devDependencies.
install_if_needed() {
  local dir="$ROOT/projects/$1"
  if [ ! -d "$dir/node_modules" ] && (cd "$dir" && node -e 'process.exit(Object.keys(require("./package.json").devDependencies ?? {}).length ? 0 : 1)'); then
    echo "==> Installing $1 dependencies"
    (cd "$dir" && npm install)
  fi
}

build_lib() {
  local kind=$1 project=$2
  if [ "$kind" = ng ]; then
    (cd "$ROOT" && npx ng build "$project")
  elif has_script "$project" build; then
    install_if_needed "$project"
    (cd "$ROOT/projects/$project" && npm run build)
  else
    echo "    (no build step)"
  fi
}

test_lib() {
  local kind=$1 project=$2
  if [ "$kind" = ng ]; then
    (cd "$ROOT" && npx ng test "$project" --watch=false)
    return
  fi
  install_if_needed "$project"
  local ran=0
  for script in test e2e; do
    if has_script "$project" "$script"; then
      (cd "$ROOT/projects/$project" && npm run "$script")
      ran=1
    fi
  done
  if [ "$ran" = 0 ]; then
    echo "    (no tests)"
  fi
}

publish_lib() {
  local kind=$1 project=$2 dry_run=${3:-}
  if [ "$kind" = ng ]; then
    (cd "$ROOT/dist/$project" && npm publish --registry="$REGISTRY" $dry_run)
  else
    (cd "$ROOT/projects/$project" && npm publish --registry="$REGISTRY" $dry_run)
  fi
}
