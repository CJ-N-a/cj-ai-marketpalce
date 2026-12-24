# Fastify = UI ring

Fastify lives only in `routes.ts` (+ the application entry files and `platform/` plugins). Nothing inward imports `fastify` or receives `FastifyRequest`/`FastifyReply`.

## A route does exactly four things
```ts
app.post('/customers', { schema: { body: CustomerInput } }, async (req, reply) => {
  const ctx = await getContext(app.container, req);          // 1. caller's identity from transport
  const { customer, created } = await addCustomer.execute(ctx, req.body); // 2. one use-case call
  reply.status(created ? 201 : 200);                          // 3. status code
  return toCustomerDto(customer);                             // 4. domain → DTO
});
```
No `if` that encodes a business rule, no Drizzle, no SDK, no `container.jobs` inside a handler.

## Wiring per module
```ts
export default async function customersRoutes(appBase: FastifyInstance) {
  const app = appBase.withTypeProvider<ZodTypeProvider>();
  const uc = composeCustomers(app.container);   // compose.ts — the only Container consumer
  ...
}
```
- One module = one plugin, registered in one place. Its hooks/decorators stay inside its encapsulation context — "Parent contexts cannot access entities within their descendant contexts" (Fastify Encapsulation).
- `fastify-plugin` breaks encapsulation "only for the plugin it wraps" — use it only for cross-cutting infrastructure (container decorator, auth, error handler), never to share a module's services.
- Don't `app.decorate('customerService', …)`: decorators are a service locator in disguise. Pass use cases through `compose.ts`.

## Errors
Inner rings throw `AppError` subclasses; the global error handler is the only `AppError → HTTP` mapper. Routes don't `try/catch` to build error bodies.

## Hooks
`onRequest`/`preHandler` are for transport concerns (auth, rate limit, host check). Authorization that depends on domain data (does this order belong to this customer?) is a use-case check, not a hook.

## SSE
Streaming stays in `routes.ts`; the use case publishes through a `ProgressEvents` port and the route subscribes to the bus.
