# Testing per ring

| Ring | Test type | Needs | Example file |
|---|---|---|---|
| domain-model | pure unit | nothing, no mocks | `domain-model/*.test.ts` |
| domain-services | pure unit | in-memory fakes only if it calls a port | `domain-services/*.test.ts` |
| application-services | unit with **fakes** of ports | `InMemoryOrderStore`, `FakeUnitOfWork` | `application-services/*.test.ts` |
| infrastructure (Drizzle) | integration | a real, disposable database, for example testcontainers | `infrastructure/*.it.test.ts` |
| routes | HTTP via `app.inject` | wiring with overrides | the project's API test folder |

Rules:
- The core must run without infrastructure (Palermo, tenet 4). If a use-case test needs a database, a port is missing.
- Prefer fakes (working in-memory implementations of the port) over module mocks: module mocks couple the test to file paths, fakes couple it to the contract.
- Put reusable fakes next to the port (`domain-services/ports.fakes.ts`).
- Follow the project's naming for integration tests, so that they can be run separately. `*.it.test.ts` is only an example.
