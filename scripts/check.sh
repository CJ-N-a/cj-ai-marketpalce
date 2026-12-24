#!/usr/bin/env bash
# Validates the marketplace and installs every plugin in an isolated config.
# The install step is needed because validate misses a source that points to a missing directory.
set -euo pipefail
cd "$(dirname "$0")/.."

claude plugin validate .

CLAUDE_CONFIG_DIR="$(mktemp -d)"
export CLAUDE_CONFIG_DIR
trap 'rm -rf "$CLAUDE_CONFIG_DIR"' EXIT

market=$(node -p 'require("./.claude-plugin/marketplace.json").name')
plugins=$(node -p 'require("./.claude-plugin/marketplace.json").plugins.map(p => p.name).join("\n")')

claude plugin marketplace add "$PWD"
for plugin in $plugins; do
  claude plugin install "$plugin@$market" </dev/null
done
claude plugin list
