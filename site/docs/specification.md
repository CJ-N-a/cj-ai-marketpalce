# Specification: marketplace catalog site

Status: approved. Date: 2026-12-23. Scope: release 1. Release 2 is outlined in section 10.

## 1. Goal

A CJ team member searches the marketplace by keyword, sees matching artifacts as cards, reviews the plugin, and copies its install commands.

### Decisions

| Question | Decision |
| --- | --- |
| Audience | CJ team only |
| Interface language | English only |
| Content language | English, as required by `CLAUDE.md` |
| Query language | English in release 1; Ukrainian added in release 2 |
| Repository name | Unchanged: `cj-ai-marketpalce` |
| Address | `https://cj-n-a.github.io/cj-ai-marketpalce/` |
| Visual design | `site/docs/design/prototype.html`; see section 5 |
| Location | Everything for the site is in `site/`, apart from the marketplace |
| Theme | Dark by default, light as an option |

### Visibility

The repository is public, so the site is technically open to anyone. "Team only" describes who we design for; it is not access control. Every page has `<meta name="robots" content="noindex">`, which makes the site less visible in search engines but does not protect its content. If plugins will contain internal processes, system addresses, or client data, restrict the repository itself before adding them.

### Out of scope

- **Release 2:** see section 10.
- **Later, if needed:** plugin set builder, RSS, role-based collections, description quality checks in CI, semantic search.
- **Not planned:** LLM chat, ratings, install counters, analytics, sign-in. They need a backend or would expose an API key.

## 2. Data source

The only source is the repository at build time: the site shows only plugins that are in it, never sample ones. There is no separate catalog to maintain for the site.

| Type | Source | Name | Description |
| --- | --- | --- | --- |
| `plugin` | `marketplace.json` entry, `plugin.json`, `README.md` | `displayName`, else `name` | Catalog `description`, else `plugin.json` |
| `skill` | `skills/<name>/SKILL.md` | `name`, else directory name | `description` |
| `agent` | `agents/*.md` | `name`, else file name | `description` |
| `command` | `commands/*.md` | File name | `description` |
| `hook` | `hooks/hooks.json`, or `hooks` in `plugin.json` | Event; one record per event | Matchers and commands |
| `mcp` | `.mcp.json`, or `mcpServers` in `plugin.json` | Server name | Transport and command or URL |

- `author` comes from `plugin.json`. It is optional.
- The updated date is the date of the last commit that touched the plugin directory.
- `version` comes from `plugin.json`. The cards and the plugin page show it. A plugin without one shows only the updated date, because the commit is its version.
- `What's new` is read from `CHANGELOG.md`: a `## <name>, <YYYY-MM-DD>` heading and the list under it. A heading in another format produces a build warning and is skipped.
- `keywords` are merged from the catalog entry and `plugin.json`. They are optional, and a plugin's artifacts inherit them.
- A missing `description` produces a build warning, and the card shows `No description`.
- The build fails and names the file if:
  - JSON or frontmatter cannot be parsed;
  - `source` does not exist or does not start with `./plugins/`;
  - two artifacts have the same `id`;
  - `plugin.json` sets custom component paths that the build does not support.

### Index record

```json
{
  "id": "example-plugin/skill/hello",
  "type": "skill",
  "name": "hello",
  "description": "…",
  "plugin": "example-plugin",
  "author": "CJ",
  "version": null,
  "updated": "2026-12-23",
  "keywords": [],
  "body": "plain text without markup",
  "url": "plugins/example-plugin/skill/hello/",
  "sourcePath": "plugins/example-plugin/skills/hello/SKILL.md"
}
```

## 3. Search

Search runs entirely in the browser. Queries are not sent anywhere.

- **Processing:** lowercase the query, split it into words, and drop common English words such as `I`, `need`, and `for`. If no words remain, use the original ones.
- **Matching:** match by word prefix; words of 5 or more characters also tolerate one typo: a missing, extra, wrong, or swapped letter.
- **Field weights:** name 10, keywords 5, description 4, plugin 2, type and body 1. These are starting values.
- **Order:** artifacts that match more of the query words come first, then by score, then by name.
- **Type filter:** one or more types, each with the number of artifacts that match the query.
- **Empty query with a type selected:** show all artifacts of that type by name. `All` shows everything, plugins first.
- **Updates:** results refresh while typing, with a delay of up to 150 ms.
- **Links:** the query and types are kept in the URL (`?q=review&type=skill`), so a shared link opens the same results.

This is keyword search, not search by meaning. It finds an artifact only if the words appear in its content.

## 4. Pages

Every page has a header with the site name, a search field, the theme switch, and links to `Getting started` and GitHub. The home page without a query uses its own large field instead; when typing starts, results replace the welcome screen and typing continues in the header field. On other pages Enter opens the results on the home page.

### Home `/`

Without a query or type:

- heading and large search field;
- up to 7 of the most common keywords, each running a search; hidden if there are none;
- `What's new`: the 4 latest entries and a link to the full list;
- `Browse by type`: `All` and each type in the catalog with its count. Types without artifacts are hidden, here and in the filter.

With a query or type, the page shows the type filter, result count, and card grid instead.

**Card:** type, name, updated date, description of up to 3 lines, up to 3 keywords, `Part of <plugin>` for anything inside a plugin, and the `Copy install` and `Open` buttons. If the match is only in the body, the card also shows that fragment with the match highlighted. Hook and MCP cards open the access block on the plugin page; other cards open their own page.

**No results:** `Nothing found for "<query>"` and a button that clears the search and filter.

**Empty catalog:** `The catalog is empty` and a link to the README section on adding a plugin.

### Plugin `/plugins/<plugin>/`

1. Name, description, author, updated date, and a link to the source on GitHub.
2. Installation.
3. Contents grouped by type, with names, descriptions, and invocations.
4. `What this plugin can access`.
5. README.
6. The plugin's changelog entries.

### Artifact `/plugins/<plugin>/<type>/<name>/`

For skills, agents, and commands: breadcrumbs, type, name, description, invocation, declared tools, installation of the parent plugin, full text, a source link, and a link to the plugin's access block.

A skill is invoked as `/<plugin>:<skill>`. With `disable-model-invocation: true` it is marked `Manual only`. With `user-invocable: false` the page shows `Used automatically by Claude` instead of the command.

### What's new `/whats-new/`

All changelog entries, newest first. Entries for an existing plugin link to its page.

### Getting started `/getting-started/`

Three steps with copy buttons: add the marketplace, install a plugin, update. It also explains that `marketplace update` refreshes the plugin list and `plugin update` updates an installed plugin.

### Installation

A plugin is always installed as a whole, and the page says so.

```bash
claude plugin marketplace add CJ-N-a/cj-ai-marketpalce
claude plugin install <plugin>@cj-ai-marketplace
```

The two names differ intentionally: the first is the repository address, the second is `name` from `marketplace.json`. `Copy install` copies the second command; plugin and artifact pages also show the first one with its own copy button. A copy is confirmed by a short `Copied` message, also announced to screen readers.

### `What this plugin can access`

- **Hooks:** event, matcher, command.
- **MCP servers:** name, transport, command or URL, and only the **names** of environment variables and headers, never their values.
- **Scripts:** files in `scripts/`, with links.
- **Tools:** `allowed-tools` of skills and commands, `tools` of agents.

If there is nothing to list, show `Nothing declared`. A caption explains that the block lists what the files declare and is not a security guarantee.

### 404

A short message and a link to the search page.

## 5. Visual design

`site/docs/design/prototype.html` is the reference for implementation: one interactive file with every page, both themes, and the phone layout. Its data has the shape that `site/src/catalog` produces, and its styles and markup move into the site. It differs from the site in three ways: page addresses follow `#`, IBM Plex is used only if installed, and source links open the front page of the repository. Where the prototype and this specification differ, the specification wins.

The prototype is based on the original mockup, `site/docs/design/Catalog.dc.html`, with these changes:

| Mockup | Prototype and site |
| --- | --- |
| Ukrainian interface text | English |
| `burnjohn/dev-digest-ai-marketplace` | `CJ-N-a/cj-ai-marketpalce` and `cj-ai-marketplace` |
| `/plugin …` commands after a `$` prompt | Terminal commands: `claude plugin …` |
| Version numbers | Updated date |
| Compatibility badge | Removed: there is no source for it |
| No access block | `What this plugin can access` on the plugin page |
| Separate pages for hooks and MCP servers | The access block |
| Every query word must match | Ranking from section 3 |
| Screens without addresses | A URL for every page |
| Counters on the home page | Removed: `Browse by type` shows the same counts |
| Theme choice is not remembered | Dark by default, regardless of the system setting; the choice is remembered in the browser |
| Accent color options | Blue only |
| No narrow layout | One-column layout on phones; the type filter moves above the results |
| Faint text with low contrast, no visible focus, clickable `div` elements | WCAG AA contrast, visible focus, real links and buttons |
| Google Fonts; React and Babel from a CDN | IBM Plex served from the site; the mockup's `support.js` is not used |

Not taken from the mockup in release 1: `⌘K` palette, sorting, keyword and author filters, dependencies.

## 6. Technical design

- Astro static build with `base: /cj-ai-marketpalce`, and TypeScript. No UI framework.
- All code lives in `site/`, with its own `package.json` and lock file. Plugins do not depend on the site.
- Search is a small module of our own, `site/src/search/`. MiniSearch was considered, but it does not count swapped letters as one typo or rank by the number of matched words.
- Markdown is rendered at build time with raw HTML dropped and unsafe link schemes removed. Relative links point to the files on GitHub, and images become links, so nothing loads from other domains.
- No third-party scripts, fonts, cookies, or analytics.

```text
site/
  docs/          # this specification, prototype, mockup
  public/
  src/
    catalog/     # reads the repository, builds the index
    search/      # query processing, search, results
    scripts/     # browser code
    components/
    pages/
    styles/
    translations.ts  # every text of the interface
    site.ts          # addresses and commands
  tests/
    fixtures/
```

### Publishing

- **Pull request:** three separate checks: `Harness checks` (`check.sh`), `Site tests`, and `Site build`.
- **Push to `main`:** checks, tests, build, then deploy to Pages. If any step fails, the previous version of the site stays online.
- A rollback made with `scripts/rollback.sh` reaches the site the same way, when its PR is merged.
- The build checks out the full git history, which the updated dates need.
- Only the deploy job has `pages: write` and `id-token: write`.
- One-time setup by a repository admin: **Settings → Pages → Source: GitHub Actions**.

## 7. Quality requirements

- The last two versions of Chrome, Firefox, Safari, and Edge; screens from 360 px wide.
- Keyboard navigation, visible focus, result count announced to screen readers, WCAG AA contrast.
- Without JavaScript search is unavailable, but the home page lists all plugins and every other page still works.

## 8. Acceptance criteria

Search and the access block are tested on a fixture catalog in `site/tests/fixtures/` that covers every artifact type. The fixtures are never published.

1. A new plugin appears on the site after merging into `main`, with no changes in `site/`.
2. `I need a skill for code review` returns the fixture skill `code-review` first.
3. `review` and `reveiw` both return that skill in the top three.
4. An artifact of each type can be found by name, and its card opens the right page or access block.
5. A link with `q` and `type` restores the query, filter, and results.
6. The copied commands install the plugin in a clean Claude Code configuration.
7. For a fixture MCP server with an environment variable, the variable name is shown and its value appears nowhere in the built site.
8. `<script>` in fixture Markdown does not run.
9. Broken frontmatter fails the build and names the file; the published site does not change.
10. All internal links work under `/cj-ai-marketpalce/`.
11. Every page contains `noindex`.
12. A new entry in `CHANGELOG.md` appears in `What's new` and on its plugin's page.
13. The first visit opens in the dark theme; a chosen theme is kept after a reload.
14. At 360 px no page scrolls sideways.
15. The built site contains no Ukrainian interface text, no `dev-digest` references, and loads nothing from other domains.

## 9. Work plan

1. Repository reader, index, and fixture catalog.
2. Search and query tests.
3. Theme and layout from the prototype, home page, cards, type filter.
4. Plugin and artifact pages with installation and the access block.
5. `What's new` and `Getting started`.
6. CI, deployment, and a README section.

## 10. Release 2

Start when the marketplace has at least 10 real artifacts, and tune against queries the team actually uses.

- **Ukrainian queries:** a dictionary that maps Ukrainian words to English equivalents, for example `перевірка` and `рев'ю` to `review`, with handling of word endings, apostrophes, and Ukrainian stop words. The content is in English, so the dictionary is what makes these queries work, and it needs regular upkeep.
- **Type hints:** `скіл` or `skill` in a query ranks that type higher.
- **Filters and sorting:** by category, keyword, and author; sort by name or date.
- **`⌘K` palette:** quick jump to an artifact.
- **Dependencies:** plugins that a plugin needs.
- **`Request this`:** when nothing is found, open a prefilled public GitHub Issue for the user to review and submit.
