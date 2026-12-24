# Rings, dependency rule, imports

## The tenets (Palermo, Part 4, verbatim)
1. "The application is built around an independent object model"
2. "Inner layers define interfaces. Outer layers implement interfaces"
3. "Direction of coupling is toward the center"
4. "All application core code can be compiled and run separate from infrastructure"

Uncle Bob's Dependency Rule says the same: "source code dependencies can only point inwards", and data crossing a boundary is a simple structure "in the form that is most convenient for the inner circle", never a framework row or request object.

## Rings and folders

| Palermo ring | Example folder | Contents |
|---|---|---|
| Domain Model | `modules/<m>/domain-model/` | entity types + behaviour (`canCancel(order)`), value objects (`Email.parse`), invariants, domain errors |
| Domain Services | `modules/<m>/domain-services/` | `ports.ts`: repository and other interfaces the core needs; pure logic spanning several entities |
| Application Services | `modules/<m>/application-services/` | use cases such as `create-order.ts`; orchestrate ports, own the transaction, enforce access to data |
| Outer ring: Infrastructure | `modules/<m>/infrastructure/`, `src/adapters/**`, `src/db/**` | Drizzle repositories + mappers, job handlers, SDK adapters |
| Outer ring: UI | `modules/<m>/routes.ts` | Fastify plugin: Zod parse, use-case call, DTO mapping, status code |
| Outer ring: Tests | `*.test.ts` | fakes for ports, a real database for infrastructure |
| (composition root) | `modules/<m>/compose.ts`, `platform/container.ts` | the only code that creates concrete repositories and adapters and hands them to use cases |

## Shared kernel
Every ring may use things that have no dependencies of their own:
- The base error classes (`AppError`, `NotFoundError`, `ValidationError`, …), if that file imports nothing.
- `import type` of enum-like and port types from the contracts. **Not** their Zod object schemas as entity types: those are API DTOs.

## Ports: where they live
- Port to an external system used by several modules → one shared file. Don't duplicate it.
- Port specific to one module (its repository, `JobQueue`, `Clock`) → that module's `domain-services/ports.ts`.
- Name ports after what the core needs, not the technology: `OrderStore`, not `DrizzleOrderRepository`.

## Cross-module calls
A use case in module A needs module B → depend on a port that B's application layer satisfies, wired in `compose.ts`. Never import B's `infrastructure/` or repository.

## A separate core package
A library that holds pure logic is already a core: keep it free of filesystem, network, environment and framework imports, take side effects as parameters typed by an interface, and never import the application from it. It does not need ring folders to obey the rule.

## When to simplify (avoid ceremony)
Palermo: "not appropriate for small websites". Rules:
- Create a ring folder only when it has content. A CRUD module may be `domain-model/` + one use case + a repository + `routes.ts`.
- `domain-services/` may hold only `ports.ts`.
- A route must not call Drizzle even when there is no business rule; a thin use case is the price.
- Don't introduce an IoC library for this: "Onion architecture works just fine without" one.
