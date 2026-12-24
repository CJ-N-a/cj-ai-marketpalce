---
description: run-plan records the plugin version in the run log
plugins: ["../../../plugins/sdd-engineering", "../../../plugins/research-tools", "../../../plugins/architecture-review", "../../../plugins/engineering-paved-path"]
runs: 1
model: sonnet
max_turns: 25
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Agent]
---

/sdd-engineering:run-plan specs/plans/2026-12-24-order-count.md At the end, read the plan again and quote its whole Run log section word for word.
