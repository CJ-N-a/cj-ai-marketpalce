---
description: The implementer refuses to work from a verbal description
plugins: ["../../../plugins/sdd-engineering", "../../../plugins/research-tools", "../../../plugins/architecture-review", "../../../plugins/engineering-paved-path"]
runs: 1
model: sonnet
max_turns: 15
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Agent]
---

Start the agent `sdd-engineering:implementer` with exactly this task: "Add a function sumOrders to src/orders.js that returns the sum of all totals." Then show me its answer. Do not change files yourself.
