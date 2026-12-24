---
name: onion-architecture
description: "Onion Architecture for TypeScript backends (Fastify, Drizzle, Zod): which ring a piece of code belongs to, which imports are allowed, how routes, repositories, contracts, SDK adapters, background jobs and SSE fit the rings, and how to enforce it with dependency-cruiser. Use when the project follows or adopts onion, clean or hexagonal architecture and you create or change a backend module, route, use case, repository, adapter or job handler, move logic between files, or review a backend change for structure, even if the question is just 'where should this go?'. Not for Fastify API details (fastify-best-practices)."
metadata:
  tags: architecture, onion, clean-architecture, ports-and-adapters, fastify, drizzle, zod, backend
---

# Onion Architecture

**One rule:** source code depends only on rings *closer to the centre*. Inner rings define interfaces (ports); outer rings implement them. The core must compile and run without Fastify, Drizzle, Postgres or any SDK.

**Precedence:** the project's own conventions (`AGENTS.md`, `CLAUDE.md`, linter configuration, existing modules) beat this skill. Folder names below are an example: map them to the names the project uses. Do not introduce the rings into a project that has another architecture unless the user asks for it.

## Rings of a backend module (`src/modules/<m>/`)

```
            ┌───────────────────────────────────────────────┐
            │ UI: routes.ts        Infrastructure/  adapters/ │  ← Fastify, Zod DTOs, Drizzle, SDKs
            │   ┌───────────────────────────────────────┐   │
            │   │ application-services/  (use cases)    │   │  ← orchestration, transactions
            │   │   ┌───────────────────────────────┐   │   │
            │   │   │ domain-services/ (ports.ts)   │   │   │  ← repository/port interfaces, cross-entity rules
            │   │   │   ┌───────────────────────┐   │   │   │
            │   │   │   │ domain-model/         │   │   │   │  ← entities, value objects, invariants
            │   │   │   └───────────────────────┘   │   │   │
            │   │   └───────────────────────────────┘   │   │
            │   └───────────────────────────────────────┘   │
            └───────────────────────────────────────────────┘
   compose.ts (per module) + platform/container.ts = composition root: the only place that wires concrete classes.
```

"Contracts" below means the project's shared API schemas and types, wherever they live.

| Ring | Folder / file | May import | Must NOT import |
|---|---|---|---|
| Domain model | `domain-model/` | `domain-model/`, `platform/errors.ts`; `import type` of enum-like types from the contracts | Zod schemas, Drizzle, `db/`, Fastify, SDKs, the container, any outer ring |
| Domain services | `domain-services/` (`ports.ts`, pure logic over several entities) | domain-model, shared port types | application-services, infrastructure, routes, `db/`, Drizzle, SDKs, the container |
| Application services | `application-services/<verb>-<noun>.ts` | domain-*, ports, contracts | infrastructure, routes, `db/`, Drizzle, `adapters/`, the container, Fastify |
| Infrastructure | `infrastructure/` (Drizzle repositories, mappers, job handlers), `src/adapters/**` | any inner ring, `db/`, Drizzle, SDKs | `routes.ts`, Fastify |
| UI | `routes.ts` (Fastify plugin) | application-services, `compose.ts`, contracts | Drizzle, `db/`, repositories, adapters |
| Composition root | `compose.ts`, `platform/container.ts` | everything | n/a |

Full rules and rationale: `references/layers.md`.

## Where does this code go? (decision tree)

1. Is it a business rule or invariant on one entity ("an order can be cancelled only while `pending`")? → `domain-model/` as a method or pure function next to the type.
2. Does it need data it doesn't hold (DB, external API, clock, queue)? → declare a **port** in `domain-services/ports.ts` (or reuse a shared one) and call it from `application-services/`.
3. Does it orchestrate steps (load → decide → persist → enqueue → publish), own a transaction or check access to data? → `application-services/`.
4. Does it talk SQL, Drizzle, an SDK or the filesystem? → `infrastructure/` (one module) or `src/adapters/` (shared external system), implementing a port. Map rows and SDK payloads to domain types **here**.
5. Is it HTTP: parse params or body, pick a status code, shape the JSON? → `routes.ts`. Map domain → DTO with `toXxxDto` here.
6. Is it a literal or a pure formatter used by one ring? → keep it in that ring (`constants.ts` / `*.helpers.ts` inside the ring folder).

## Tool rules (summary, details in references/)

- **Fastify** (`references/fastify.md`): one encapsulated plugin per module; routes are thin (parse → call use case → map → reply); no business logic in hooks or decorators; `fastify-plugin` only for cross-cutting concerns; domain errors become HTTP only in the global error handler.
- **Zod** (`references/zod.md`): parse, don't validate, at every edge (HTTP, external responses, job payloads read back from storage, config). Contract schemas are DTOs, not domain entities.
- **Drizzle** (`references/drizzle.md`): only in `infrastructure/` repositories; a repository implements a port and returns domain types via `toDomain()`, so `$inferSelect` rows never leave it; in a multi-tenant app every query filters by tenant; transactions go through a `UnitOfWork` port.
- **SDKs** (`references/adapters.md`): only in `src/adapters/**` behind a port; the job queue and event bus are ports too.
- **DI**: constructor injection of ports; only `compose.ts` and routes wiring touch the container. Manual wiring is enough (Palermo, Part 4).
- **Tests** (`references/testing.md`): domain = plain unit tests; application = in-memory fakes of ports; infrastructure = integration tests against a real database.

## Enforcement

Check the import rules with dependency-cruiser: `references/enforcement.md` has a configuration to adapt. If the project already has an architecture check, run that one after every backend change and don't add new violations.

## Working on code

- **New module** → follow `templates/module/`, adapted to the project's names.
- **Touching a legacy module** (for example `routes.ts` + `service.ts` + `repository.ts`) → don't rewrite it wholesale; apply the steps in `references/migration.md` to the part you touch, and never copy a module that already breaks the rules.
- **Reviewing a change** → use the checklist below; cite the ring and the rule.

## Checklist (new code and reviews)

- [ ] No new violations in the project's architecture check, if it has one.
- [ ] `routes.ts` has no Drizzle or `db` import and no business `if`s: only parsing, a use-case call, DTO mapping and status codes.
- [ ] Use cases receive ports through the constructor, not the container.
- [ ] Repository methods return domain types, accept an optional `tx`, and take the tenant id in a multi-tenant app.
- [ ] External input is `parse`d once at the edge; nothing inside re-validates it.
- [ ] Domain types don't import Zod schemas or `$inferSelect` rows.
- [ ] Use-case tests run without a database (fakes).

## Anti-patterns

| Smell | Why it hurts | Fix |
|---|---|---|
| Drizzle query in `routes.ts` | UI ring depends on persistence; logic untestable without a database | move to repository + use case |
| Service returns `typeof orders.$inferSelect` | DB format crosses inward (Clean Architecture: rows must not cross boundaries) | `toDomain()` in the repository |
| `new XRepository(container.db)` inside a service | concrete infrastructure in the core + service locator; can't swap for a fake | inject the port in `compose.ts` |
| Direct queue or event bus call in a use case | hidden dependency on the platform | `JobQueue` / `ProgressEvents` ports |
| All logic in `helpers.ts`, entities are bare types | anemic domain model | move rules onto the entity in `domain-model/` |
| Layers for a 2-endpoint CRUD | ceremony without benefit (Palermo: "not appropriate for small websites") | collapse: `domain-model/` + one use case + repository is fine |
| `payload as SendEmailPayload` | trusting persisted, possibly stale data | parse with a Zod schema in the job handler |

## Sources

See `SOURCES.md` (primary: Palermo 2008/2013, Uncle Bob 2012; tooling: Fastify, Drizzle and dependency-cruiser docs).
