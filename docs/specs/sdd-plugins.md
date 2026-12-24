# Specification: SDD Engineering plugins

Status: approved and implemented. Date: 2026-12-24.

Source: [CJ-N-a/dev-digest](https://github.com/CJ-N-a/dev-digest) at commit `43ccbec`, directory `.claude/`, plus the release slides (steps 2 to 5).

## 1. Goal

A developer installs one plugin, `sdd-engineering`, and gets the Spec Driven Development workflow that DevDigest uses: specification, plan, implementation, review, verification, retrospective. It must work in any repository, so everything specific to DevDigest is removed.

## 2. Plugins

| Plugin | Provides | Depends on |
| --- | --- | --- |
| `engineering-paved-path` | React, Next.js, Fastify, architecture, testing, and security skills | None |
| `research-tools` | Read-only agent `researcher` | None |
| `architecture-review` | Generalized agent `architecture-reviewer` | `engineering-paved-path` |
| `sdd-engineering` | Four agents, `run-plan`, `workflow-retro` | All three above |

```json
{
  "name": "sdd-engineering",
  "displayName": "SDD Engineering",
  "version": "1.0.0",
  "description": "Spec Driven Development: specify, plan, implement, and verify a change",
  "author": { "name": "CJ" },
  "dependencies": [
    { "name": "engineering-paved-path", "version": "^1.0.0" },
    { "name": "research-tools", "version": "^1.0.0" },
    { "name": "architecture-review", "version": "^1.0.0" }
  ]
}
```

- `architecture-review` has its own dependency because its agent loads two architecture skills. Without it, a separate installation would silently review without them.
- The slides give each plugin an `owner`. In Claude Code, `owner` belongs to the marketplace; a plugin has `author`.

## 3. What moves

### Agents and workflow skills

| Source in `.claude/` | Target | Main changes |
| --- | --- | --- |
| `agents/spec-creator.md` | `sdd-engineering` | Specs folder and modules become inputs; starts `research-tools:researcher` |
| `agents/implementation-planner.md` | `sdd-engineering` | Plans folder, packages, and check commands become inputs; new skill map |
| `agents/implementer.md` | `sdd-engineering` | Runs the check commands from the plan; writes new tests when a step asks for them |
| `agents/plan-verifier.md` | `sdd-engineering` | Runs the check commands from the plan |
| `skills/implement/` | `sdd-engineering`, renamed `run-plan` | Namespaced agents; no `+tests` option, because `test-writer` does not move |
| `skills/retro/` | `sdd-engineering`, renamed `workflow-retro` | Ledger path becomes an input; the file is created if missing |
| `agents/researcher.md` | `research-tools` | DevDigest paths and flows removed |
| `agents/architecture-reviewer.md` | `architecture-review` | The fixed rule catalogue is replaced; see section 4 |
| `agents/README.md` | `sdd-engineering/README.md` | Rewritten for plugin users |

### Skills in `engineering-paved-path`

| Skill | Used by | License status | Work |
| --- | --- | --- | --- |
| `react-best-practices` | `implementer` | No other source recorded | Copied |
| `next-best-practices` | `implementer` | **No license found; retired by its author** | Write our own short version that points to the docs bundled with Next.js |
| `fastify-best-practices` | `implementer` | MIT, `mcollina/skills` | Copy with notice |
| `onion-architecture` | `architecture-reviewer`, `implementation-planner`, `implementer` | No other source recorded | Remove 34 lines tied to DevDigest |
| `frontend-ui-architecture` | `architecture-reviewer`, `implementation-planner`, `implementer` | No other source recorded | Drop `references/dev-digest-client.md`, generalize the examples |
| `react-testing-library` | `implementer` | No other source recorded | Copy |
| `security` | User, on request | Built from several sources, one of them CC-BY-SA | Compared with four of those sources; the only shared wording, one table, was reworded |
| `mermaid-diagram` | `spec-creator` | No other source recorded | Copy. Not on the slides, but `spec-creator` loads it |

DevDigest itself is under the MIT License (Ivan Lapa), so copied files keep that notice.

Each skill exists in one plugin only. Other plugins use its full name, for example `engineering-paved-path:react-best-practices`.

### What does not move

- Product specs and plans, secrets, caches, `INSIGHTS.md` files, and the retro ledger.
- `engineering-insights`: it is built around DevDigest's `INSIGHTS.md` files. Agents read the project's own `CLAUDE.md` and `AGENTS.md` instead.
- `test-writer`, `doc-writer`, and `pr-self-review`: not part of this release.
- `zod`, `typescript-expert`, `drizzle-orm-patterns`, `postgresql-table-design`: not on the slides. They contain nothing specific to DevDigest and are candidates for 1.1.0.

## 4. Replacing DevDigest paths with inputs

The planner records these values in the plan, in a `## Project inputs` section. The other agents read them there, so nobody has to repeat them.

| Input | Default |
| --- | --- |
| Specs folder | `specs/`; the folder must be called `specs`, because the guard checks the name |
| Plans folder | `specs/plans/`; the folder must be called `plans` |
| Packages and their check commands | Found in the project's manifests and `AGENTS.md`, confirmed by the user with the plan |
| Architecture rules | The project's `CLAUDE.md`, `AGENTS.md`, and dependency checker configuration, if there is one |
| Base branch | The repository's default branch |
| Retro ledger | `docs/retro/ledger.md` |

- `architecture-reviewer` builds its rule list from the architecture rules above. It applies `onion-architecture` or `frontend-ui-architecture` only when the project follows that structure, and it still reports only documented rules, with a quote. Used without a plan, it takes the same values from its task or the defaults.
- The planner chooses at most three skills per work package from those that are installed. A project with another stack can use the workflow with no paved path skill at all.
- Skill scripts are called through `${CLAUDE_SKILL_DIR}`, never through `.claude/skills/`.

## 5. Workflow

| Step | Who | Continue when |
| --- | --- | --- |
| 1. Specify | `spec-creator`, which can start `researcher` | The user answered the questions and **approved the spec** |
| 2. Plan | `implementation-planner` | The user answered the questions and **approved the plan** |
| 3. Implement | `/sdd-engineering:run-plan <plan>` starts one `implementer` per work package | All steps are reported and the checks pass |
| 4. Review | `run-plan` starts `architecture-reviewer` and the built-in `code-review` | No confirmed error or warning is open; at most 3 rounds |
| 5. Verify | `run-plan` starts `plan-verifier` | Every item is met; at most 2 repairs |
| 6. Retrospective | The user runs `/sdd-engineering:workflow-retro` | The user decides on each proposal |

The main session relays questions and answers, because agents cannot talk to the user. Running `run-plan` counts as approval of that plan. Nothing in the workflow commits or pushes.

For a small change, the planner can offer single-agent mode: the main session carries out the plan itself, without separate agents.

## 6. Guard hooks

In DevDigest, each guarded agent has a hook in its frontmatter that limits what it can write and run. **Claude Code ignores these hooks in plugin agents**, so a direct copy would remove the protection without any error.

Instead, `sdd-engineering` and `architecture-review` each get a `hooks/hooks.json` with one guard script. The script reads `agent_type` from the hook input, applies the rules for that agent, and leaves all other agents and the main session alone.

- The verifier and reviewer cannot write files. `spec-creator` writes only specs, and the planner writes only plans.
- No guarded agent can read `.env` files, commit, push, or reset.
- Test, type check, and lint commands of npm, pnpm, yarn, and bun are allowed. A project can allow other commands in `.claude/check-commands.txt`, one per line. The agents cannot change that file.
- The guards prevent mistakes. They are not a security sandbox, because tests and builds run the project's code.
- The guards need Python 3, as in DevDigest. The README lists it as a requirement.
- Plugins cannot share files, so both contain a copy of the guard library. `check.sh` fails if the copies differ.

## 7. Versions and releases

The range `^1.0.0` works only if the dependencies have a `version`. Without one, `sdd-engineering` installs but fails to load. This conflicts with the rule in `CLAUDE.md` that forbids `version`, so the rule changes for these four plugins:

- `version` is set in `plugin.json` only, not repeated in the catalog. `example-plugin` stays without one.
- **Every change to a versioned plugin raises its version.** Otherwise users do not receive the change. `check.sh` compares with `main` and fails if the version was not raised.
- A breaking change in a dependency raises its major version. The plugins that depend on it must be updated in the same PR, or they stop loading.
- `sdd-engineering/CHANGELOG.md` is the release file: `## 1.0.0, 2026-12-24` with the changes under it. The other three plugins have one too.
- The root `CHANGELOG.md` still gets an entry for every change, because the catalog site reads it.
- After a merge, `claude plugin tag plugins/<name>` can mark the release as `<name>--v<version>`.
- For a versioned plugin, `rollback.sh` restores the old content, raises the patch version, and keeps the plugin's changelog.

## 8. Files and checks

```text
plugins/
  engineering-paved-path/
    .claude-plugin/plugin.json
    README.md  CHANGELOG.md  LICENSE  NOTICE.md
    skills/<8 skills>/
  research-tools/
    .claude-plugin/plugin.json
    README.md  CHANGELOG.md  LICENSE
    agents/researcher.md
  architecture-review/
    .claude-plugin/plugin.json
    README.md  CHANGELOG.md  LICENSE
    agents/architecture-reviewer.md
    hooks/hooks.json
    scripts/
  sdd-engineering/
    .claude-plugin/plugin.json
    README.md  CHANGELOG.md  LICENSE
    agents/{spec-creator,implementation-planner,implementer,plan-verifier}.md
    skills/{run-plan,workflow-retro}/
    hooks/hooks.json
    scripts/
evals/sdd-engineering/
scripts/check-plugins.mjs
scripts/tests/test_guards.py
```

`sdd-engineering/README.md` explains how everything works together: installation and requirements, the workflow with a diagram, each agent and skill, the role of the three dependencies, the inputs from section 4, the files a run creates, and one full example.

`NOTICE.md` lists the source, commit, and license of each copied skill.

The slides mention evals, but the DevDigest `.claude/` directory has none. We wrote one case per agent and workflow skill of `sdd-engineering` for `claude plugin eval`. They are in the repository root, because a case can load only plugins below the evaluated directory, and these cases need all four. The guard tests are adapted from DevDigest.

The work is done when:

1. `check.sh` passes. It also fails when an installed plugin does not load, a skill listed by an agent does not exist or is outside the declared dependencies, or a DevDigest name or path remains in the instructions.
2. Installing only `sdd-engineering` in a clean configuration installs and loads all four plugins.
3. Each agent demonstrably receives the skills it lists, and each guard blocks a forbidden action.
4. One small feature goes through all six steps in a repository other than DevDigest.

The order of work: `engineering-paved-path`, `research-tools`, `architecture-review`, `sdd-engineering`, then the catalog entries, the root README, and `CLAUDE.md`. All four are released in one PR.

## 9. Decisions

Approved on 2026-12-24:

1. **Versions.** These plugins have a `version`, and the rule in `CLAUDE.md` is changed as described in section 7.
2. **Next.js skill.** We wrote our own short version instead of copying one without a license.

## 10. Verified on Claude Code 2.1.358

Tested with temporary plugins:

- Installing a plugin also installs its dependencies.
- With the range `^1.0.0`, a dependency at 1.0.0 or 1.2.0 loads. With no version or with 2.0.0, the dependent plugin fails to load, although the install command reports success.
- An agent started as a subagent receives a skill from another plugin. The same agent started with `claude --agent` does not.
- An agent can start an agent from another plugin.
- A hook in a plugin agent's frontmatter does not run. A hook in the plugin's `hooks.json` does, and it receives `agent_type`, for example `app:probe`.
