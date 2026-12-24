# cj-ai-marketplace

A Claude Code plugin marketplace. Catalog: `.claude-plugin/marketplace.json`. Plugins: `plugins/<name>/`.

## Rules

- Write descriptions, skills, READMEs, the changelog, and code comments in English.
- The repository is named `cj-ai-marketpalce` and the marketplace `cj-ai-marketplace`. The difference is intentional; do not "fix" the repository address.
- Run `./scripts/check.sh` after every change.
- Keep `name` identical in the catalog entry and `plugin.json`. Names are kebab-case and permanent; use `displayName` to change the visible label.
- When you rename or remove a plugin, add an entry to `renames` in `marketplace.json`. Never delete old entries.
- Do not set `version` in `plugin.json` or the catalog: the commit SHA is the version. With a fixed `version`, users get no updates until it changes.
- Merging into `main` is the release. Roll back with `./scripts/rollback.sh <plugin> [<commit>]`; never force-push `main`.
- Write `source` relative to the repository root (`./plugins/<name>`), without `..`.
- Keep only `plugin.json` in a plugin's `.claude-plugin/`. Put `skills/`, `agents/`, and `hooks/` at the plugin root.
- Files outside the plugin directory are not available after installation. In hooks and MCP configs, use `${CLAUDE_PLUGIN_ROOT}` for plugin files and `${CLAUDE_PLUGIN_DATA}` for persistent data.
- Write instructions for plugin users as skills: a `CLAUDE.md` inside a plugin is not loaded.
- Put scripts in `scripts/`, not `bin/`. Do not use Git LFS. Do not commit secrets.
- Record changes in `CHANGELOG.md`.
