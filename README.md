# cj-ai-marketplace

Claude Code plugin marketplace for the CJ team.

Browse and search the plugins: <https://cj-n-a.github.io/cj-ai-marketpalce/>

## Installation

```bash
claude plugin marketplace add https://github.com/CJ-N-a/cj-ai-marketpalce.git
claude plugin install sdd-engineering@cj-ai-marketplace
```

If the repository is private, first set up an SSH key or run `gh auth login` and `gh auth setup-git`.

## Updates

Auto-update is off by default. Turn it on in `/plugin` → **Marketplaces**, or update manually:

```bash
claude plugin marketplace update cj-ai-marketplace
claude plugin update sdd-engineering@cj-ai-marketplace
```

## Channels

| Channel | Branch | Contents |
| --- | --- | --- |
| Latest | `main` | Every release, as soon as it is merged |
| Stable | `stable` | The last release that was tested in a real project, now `sdd-engineering` 1.0.0 |

To move a project to the stable channel, or back to an earlier version, add the marketplace again with the branch name and update:

```bash
claude plugin marketplace add "https://github.com/CJ-N-a/cj-ai-marketpalce.git#stable" --scope project
claude plugin marketplace update cj-ai-marketplace
claude plugin update sdd-engineering@cj-ai-marketplace --scope project
```

For the latest channel, use the same commands without `#stable`. Restart Claude Code afterwards, and check the version with `claude plugin list --json`.

Move `stable` forward only to a tested release, for example `git push origin "sdd-engineering--v1.1.0^{commit}:refs/heads/stable"`.

## Releases and rollback

There is no separate release step: once a PR is merged into `main`, users receive it on their next update. A plugin with a `version` is updated only if the version increased; `check.sh` reminds you.

To roll back one plugin without touching the others:

```bash
./scripts/rollback.sh <plugin>           # state before the last change
./scripts/rollback.sh <plugin> <commit>  # state in a specific commit or tag
```

The script creates a branch with a new commit and runs the checks, but does not push. Push the branch and merge the PR to release the rollback. To go further back, pass a specific commit: after a rollback is merged, running the script without one undoes that rollback.

## Plugins

| Plugin | Purpose |
| --- | --- |
| [sdd-engineering](plugins/sdd-engineering) | Spec Driven Development: specify, plan, implement, and verify a change |
| [engineering-paved-path](plugins/engineering-paved-path) | Skills for React, Next.js, Fastify, architecture, testing, security, and diagrams |
| [research-tools](plugins/research-tools) | Read-only research agent |
| [architecture-review](plugins/architecture-review) | Read-only architecture review agent |
| [example-plugin](plugins/example-plugin) | Template for checking installation |

`sdd-engineering` installs the three plugins below it. They also work on their own.

## Catalog site

The site lives in [`site/`](site) and is published to GitHub Pages after each merge into `main`. It picks up new plugins by itself.

## Adding a plugin

1. Create `plugins/<name>/`, using `example-plugin` as a model.
2. Add an entry to `.claude-plugin/marketplace.json` and a row to the table above.
3. Run `./scripts/check.sh` (requires Claude Code, Node.js, and Python 3).
4. Add an entry to `CHANGELOG.md` and open a PR.
