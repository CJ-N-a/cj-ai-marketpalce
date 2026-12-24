---
description: The planner checks the requirements and asks for the execution mode before it writes a plan
plugins: ["../../../plugins/sdd-engineering", "../../../plugins/research-tools", "../../../plugins/architecture-review", "../../../plugins/engineering-paved-path"]
runs: 1
model: sonnet
max_turns: 20
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Agent]
---

Start the agent `sdd-engineering:implementation-planner` with the approved spec specs/2026-12-24-order-totals.md. Then show me its answer. Do not answer its questions yourself.
