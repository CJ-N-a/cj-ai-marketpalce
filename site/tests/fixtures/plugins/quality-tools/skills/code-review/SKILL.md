---
name: code-review
description: Reviews code changes for bugs, missing tests, and unclear naming.
allowed-tools: Read, Grep, Bash(git diff:*)
---

# Code review

Read the diff first, then the files around it.

1. Look for logic errors and unhandled failures.
2. Check that new behavior is covered by tests.
3. Report findings by severity, with a file and line for each.

## Example

`/quality-tools:code-review` reviews the changes on the current branch.
