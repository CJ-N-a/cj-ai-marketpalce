# cj-ai-marketplace

Claude Code plugin marketplace for the CJ team.

Browse and search the plugins: <https://cj-n-a.github.io/cj-ai-marketpalce/>

## Installation

```bash
claude plugin marketplace add CJ-N-a/cj-ai-marketpalce
claude plugin install example-plugin@cj-ai-marketplace
```

If the repository is private, first set up an SSH key or run `gh auth login` and `gh auth setup-git`.

## Updates

Auto-update is off by default. Turn it on in `/plugin` → **Marketplaces**, or update manually:

```bash
claude plugin marketplace update cj-ai-marketplace
claude plugin update example-plugin@cj-ai-marketplace
```

## Releases and rollback

There is no separate release step: once a PR is merged into `main`, users receive it on their next update.

To roll back one plugin without touching the others:

```bash
./scripts/rollback.sh <plugin>           # state before the last change
./scripts/rollback.sh <plugin> <commit>  # state in a specific commit or tag
```

The script creates a branch with a new commit and runs the checks, but does not push. Push the branch and merge the PR to release the rollback. To go further back, pass a specific commit: after a rollback is merged, running the script without one undoes that rollback.

## Plugins

| Plugin | Purpose |
| --- | --- |
| [example-plugin](plugins/example-plugin) | Template for checking installation |

## Catalog site

The site lives in [`site/`](site) and is published to GitHub Pages after each merge into `main`. It picks up new plugins by itself.

## Adding a plugin

1. Create `plugins/<name>/`, using `example-plugin` as a model.
2. Add an entry to `.claude-plugin/marketplace.json` and a row to the table above.
3. Run `./scripts/check.sh` (requires Claude Code and Node.js).
4. Add an entry to `CHANGELOG.md` and open a PR.
