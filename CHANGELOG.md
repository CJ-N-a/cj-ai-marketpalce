# Changelog

Add new entries at the top, with the plugin name and date.

## Marketplace, 2026-12-25

- The catalog site shows the version of each plugin on its cards and its page.

## sdd-engineering, 2026-12-24

- Version 1.1.0: `run-plan` records the plugin version in the run log, and `spec-creator` and `implementation-planner` run on Sonnet.

## Marketplace, 2026-12-24

- Installation instructions and the catalog site use the HTTPS address of the marketplace. With the short form, Claude Code looks up dependency versions over SSH.
- Added the eval `run-plan-records-version`.
- Added the `stable` branch, a channel with the last tested release. The README explains how to switch.
- Added `docs/COST-BASELINE.md`: the cost of a workflow on 1.0.0 and 1.1.0, with the quality gate.
- The `plan-verifier-finds-gap` eval checks the rows of the report exactly instead of asking a judge model, which sometimes rejected a correct report.

## Marketplace, 2026-12-24

- The `retro-writes-ledger` eval no longer fails when the retrospective reports a real `git` error from the eval sandbox.

## sdd-engineering, 2026-12-24

- Version 1.0.0: agents `spec-creator`, `implementation-planner`, `implementer`, and `plan-verifier`, and skills `run-plan` and `workflow-retro`.

## engineering-paved-path, 2026-12-24

- Version 1.0.0: skills for React, Next.js, Fastify, architecture, testing, security, and diagrams.

## research-tools, 2026-12-24

- Version 1.0.0: read-only agent `researcher`.

## architecture-review, 2026-12-24

- Version 1.0.0: read-only agent `architecture-reviewer`.

## Marketplace, 2026-12-24

- Plugins that depend on each other now have a `version`. `check.sh` checks versions, references between plugins, undeclared dependencies, and leftover project paths, and `rollback.sh` raises the version.
- The site build is now a separate check in GitHub Actions, and all interface texts of the site are in one file.

## Marketplace, 2026-12-23

- Added a catalog site with search, published to GitHub Pages: `site/`.

## example-plugin, 2026-12-23

- Initial marketplace scaffold and example plugin.
