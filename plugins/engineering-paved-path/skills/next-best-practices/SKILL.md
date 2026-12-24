---
name: next-best-practices
description: "Rules for Next.js App Router code: async request APIs, Server and Client Components, caching, Server Actions, route handlers, error files, images, and what changed in version 16. Use when writing or reviewing pages, layouts, route handlers, Server Actions, proxy or middleware, or data fetching in a Next.js project. Not for folder structure (use frontend-ui-architecture) or hooks and state (use react-best-practices)."
---

# Next.js best practices

Next.js changes between major versions, so the documentation of the **installed** version is the source of truth. This skill lists the rules that are easy to get wrong and says where to look up the rest.

## 1. Check the version first

1. Read the installed version in `node_modules/next/package.json`, or in the lockfile.
2. Next.js 16.2 and later include matching documentation. Find the topic in `node_modules/next/dist/docs/llms.txt` and read only the pages you need.
3. In earlier versions, use the documentation for that version on <https://nextjs.org/docs>.
4. If the project's `AGENTS.md` has a `nextjs-agent-rules` block, follow it.
5. Check `next.config.*` for `cacheComponents`. It changes the caching rules.

If this skill and the documentation of the installed version disagree, the documentation wins.

## 2. Rules

### Request data
- `params`, `searchParams`, `cookies()`, `headers()`, and `draftMode()` are asynchronous: `await` them. Version 15 still tolerated synchronous access; version 16 removed it.
- `useSearchParams` in a static page needs a `Suspense` boundary around the component. Without it, the production build fails.

### Server and Client Components
- Components are Server Components by default. Put `'use client'` on the smallest interactive part, not on a page or layout.
- Props that pass from a Server to a Client Component must be serializable. Event handlers and other ordinary functions cannot cross.
- Pass a Client Component only the fields it shows. Everything in its props reaches the browser.
- Keep database access, secrets, and permission checks in modules that `import 'server-only'`.

### Fetching and caching
- Fetch in Server Components. Start independent requests together with `Promise.all`; put slow parts behind `Suspense`.
- State the caching you want instead of relying on a default: defaults differ between versions and with `cacheComponents`.
- With `cacheComponents`, cache through `'use cache'` with `cacheLife` and `cacheTag`. Cached code cannot read `cookies()`, `headers()`, or `searchParams`; read them outside and pass the values in.
- Version 16: `revalidateTag` needs a second argument, for example `revalidateTag('posts', 'max')`. Use `updateTag` in a Server Action when the user must see their own change at once.

### Server Actions and route handlers
- Treat each Server Action as a public endpoint. Authenticate, authorize, and validate the input inside the action. Hiding the button that calls it protects nothing.
- Return only the data the client needs.
- Use a Server Action for changes made from your own UI. Use `route.ts` for webhooks, external clients, and non-HTML responses.
- `route.ts` and `page.tsx` cannot exist at the same route.

### Errors and navigation
- `redirect()`, `notFound()`, `forbidden()`, and `unauthorized()` work by throwing. Call them outside `try/catch`; if you cannot, call `unstable_rethrow(error)` first in the `catch`.
- `error.tsx` must be a Client Component. It does not catch errors of the `layout.tsx` in the same segment.
- `global-error.tsx` handles errors of the root layout and needs its own `<html>` and `<body>`.

### Images and fonts
- Use `next/image`. With `fill`, or when the image size depends on the screen, set `sizes`; otherwise the browser may download an image for the full screen width.
- In version 16, `priority` is deprecated: use `preload`, or `loading="eager"`.
- Load fonts with `next/font`, not from a `<link>`.

### Other changes in version 16
- `middleware.ts` is deprecated and renamed to `proxy.ts`. Proxy runs only on Node.js.
- Every parallel route slot needs a `default.tsx`, or the build fails.
- `next lint` is removed, and `next build` no longer lints. Run ESLint or Biome directly.
- Turbopack is the default. A custom `webpack` configuration makes `next build` fail unless you pass `--webpack`.

## 3. Checklist

- [ ] The rules were checked against the installed version.
- [ ] Request APIs are awaited.
- [ ] `'use client'` is as low in the tree as possible, and no secret or extra field crosses it.
- [ ] Each Server Action checks identity, permissions, and input.
- [ ] Caching and revalidation are explicit.
- [ ] Loading, empty, and error states exist.
- [ ] The production build passes; some errors appear only there.

Version facts were checked on 2026-12-24 in the documentation bundled with Next.js 16.5.3 and in the version 16 upgrade guide.
