# Changelog

Releases of this plugin, newest first. The number matches `version` in `plugin.json`.

## 1.1.0, 2026-12-24

- `run-plan` writes the plugin version to the run log of the plan and to its final report.
- `spec-creator` and `implementation-planner` run on Sonnet instead of Opus, to lower the cost of a workflow.
- The installation command uses the HTTPS address, so that dependency versions are found without an SSH key.

## 1.0.0, 2026-12-24

- Initial release: agents `spec-creator`, `implementation-planner`, `implementer`, and `plan-verifier`.
- Skills `run-plan` and `workflow-retro`.
- Guard hooks that limit what the agents can write and run.
