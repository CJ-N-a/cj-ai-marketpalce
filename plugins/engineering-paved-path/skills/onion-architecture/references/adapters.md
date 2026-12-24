# SDK adapters, jobs, SSE, config

## External SDKs → `src/adapters/**`

| Kind of system | Example port | Example adapter |
|---|---|---|
| Maps or geocoding | `Geocoder` | `adapters/geocoder/<provider>.ts` |
| LLM provider | `LLMProvider` | `adapters/llm/<provider>.ts` |
| Email or payments | `Mailer`, `Payments` | `adapters/mailer/<provider>.ts` |
| Secrets | `SecretsProvider` | `adapters/secrets/<source>.ts` |

Rules:
- An SDK is imported only in its adapter. A new external system = new port + adapter + fake + wiring in the composition root.
- The adapter maps SDK payloads to the port's types and throws the project's own error type; SDK error classes never reach a use case.
- Adapters receive secrets from the composition root; they don't read the environment.

## Background jobs → `JobQueue` port
```ts
// domain-services/ports.ts
export interface JobQueue { enqueue(kind: string, payload: unknown): Promise<{ id: string }>; }
```
- The use case enqueues through the port, injected in `compose.ts`.
- The **handler** is infrastructure (`infrastructure/<kind>.job.ts`): `jobs.register(kind, raw => useCase.execute(Payload.parse(raw)))`. Register it in the wiring code, not inside a service constructor.

## Server-sent events → an events port
`publish(id, kind, data?)` behind an interface; routes subscribe to the bus for streaming. Use cases never import the bus implementation.

## Config
One config module reads `process.env`. Pass the needed values into adapters and use cases as constructor arguments, not the whole config when one field is enough.

## Clock and ids
Time and random ids are side effects. If a rule depends on "now" (expiry, polling interval), inject a `Clock` port so domain tests are deterministic.
