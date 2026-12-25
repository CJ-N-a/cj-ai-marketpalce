# Cost baseline: sdd-engineering

Measured on 2026-12-24 with Claude Code 2.1.358.

**Result:** a successful workflow cost $1.69 on 1.0.0 and $1.45 on 1.1.0, which is 14% less. This is one run of each version, so it shows a direction and does not prove an exact saving.

## Task

The same feature in the same project: add `npm start -- --summary` to [sdd-demo](https://github.com/CJ-N-a/sdd-demo), starting from commit `4639e3d`. Both runs used multi-agent mode, Sonnet in the main session, and the same decisions by the user.

A workflow is **successful** when the plan is carried out, the project's tests pass, no confirmed review finding is open, and `plan-verifier` gives the verdict `complete`.

## One optimization

In 1.1.0, `spec-creator` and `implementation-planner` run on Sonnet instead of Opus. In the baseline, Opus was used only by these two agents and cost $0.80 of $1.69.

## Cost per successful workflow

| Stage | 1.0.0 | 1.1.0 | Change |
| --- | --- | --- | --- |
| Write the spec | $0.41 | $0.27 | -34% |
| Finalize the spec, check requirements | $0.44 | $0.28 | -37% |
| Write the plan | $0.17 | $0.16 | -2% |
| Implement, review, verify | $0.67 | $0.74 | +10% |
| **Total** | **$1.69** | **$1.45** | **-14%** |
| Successful runs | 1 of 1 | 1 of 1 | |

- The optimization affects the first three stages. Together they went from $1.01 to $0.71, 30% less.
- The last stage uses the same models in both versions. Its increase shows how much single runs vary.

## Quality gate

The optimization is released only if every line holds:

| Check | 1.0.0 | 1.1.0 |
| --- | --- | --- |
| Tests of the finished feature | 12 of 12 | 11 of 11 |
| `plan-verifier` | complete, 30 of 30 items | complete, 26 of 26 items |
| Open review findings | 0 | 0 |
| Output for six argument combinations | reference | identical |
| Evals in `evals/sdd-engineering` | 6 of 6 | 7 of 7, one of them new |

The numbers of tests and items differ because each run writes its own spec, plan, and tests.

Two evals were corrected along the way, because the judge model rejected correct answers: `retro-writes-ledger` and `plan-verifier-finds-gap`. The 1.0.0 column counts `retro-writes-ledger` after its correction.

## How it was measured

- The cost is `total_cost_usd` from the `result` event of `claude -p --output-format stream-json`. Claude Code calculates it from tokens and list prices. It is an estimate and was not compared with a bill.
- For a resumed session this value includes the earlier turns, so the cost of a stage is the difference between two values.
- The `init` event of each run confirms the active version: 1.0.0 from the marketplace, and 1.1.0 from the working tree through `--plugin-dir`. The dependencies were at 1.0.0 in both runs.
- The run log written by 1.1.0 also contains `Plugin: sdd-engineering 1.1.0`.
