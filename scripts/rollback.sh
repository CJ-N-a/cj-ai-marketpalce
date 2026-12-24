#!/usr/bin/env bash
# Rolls one plugin back to an earlier state, in a new commit on a new branch.
# History is never rewritten: users get the rollback because the commit SHA changes.
#
# Usage: ./scripts/rollback.sh <plugin> [<commit-or-tag>]
# Default target: the state before the last change to the plugin on main.
set -euo pipefail

die() { echo "Error: $*" >&2; exit 1; }

catalog_entry() { # <commit> <plugin>
  git show "$1:.claude-plugin/marketplace.json" 2>/dev/null | node -e '
    const catalog = JSON.parse(require("fs").readFileSync(0, "utf8"));
    const entry = catalog.plugins.find(p => p.name === process.argv[1]);
    if (entry) console.log(JSON.stringify(entry));' "$2"
}

# Return to the starting point if anything fails after the branch is created.
undo() {
  git reset -q --hard
  git checkout -q "$start"
  git branch -q -D "$branch"
  echo "Rollback failed; branch $branch was removed." >&2
}

main() {
  [[ $# -ge 1 && $# -le 2 && $1 != -* ]] || die "usage: $0 <plugin> [<commit-or-tag>]"
  local plugin=$1 base entry source dir last target short
  cd "$(dirname "$0")/.."

  [[ -z $(git status --porcelain) ]] || die "commit or stash your changes first"
  git fetch -q origin main
  base=$(git rev-parse FETCH_HEAD)

  entry=$(catalog_entry "$base" "$plugin")
  [[ -n $entry ]] || die "plugin '$plugin' is not in the catalog on main"
  source=$(node -p 'const s = JSON.parse(process.argv[1]).source; typeof s === "string" ? s : ""' "$entry")
  [[ $source == ./plugins/* ]] || die "'$plugin' is not stored in ./plugins; change its ref or sha in the catalog instead"
  dir=${source#./}

  if [[ $# -eq 2 ]]; then
    target=$(git rev-parse -q --verify "$2^{commit}") || die "unknown commit or tag: $2"
  else
    # --first-parent treats a merged PR as one change.
    last=$(git log --first-parent -1 --format=%H "$base" -- "$dir")
    target=$(git rev-parse -q --verify "$last^1") || die "'$plugin' has no earlier state"
  fi
  short=$(git rev-parse --short "$target")

  git cat-file -e "$target:$dir" 2>/dev/null || die "$dir does not exist in $short"
  ! git diff --quiet "$target" "$base" -- "$dir" || die "'$plugin' on main already matches $short"

  echo "Rolling back $plugin to: $(git log -1 --format='%h %ad %s' --date=short "$target")"
  if [[ $(catalog_entry "$target" "$plugin") != "$entry" ]]; then
    echo "Warning: the catalog entry also differs in $short. It is not rolled back; review it by hand." >&2
  fi

  start=$(git symbolic-ref -q --short HEAD || git rev-parse HEAD)
  branch="rollback/$plugin-$short-$(date +%Y%m%d%H%M%S)"
  git checkout -q --no-track -b "$branch" "$base"
  trap undo EXIT

  git rm -rq -- "$dir"
  git checkout -q "$target" -- "$dir"
  # A versioned plugin reaches users only with a higher version, so the old number cannot come back.
  node -e '
    const fs = require("fs");
    const { execFileSync } = require("child_process");
    const [base, dir, date, commit] = process.argv.slice(1);
    const show = (path) => execFileSync("git", ["show", `${base}:${dir}/${path}`], { encoding: "utf8" });
    const { version } = JSON.parse(show(".claude-plugin/plugin.json"));
    if (!version) process.exit();
    const [major, minor, patch] = version.split(".").map(Number);
    const next = `${major}.${minor}.${patch + 1}`;
    const manifest = `${dir}/.claude-plugin/plugin.json`;
    const text = fs.readFileSync(manifest, "utf8");
    const old = JSON.parse(text).version;
    fs.writeFileSync(manifest, old
      ? text.replace(/("version"\s*:\s*")[^"]+/, `$1${next}`)
      : text.replace(/("name"\s*:\s*"[^"]+",)/, `$1\n  "version": "${next}",`));
    if (old && Number(old.split(".")[0]) !== major) {
      console.error(`Warning: the content is from ${old}, but the new version is ${next}. Check the plugins that depend on it.`);
    }
    const log = show("CHANGELOG.md");
    const at = log.search(/^## /m);
    const entry = `## ${next}, ${date}\n\n- Rolled back to the state in ${commit}.\n\n`;
    fs.writeFileSync(`${dir}/CHANGELOG.md`, at < 0 ? `${log.trimEnd()}\n\n${entry}` : log.slice(0, at) + entry + log.slice(at));
  ' "$base" "$dir" "$(date +%Y-%m-%d)" "$short"
  node -e '
    const fs = require("fs");
    const [plugin, date, commit] = process.argv.slice(1);
    const text = fs.readFileSync("CHANGELOG.md", "utf8");
    const entry = `## ${plugin}, ${date}\n\n- Rolled back to the state in ${commit}.\n\n`;
    const at = text.search(/^## /m);
    fs.writeFileSync("CHANGELOG.md", at < 0 ? `${text.trimEnd()}\n\n${entry}` : text.slice(0, at) + entry + text.slice(at));
  ' "$plugin" "$(date +%Y-%m-%d)" "$short"

  ./scripts/check.sh
  git add -- "$dir" CHANGELOG.md
  git commit -q -m "revert($plugin): roll back to $short"
  trap - EXIT

  echo
  git --no-pager show --stat --format='%h %s' HEAD
  echo
  echo "Nothing has been pushed. Review the commit, then run:"
  echo "  git push -u origin $branch"
  echo "and merge the PR into main. Users receive the rollback on their next plugin update."
}

# Bash must read the whole file first: the checkout may replace this script.
main "$@"; exit
