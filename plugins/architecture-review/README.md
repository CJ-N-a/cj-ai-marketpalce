# Architecture Review

A read-only agent, `architecture-reviewer`, that checks a change against the architecture rules **your project** documents. Each finding names the rule and its source and quotes the code.

It does not look for bugs: use `/code-review` for that.

## Installation

```bash
claude plugin marketplace add CJ-N-a/cj-ai-marketpalce
claude plugin install architecture-review@cj-ai-marketplace
```

You also need Git and `python3`, which the guard hook uses.

### Dependency

[`engineering-paved-path`](../engineering-paved-path) `^1.0.0` is installed with this plugin. The agent loads two of its skills at the start:

| Skill | Used for |
| --- | --- |
| `onion-architecture` | Backend code, only if the project follows onion, clean, or hexagonal architecture |
| `frontend-ui-architecture` | React and Next.js code, only if the project documents no other conventions |

## How to use it

Run it after the implementation and before a pull request:

```text
Use the architecture-reviewer agent on my changes against main.
Use the architecture-reviewer agent on src/orders and src/billing.
Use the architecture-reviewer agent to re-check findings 1 and 3 after my fix.
```

Without a scope, it checks everything between the base branch and your working tree, including uncommitted files.

## Where the rules come from

When two sources disagree, the earlier one wins:

| ID | Source | Highest severity |
| --- | --- | --- |
| `DC-…` | Your dependency checker, for example dependency-cruiser or ESLint boundary rules | error |
| `P…` | `CLAUDE.md`, `AGENTS.md`, and the architecture documents they link to | error |
| `O…`, `F…` | The two skills above | warn, because your project did not write these rules down |

If there are no rules, the agent says so instead of inventing them.

**To get better reviews, write your rules down.** A few lines in `CLAUDE.md` are enough:

```markdown
## Architecture
- `packages/web` never imports from `packages/api`; both use `packages/contracts`.
- Only files in `src/db` may import the database client.
```

## What you get

| Section | Content |
| --- | --- |
| Verdict | `clean`, `issues`, or `no documented rules` |
| Findings | Severity, confidence, rule, `file:line`, and the quoted code |
| Checked & clean | Rules that the change respects |
| Pre-existing | Violations that were there before your change |
| Other observations | At most five remarks that break no documented rule |
| Not checked | What was skipped, and why |

The agent never fixes anything. Give the findings you agree with to Claude.

## Guard

A hook stops this agent from writing files, reading `.env` files, and running anything except reading and check commands. It does not affect other agents or your own session. It prevents mistakes, but it is not a security sandbox.

Test, type check, lint, and architecture check scripts of npm, pnpm, yarn, and bun are allowed. To allow others, list them in your project in `.claude/check-commands.txt`, one per line:

```text
make check
./gradlew archTest
```

A line also allows the same command with more arguments. Only list commands that are safe to run at any time.

## Problems

| Problem | Solution |
| --- | --- |
| Verdict `no documented rules` | Describe your rules in `CLAUDE.md`, as shown above |
| `… is not on this agent's list of allowed commands` | Add your check to `.claude/check-commands.txt` |
| `Status: blocked`, no changed files | Name the base branch or the files |
| The plugin does not load because of `engineering-paved-path` | Update both: `claude plugin update <name>@cj-ai-marketplace` |

## Used by

[`sdd-engineering`](../sdd-engineering): `run-plan` starts this agent after implementation.

Sources and licenses: [NOTICE.md](NOTICE.md). Releases: [CHANGELOG.md](CHANGELOG.md).
