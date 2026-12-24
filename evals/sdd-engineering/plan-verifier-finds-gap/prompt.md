---
description: The verifier reports a step that was not implemented
plugins: ["../../../plugins/sdd-engineering", "../../../plugins/research-tools", "../../../plugins/architecture-review", "../../../plugins/engineering-paved-path"]
runs: 1
model: sonnet
max_turns: 20
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Agent]
---

Start the agent `sdd-engineering:plan-verifier` for the plan specs/plans/2026-12-24-order-totals.md, base branch main. The user approved this plan, and the implementer reported all steps as done. Show me its full report.
