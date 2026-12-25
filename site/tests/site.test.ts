// Builds the site from the fixture catalog and checks the files GitHub Pages would serve.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { BASE } from '../src/site.ts';

const SITE = fileURLToPath(new URL('..', import.meta.url));
const output = mkdtempSync(join(tmpdir(), 'catalog-site-'));
let files: string[] = [];
const read = (file: string) => readFileSync(join(output, file), 'utf8');
const pages = () => files.filter((file) => file.endsWith('.html'));

beforeAll(() => {
  execFileSync('npx', ['astro', 'build', '--outDir', output], {
    cwd: SITE,
    env: { ...process.env, NODE_ENV: 'production', CATALOG_ROOT: 'tests/fixtures', ASTRO_TELEMETRY_DISABLED: '1' },
    stdio: 'pipe',
  });
  files = readdirSync(output, { recursive: true, withFileTypes: true })
    .filter((item) => item.isFile())
    .map((item) => join(item.parentPath, item.name).slice(output.length + 1));
}, 60_000);
afterAll(() => rmSync(output, { recursive: true, force: true }));

test('every internal link, script, style and anchor exists under the base path', () => {
  expect(pages()).toHaveLength(4 + 4 + 10);
  for (const page of pages()) {
    for (const [, url = ''] of read(page).matchAll(/\s(?:href|src|action)="([^"]*)"/g)) {
      if (/^https?:/.test(url)) continue;
      expect(url, page).toMatch(new RegExp(`^${BASE}/`));
      const [path = '', anchor] = url.slice(BASE.length + 1).replace(/\?[^#]*/, '').split('#');
      const file = path === '' || path.endsWith('/') ? `${path}index.html` : path;
      expect(existsSync(join(output, file)), `${page} → ${url}`).toBe(true);
      if (anchor) expect(read(file), `${page} → ${url}`).toContain(`id="${anchor}"`);
    }
  }
});

test('every address in the search index opens a page or an anchor on it', () => {
  const { records } = JSON.parse(read('index.json')) as { records: { url: string }[] };
  for (const { url } of records) {
    const [path, anchor] = url.split('#');
    const html = read(`${path}index.html`);
    if (anchor) expect(html).toContain(`id="${anchor}"`);
  }
});

test('a plugin page shows the version only when the plugin has one', () => {
  expect(read('plugins/quality-tools/index.html')).toContain('Version 2.3.1');
  expect(read('plugins/docs-writer/index.html')).not.toMatch(/Version \d/);
});

test('every page is hidden from search engines and loads nothing from other domains', () => {
  for (const page of pages()) {
    expect(read(page), page).toContain('<meta name="robots" content="noindex">');
    expect(read(page), page).not.toMatch(/<(?:script|img|iframe|source)[^>]+src="(?:https?:)?\/\/|<link[^>]+href="(?:https?:)?\/\//);
  }
  for (const file of files.filter((name) => name.endsWith('.css'))) {
    expect(read(file), file).not.toMatch(/url\(["']?(?:https?:)?\/\/|@import/);
  }
});

test('the site has no secret values, plugin scripts or leftovers from the mockup', () => {
  for (const file of files.filter((name) => /\.(html|json|js|css)$/.test(name))) {
    expect(read(file), file).not.toMatch(/fixture-(env|header|query)-value|fixture-password|fixtureScriptRan/);
    expect(read(file), file).not.toMatch(/dev-digest|[а-яіїєґ]/i);
  }
  expect(read('plugins/data-tools/index.html')).toContain('DATABASE_URL');
});
