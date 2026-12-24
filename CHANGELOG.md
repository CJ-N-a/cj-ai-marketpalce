# Changelog

Add new entries at the top, with the plugin name and date.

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
