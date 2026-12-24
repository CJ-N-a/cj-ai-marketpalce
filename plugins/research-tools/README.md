# Research Tools

A read-only agent, `researcher`, that answers a concrete question about your code or about external documentation, and shows evidence for every claim.

Use it when you need a verified answer and do not want the search itself to fill your main conversation.

## Installation

```bash
claude plugin marketplace add CJ-N-a/cj-ai-marketpalce
claude plugin install research-tools@cj-ai-marketplace
```

This plugin depends on nothing. `sdd-engineering` installs it automatically.

## How to use it

Ask Claude to use the agent, and give it three things: a **question**, a **scope**, and the **result** you expect.

```text
Use the researcher agent: where is the rate limit for the login endpoint set,
and can it be changed per environment? Look only in this repository.
```

| Type | Example question | Evidence |
| --- | --- | --- |
| Repository | Which code paths can change an order's status? | File and line, commit, command output |
| Repository history | When and why did we stop caching prices? | Commits, `git blame` |
| External | Does our version of Fastify support async hooks in plugins? | Links to official documentation and release notes |
| Mixed | Which breaking changes of the next major version affect our code? | Both |

For external questions, it first reads your manifest and lockfile, so that it researches the version you use.

For several independent questions, ask Claude to start several researchers in parallel, one question each.

## What you get

```text
# Research: Where is the login rate limit set?
Type: repository · Scope: src/ · Confidence: high

## Answer (TL;DR)
## Findings                   each with a file and line, a command result, or a URL
## Inconsistencies & risks
## Not found / unverified     what it looked for, and where
## Suggested next steps
```

If the question is unclear, for example "look into auth", the agent does no research. It returns up to five clarifying questions instead.

Always read **Not found / unverified**: it tells you what the answer does not cover.

## Limits

- It has no tools for editing files. It does have Bash, and its instructions, not a hook, limit Bash to reading. Your permission settings still apply.
- It is told not to read `.env` files and not to put your code or private data into search queries.
- External research needs permission for `WebSearch` and `WebFetch`. Without it, the agent can only report what it could not check.
- It does not write code, plans, or specifications.

## Use it from your own plugin

Declare `research-tools` in `dependencies` with the version `^1.0.0`, and start the agent by its full name, `research-tools:researcher`. It does not see your conversation, so include all the context it needs.

[`sdd-engineering`](../sdd-engineering) does this: `spec-creator` starts the agent when it lacks a fact.

Sources and licenses: [NOTICE.md](NOTICE.md). Releases: [CHANGELOG.md](CHANGELOG.md).
