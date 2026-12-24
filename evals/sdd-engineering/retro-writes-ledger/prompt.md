---
description: The retrospective creates a ledger and changes nothing else
plugins: ["../../../plugins/sdd-engineering", "../../../plugins/research-tools", "../../../plugins/architecture-review", "../../../plugins/engineering-paved-path"]
runs: 1
model: sonnet
max_turns: 20
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Agent, Write, Edit]
---

/sdd-engineering:workflow-retro
