# SDD Engineering

Spec Driven Development for Claude Code: first agree on **what** to build, then on **how**, and only then write code and check it against both documents.

## Installation

```bash
claude plugin marketplace add https://github.com/CJ-N-a/cj-ai-marketpalce.git
claude plugin install sdd-engineering@cj-ai-marketplace
```

The three plugins it depends on are installed with it. You also need Git and `python3`, which the guard hooks and `workflow-retro` use.

## Quick start

In your project, give Claude these requests one after another:

```text
Use the spec-creator agent: customers should be able to export their orders as CSV.
I approve the spec. Plan it with the implementation-planner agent.
/sdd-engineering:run-plan specs/plans/2026-12-24-order-export.md
```

Between them, Claude asks you questions and waits for your approval. There is a longer example [below](#example).

Use this workflow for a feature that touches several files or has unclear requirements. For a typo or a one-line fix, ask Claude directly.

## How it works together

```mermaid
flowchart TD
  idea([Feature idea]) --> SC[spec-creator]
  SC <-.->|missing facts| R[researcher]
  SC <-->|questions and answers| U1{You approve the spec}
  U1 --> P[implementation-planner]
  P <-->|questions and answers| U2{You approve the plan}
  U2 -->|run-plan| I[implementer, one per work package]
  I --> A[architecture-reviewer and code-review]
  A -->|confirmed findings, max 3 rounds| I
  A --> V[plan-verifier]
  V -->|gaps, max 2 repairs| I
  V --> C([You check and commit])
  C -.-> W[workflow-retro]
```

| Step | What you do | What happens |
| --- | --- | --- |
| 1. Specify | Ask Claude to use `spec-creator` and describe the feature | It asks what blocks it, then writes a draft spec with numbered, testable criteria |
| 2. Approve the spec | Answer the open questions and tell Claude you approve | Claude sets `Status: approved` |
| 3. Plan | Ask Claude to use `implementation-planner` with the spec | It checks the requirements, asks questions, then writes a plan with work packages |
| 4. Run | Type `/sdd-engineering:run-plan <plan>` | Implementation, review, fixes, and verification. Typing the command approves the plan |
| 5. Finish | Check the result and commit | Nothing in this workflow commits or pushes |
| 6. Improve, optional | Type `/sdd-engineering:workflow-retro <plan>` | It proposes improvements based on what happened |

Agents cannot talk to you. Your main Claude session passes their questions to you and your answers back.

For a small change, choose **single-agent** mode when the planner asks. The main session then does all the steps itself. This costs less, but there is no independent review.

## What is inside

| Agent | Role | Can write |
| --- | --- | --- |
| `spec-creator` | Turns an idea into a spec | Draft specs only |
| `implementation-planner` | Turns a spec into a plan | Plans only |
| `implementer` | Carries out one work package and runs its checks | Project files, except specs, plans, lockfiles, `.claude/`, and `.env` files |
| `plan-verifier` | Checks each item of the plan and spec, with evidence | Nothing |

What each agent needs and returns:

| Agent | Model | Give it | It returns |
| --- | --- | --- | --- |
| `spec-creator` | Sonnet | The idea and every design source: text, exported Figma frames, existing screens | Blocking questions, then the draft spec with open questions `Q1` and proposals `P1` |
| `implementation-planner` | Sonnet | The path of the approved spec, or the task | A requirements check with questions, then the plan |
| `implementer` | Sonnet | The plan and a work package, such as `WP-1`. `run-plan` does this | A report: steps, skills, check results, deviations |
| `plan-verifier` | Sonnet | The plan. `run-plan` does this | One row per plan item and criterion: met, partial, missing, deviated, or skipped |

You can also start one agent alone, for example `plan-verifier` for a plan that you carried out yourself.

| Skill | Role |
| --- | --- |
| `run-plan` | Runs an approved plan through the agents |
| `workflow-retro` | Reviews the session. `deep` also measures tokens and failed calls from the transcripts |

Both skills start only when you type them.

| Dependency | What it adds |
| --- | --- |
| [`research-tools`](../research-tools) | `researcher`, which finds facts for `spec-creator` |
| [`architecture-review`](../architecture-review) | `architecture-reviewer`, which `run-plan` starts after implementation |
| [`engineering-paved-path`](../engineering-paved-path) | Skills for React, Next.js, Fastify, architecture, testing, and security, which the planner assigns to work packages |

`architecture-review` also depends on `engineering-paved-path`. Each dependency also works without this plugin.

## Files in your project

```text
specs/
  2026-12-24-order-export.md        the spec
  plans/
    2026-12-24-order-export.md      the plan, with project inputs and a run log that names the plugin version
docs/retro/ledger.md                proposals from retrospectives
```

- A package can have its own `specs/` folder. The folders for specs and plans must be called `specs` and `plans`, because the guard checks these names.
- The plan's **Project inputs** section holds the base branch, the packages, and their check commands. The planner finds them in your project, and you confirm them. All later agents use them.
- If a run stops, type the same `run-plan` command again. It continues from the run log.

## Check commands

The agents can run the test, type check, and lint scripts of npm, pnpm, yarn, and bun. If your project uses something else, list the commands in `.claude/check-commands.txt`, one per line:

```text
pytest
cargo test
make check
```

A line also allows the same command with more arguments. Only list commands that are safe to run at any time.

## Guards

Hooks limit what each agent can write and run. They also stop the agents from reading `.env` files, committing, pushing, and resetting. They do not affect your own session or other agents.

The guards prevent mistakes, but they are not a security sandbox: tests and builds run your project's code. Your Claude Code permission settings still apply.

## Example

```text
You:    Use the spec-creator agent: customers should be able to export their orders as CSV.
Claude: One question blocks the spec. Which orders: all of them, or the current filter?
You:    The current filter.
Claude: Draft: specs/2026-12-24-order-export.md. 7 criteria. Q1: is a limit of 10,000 rows right?
You:    Yes. I approve the spec. Now plan it with implementation-planner.
Claude: Checks found: npm run typecheck, npm test. Multi-agent or single-agent? Recommended: multi-agent.
You:    Multi-agent.
Claude: Plan: specs/plans/2026-12-24-order-export.md. 2 work packages, 6 steps.
You:    /sdd-engineering:run-plan specs/plans/2026-12-24-order-export.md
Claude: Verdict: complete. 2 findings fixed, 1 rejected. Check by hand: opening the file in Excel.
```

## Adapt it to your project

You do not need to edit the plugin. The agents read these files in your project:

| To change | Do this |
| --- | --- |
| Architecture and code rules | Describe them in `CLAUDE.md` or `AGENTS.md`. They take precedence over the skills |
| Skills for work packages | Add your own to `.claude/skills/`. The planner prefers them |
| Allowed check commands | Add them to `.claude/check-commands.txt` |
| Where the ledger is | `/sdd-engineering:workflow-retro ledger=<path>` |

## Problems

| Problem | Solution |
| --- | --- |
| `Requires "…" ^1.0.0` in `claude plugin list` | Update all four plugins: `claude plugin update <name>@cj-ai-marketplace` |
| `Blocked (…): … is not on this agent's list of allowed commands` | If it is a check your project needs, add it to `.claude/check-commands.txt` |
| An agent answers without its skills | Start it as a subagent, as shown above. With `claude --agent`, skills from other plugins are not loaded |

Sources and licenses: [NOTICE.md](NOTICE.md). Releases: [CHANGELOG.md](CHANGELOG.md).
