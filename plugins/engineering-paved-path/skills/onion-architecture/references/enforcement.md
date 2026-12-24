# Enforcement with dependency-cruiser

First look for an existing check: a `.dependency-cruiser.*` file, an ESLint boundaries plugin, or a script such as `arch:check`. If there is one, use it. Adding a new dependency needs the user's approval.

## Configuration to adapt

```js
// .dependency-cruiser.cjs
const npm = (names) => `node_modules/(${names})(/|$)`; // list the SDKs of your project below

module.exports = {
  forbidden: [
    {
      name: 'domain-model-is-pure',
      severity: 'warn',
      from: { path: '/domain-model/', pathNot: '\\.test\\.ts$' },
      to: { pathNot: ['/domain-model/', '^src/platform/errors\\.ts$'], dependencyTypesNot: ['type-only'] },
    },
    {
      name: 'domain-services-inward-only',
      severity: 'warn',
      from: { path: '/domain-services/' },
      to: { path: ['/application-services/', '/infrastructure/', 'routes\\.ts$', '^src/(db|adapters)/', npm('drizzle-orm|fastify')] },
    },
    {
      name: 'application-services-no-infra',
      severity: 'warn',
      from: { path: '/application-services/' },
      to: { path: ['/infrastructure/', 'routes\\.ts$', '^src/(db|adapters)/', '^src/platform/container', npm('drizzle-orm|fastify')] },
    },
    {
      name: 'infrastructure-no-ui',
      severity: 'warn',
      from: { path: '/infrastructure/' },
      to: { path: ['routes\\.ts$', npm('fastify')] },
    },
    {
      name: 'routes-no-persistence',
      severity: 'warn',
      from: { path: 'routes\\.ts$' },
      to: { path: ['/infrastructure/', '^src/db/', npm('drizzle-orm')] },
    },
    {
      name: 'sdk-only-in-adapters',
      severity: 'warn',
      from: { path: '^src/', pathNot: '^src/adapters/' },
      to: { path: npm('stripe|openai|@anthropic-ai/sdk') },
    },
    { name: 'no-circular', severity: 'warn', from: {}, to: { circular: true } },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
  },
};
```

Run it with `depcruise src --config .dependency-cruiser.cjs`.

## Adoption
- Start with `severity: 'warn'`: the command prints violations and exits 0. Record the current number and don't add new ones.
- When a rule has no violations left, propose switching it to `error` and running it in CI.
- `depcruise-baseline` can freeze known violations if the team wants `error` from the start.

## Verifying a rule
Create a throwaway file that breaks the rule, run the check, see the violation, delete the file. A rule that never fired may have a wrong path.

## Limits
dependency-cruiser sees imports, not behaviour. `process.env` reads, access through a passed container, and `as` casts on payloads are review items.
