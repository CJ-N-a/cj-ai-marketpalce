# Engineering Paved Path

Eight engineering skills for a TypeScript stack: React, Next.js, Fastify, architecture, testing, security, and diagrams. Use them on their own, or let other plugins load them by name.

A skill is a set of rules and examples that Claude reads when a task needs it. This plugin has no agents and no hooks, and it depends on nothing.

## Installation

```bash
claude plugin marketplace add CJ-N-a/cj-ai-marketpalce
claude plugin install engineering-paved-path@cj-ai-marketplace
```

You do not need the second command if you install `sdd-engineering` or `architecture-review`: they bring this plugin with them.

## How to use it

**Let Claude choose.** Describe the task as usual. Claude loads a skill when its description matches:

```text
Add a form for editing the delivery address, with tests.
```

**Choose a skill yourself.** Type its full name, then the task:

```text
/engineering-paved-path:security check the file upload endpoint
/engineering-paved-path:onion-architecture where should the refund calculation go?
/engineering-paved-path:mermaid-diagram draw the checkout flow in docs/checkout.md
```

## Skills

| Skill | Use it when you | What it covers |
| --- | --- | --- |
| `react-best-practices` | Write or review components, hooks, and state | Anti-patterns by severity: derived state, effects, keys, data fetching, accessibility, performance |
| `next-best-practices` | Work with the Next.js App Router | Async request APIs, Server and Client Components, caching, Server Actions, changes in version 16 |
| `fastify-best-practices` | Build or debug a Fastify server | 19 rule files: routes, plugins, schemas, errors, authentication, logging, deployment, and more |
| `onion-architecture` | Decide where backend code belongs | Rings and allowed imports, ports and adapters, migration of old modules, a module template, a dependency-cruiser configuration |
| `frontend-ui-architecture` | Decide where frontend code belongs | Folders, splitting components, hooks, constants, helpers, types, import boundaries |
| `react-testing-library` | Write component and hook tests | Setup with Vitest, user-flow tests, queries, async tests, mocking |
| `security` | Review code or handle untrusted input | OWASP Top 10:2025, uploads, secrets, AI agents, checklists |
| `mermaid-diagram` | Need a diagram in Markdown | Choosing a diagram type, syntax, templates |

### Similar skills

| Question | Skill |
| --- | --- |
| Is this hook or state correct? | `react-best-practices` |
| Which file or folder does this component go in? | `frontend-ui-architecture` |
| How does this Next.js API work? | `next-best-practices` |
| How do I write this Fastify route or plugin? | `fastify-best-practices` |
| Does this logic belong in the route, the use case, or the repository? | `onion-architecture` |

## Your project comes first

- Rules in your `CLAUDE.md`, `AGENTS.md`, and existing code take precedence over the two architecture skills.
- Use `onion-architecture` only in a project that follows that structure or wants to adopt it.
- Folder names and domains in the examples, such as orders and customers, are only illustrations.
- The `security` examples use React, Express, MongoDB, and JWT. For another stack, apply the category and check your framework's documentation.

## Use it from your own plugin

1. Declare the dependency in your `plugin.json`:

   ```json
   "dependencies": [{ "name": "engineering-paved-path", "version": "^1.0.0" }]
   ```

2. Refer to a skill by its full name, for example in an agent's frontmatter:

   ```yaml
   skills:
     - engineering-paved-path:security
   ```

These plugins already do so:

| Plugin | Skills it uses |
| --- | --- |
| [`architecture-review`](../architecture-review) | `onion-architecture`, `frontend-ui-architecture` |
| [`sdd-engineering`](../sdd-engineering) | All eight: `mermaid-diagram` for specs, the architecture skills for plans, and the relevant ones for each work package |

Renaming or removing a skill breaks these plugins, so it needs a new major version.

## Problems

| Problem | Solution |
| --- | --- |
| Claude did not use a skill | Call it by its full name, as shown above |
| `/security` is not the skill you expected | Use the full name, `/engineering-paved-path:security` |
| A rule does not fit your project | Write your own rule in `CLAUDE.md`. Do not edit the installed files: an update replaces them |

Sources and licenses: [NOTICE.md](NOTICE.md). Releases: [CHANGELOG.md](CHANGELOG.md).
