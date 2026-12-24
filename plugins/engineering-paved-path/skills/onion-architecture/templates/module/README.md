# Module template — copy to `src/modules/<name>/`

Replace `Note`/`note`/`notes` with your entity. Placeholders are marked `TEMPLATE:`.
Create only the folders that have content (see references/layers.md → "When to simplify").

```
<name>/
  domain-model/note.ts                 entity + rules (pure)
  domain-services/ports.ts             NoteStore, UnitOfWork, TxHandle (+ JobQueue / ProgressEvents if needed)
  application-services/create-note.ts  use case (constructor-injected ports)
  application-services/create-note.test.ts  unit test with in-memory fake
  infrastructure/note.drizzle-store.ts Drizzle implementation + toDomain mapper
  compose.ts                           composition root of the module (only Container consumer)
  routes.ts                            Fastify plugin: parse → use case → DTO
```
Then: register `routes.ts` where the project registers modules, add the contract, and run the project's type check, tests and architecture check.

The template assumes Fastify, Zod, Drizzle, Vitest, a `Container` with `db`, a `getContext` helper, and `AppError` / `ValidationError` classes. Replace them with what the project has.
