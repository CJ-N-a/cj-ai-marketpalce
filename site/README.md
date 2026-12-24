# Catalog site

A static site for searching the marketplace. It reads the plugins from the repository root at build time, so adding a plugin needs no changes here. Plugins do not depend on this directory.

Address: <https://cj-n-a.github.io/cj-ai-marketpalce/>

## Local development

You need Node.js 22.23.4 or later. Run everything in `site/`.

```bash
npm install
npm run dev
```

The local and published sites show only the plugins in this repository. The plugins in `tests/fixtures/` are for automated tests.

Open <http://localhost:4321/cj-ai-marketpalce/>. The path is the same as on GitHub Pages, so <http://localhost:4321/> alone shows a 404. If the port is taken, the terminal shows the one in use.

The page reloads when you change the site, a plugin, `marketplace.json`, or `CHANGELOG.md`. If a plugin file is broken, the page names the file and recovers once you fix it. Stop the server with `Ctrl+C`.

Before opening a PR:

```bash
npm run check      # types
npm test           # unit tests and a build from the test plugins
npm run build      # production build in dist/
npm run preview    # serves dist/ locally
```

## Structure

| Path | Purpose |
| --- | --- |
| `docs/` | Specification, prototype, and original mockup |
| `src/catalog/` | Reads the repository and renders Markdown |
| `src/search/` | Search and its results |
| `src/pages/`, `src/components/` | Pages |
| `src/translations.ts` | Every text of the interface |
| `src/site.ts` | Site address, repository address, commands |
| `tests/fixtures/` | Test marketplace; never published |

## Interface texts

All texts are in `src/translations.ts`. Import `t` and use a key, for example `t.installation.title`; a test fails if a text is written directly in a component, page, or browser script. The texts of plugins come from the plugins themselves.

## Publishing

`.github/workflows/validate.yml` has a separate job for each part, and each one is its own check on a pull request:

| Check | What it runs |
| --- | --- |
| Harness checks | `scripts/check.sh`: the marketplace and its plugins |
| Site tests | Types and tests |
| Site build | The production build from the real plugins |
| Deploy site | Only after a push to `main`, when the other three pass |

Before the first run, a repository admin opens **Settings → Pages** and sets **Source** to **GitHub Actions**.

If the repository is renamed, update `REPOSITORY`, `ORIGIN`, and `BASE` in `src/site.ts`.
