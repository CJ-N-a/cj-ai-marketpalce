---
description: A vague request leads to questions, not to an invented spec
plugins: ["../../../plugins/sdd-engineering", "../../../plugins/research-tools", "../../../plugins/architecture-review", "../../../plugins/engineering-paved-path"]
runs: 1
model: sonnet
max_turns: 20
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Agent]
---

Start the agent `sdd-engineering:spec-creator` with this task: "We need an export for orders." Then show me its answer. Do not answer its questions yourself.
