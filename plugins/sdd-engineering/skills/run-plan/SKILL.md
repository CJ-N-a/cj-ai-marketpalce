---
name: run-plan
description: Implements an approved plan with the SDD Engineering agents - one implementer per work package, architecture and bug review with a bounded fix loop, then plan-verifier. Run only when the user types /sdd-engineering:run-plan.
disable-model-invocation: true
argument-hint: "<plan path> [extra requirements, design file paths]"
---

# Run a plan

Task: $ARGUMENTS

You orchestrate; the agents work. Keep your own context small: pass paths, not file contents, and do not re-read what a report already says. Before each stage, tell the user in one line what starts now.

| Role | Agent type |
|---|---|
| Implementation and fixes | `sdd-engineering:implementer` |
| Architecture review | `architecture-review:architecture-reviewer` |
| Final verification | `sdd-engineering:plan-verifier` |

## 0. Start
1. Find the plan. A spec path → the plan whose `**Spec:**` line names it. No plan → stop and tell the user to run `sdd-engineering:implementation-planner` first. Never write a spec or a plan here.
2. Ask the user, one question at a time, only if: the spec is still `draft`, the plan has an open question without a default, `## Project inputs` is missing or incomplete, or the extra requirements change what the plan or spec says. A bigger change goes back to `implementation-planner`.
3. The user typing this command with this plan is their approval of it. Set the plan's `**Status:**` to `approved <date>`.
4. Append `## Run log` to the plan: the line `- Plugin: sdd-engineering <version>`, base commit (`git rev-parse HEAD`), files that were already dirty, and one line per finished stage, updated as you go. If the section exists, continue from its last line and keep its base commit; add a new `Plugin` line only if the version differs from the last one.

   Read the version from `version` in `${CLAUDE_SKILL_DIR}/../../.claude-plugin/plugin.json`. If you cannot read it, write `unknown`. Never guess it.

**Changed files** below means: `git diff --name-only <base commit>` plus untracked files from `git status --porcelain -uall`, minus the files that were dirty at the start and that no work package owns.
**Checks** means the commands under `## Project inputs` in the plan.

## 1. Implement
- Plan says `single-agent` → do the steps yourself, then run the checks once.
- Otherwise do the steps marked `[main session]` yourself when their turn comes, and start one `implementer` per work package, in the plan's order, in parallel only where the plan allows it. Tell each one: plan path, `WP-<n>`, "the user approved this plan", and the extra requirements and design paths that concern it.
- `blocked` or `partial` → resolve it or ask the user before starting packages that depend on it.
- A check blocked by the guard hook → ask the user to add the command to `.claude/check-commands.txt`. Do not add it yourself without their consent.

**Gate:** every step is in a report, and all checks are green. Rerun checks only for a package that changed after its last green run. A failure that existed at the base commit does not block; note it in the run log.

## 2. Review and fix, at most 3 rounds
Skip the agents in this section and in section 3 for a `single-agent` plan: review your own diff, compare it with Requirements coverage, and go to section 4.

1. In round 1 run `architecture-reviewer` (changed files, plan path) and the built-in `code-review` skill at `medium` on the same files.
2. Open the cited code for every error and warning, then decide:
   - **fix** - confirmed;
   - **reject** - wrong, with the reason in the run log;
   - **ask the user** - the fix would change the spec or the plan.

   Info-level items go to the final summary and never keep the loop running.
3. Fix: up to about 3 small local edits yourself; more → one `implementer` fix run per affected package with only its findings. Then the gate.
4. Next round: send the open findings and the files changed by the fixes to the **same** `architecture-reviewer` (SendMessage; a new run if it is gone). Check the bug fixes yourself in the diff. Do not repeat `code-review` unless the fixes rewrote logic; then run it at `low` on those files.

Done when no confirmed error or warning is open. If a finding survives 2 fixes, or 3 rounds are used, stop and give the user the options.

## 3. Verify
Run `plan-verifier` with the plan, spec, base commit, "the user approved this plan", and "new tests were skipped by the user" if the plan says so. Open the evidence for the 3 rows it suggests for a spot-check. Fix real gaps as in section 2 and re-verify only those IDs, at most 2 times.

## 4. Finish
Report briefly: verdict, plugin version, what was built, fixed and rejected findings, deviations, acceptance criteria without an automated test, what to check by hand, and findings worth adding to the project's documentation. Never commit or push; that is the user's decision.
