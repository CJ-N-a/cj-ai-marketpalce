# Migrating a legacy module (strangler, not big-bang)

Typical legacy layout: `routes.ts` + `service.ts` (takes the container, builds its own repository) + `repository.ts` (Drizzle, returns rows) + `helpers.ts`.

Migrate only what the current task touches, in this order. Each step leaves the checks green:

1. **Routes off Drizzle.** Move any query in `routes.ts` into the repository and expose it through the service.
2. **Domain types.** Create `domain-model/<entity>.ts`; add `toDomain(row)` in the repository; service and routes stop using `$inferSelect`. Move entity rules out of `helpers.ts` onto the entity.
3. **Ports.** Extract `domain-services/ports.ts` with the repository interface the service actually uses, plus ports for the queue and event bus if it uses them.
4. **Constructor injection.** The service constructor takes ports, not the container. Add `compose.ts` that builds it; routes call `compose`.
5. **Rename into rings.** `service.ts` → `application-services/<use-case>.ts` (split by use case when it has several), `repository.ts` → `infrastructure/<entity>.drizzle-store.ts`, job handlers → `infrastructure/*.job.ts`.
6. **Tests.** Add fakes for the new ports; use-case tests no longer need a database.
7. Run the type check, tests and architecture check; the module's violations must not grow.

Start with a small module whose helpers are already pure. Don't use a module as a template until it is migrated.
