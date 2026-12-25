import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, test } from 'vitest';
import { CatalogError, readCatalog } from '../src/catalog/index.ts';
import { CATALOG_ROOT } from '../src/catalog/root.ts';

const FIXTURES = fileURLToPath(new URL('fixtures', import.meta.url));
const options = { updatedDate: () => '2026-12-20' };
const catalog = readCatalog(FIXTURES, options);
const record = (id: string) => catalog.records.find((item) => item.id === id);
const plugin = (name: string) => catalog.plugins.find((item) => item.record.id === name)!;
const artifact = (id: string) =>
  catalog.plugins.flatMap((item) => item.artifacts).find((item) => item.record.id === id)!;

describe('index', () => {
  test('contains every artifact type', () => {
    expect(new Set(catalog.records.map((item) => item.type)))
      .toEqual(new Set(['plugin', 'skill', 'agent', 'command', 'hook', 'mcp']));
    expect(catalog.records.length).toBeGreaterThanOrEqual(10);
  });

  test('describes a skill and inherits plugin fields', () => {
    expect(record('quality-tools/skill/code-review')).toMatchObject({
      type: 'skill',
      name: 'code-review',
      description: 'Reviews code changes for bugs, missing tests, and unclear naming.',
      plugin: 'quality-tools',
      author: 'Platform Team',
      version: '2.3.1',
      updated: '2026-12-20',
      keywords: ['review', 'testing', 'git'],
      url: 'plugins/quality-tools/skill/code-review/',
      sourcePath: 'plugins/quality-tools/skills/code-review/SKILL.md',
    });
  });

  test('links hooks and MCP servers to the access block, one record per event', () => {
    expect(record('quality-tools/hook/pretooluse')?.url).toBe('plugins/quality-tools/#hook-pretooluse');
    expect(record('quality-tools/hook/pretooluse')?.description)
      .toBe('Bash: ${CLAUDE_PLUGIN_ROOT}/scripts/guard.sh; Write: Does this file contain a secret?');
    expect(record('data-tools/mcp/postgres')?.url).toBe('plugins/data-tools/#mcp-postgres');
  });

  test('has no version when plugin.json sets none', () => {
    expect(record('docs-writer')?.version).toBeNull();
  });

  test('uses displayName for plugins', () => {
    expect(record('quality-tools')?.name).toBe('Quality Tools');
  });

  test('keeps text apart and drops raw HTML', () => {
    const body = record('quality-tools')!.body;
    expect(body).toContain('Quality Tools\nEveryday helpers');
    expect(body).toContain('run the code review skill');
    expect(body).not.toContain('fixtureScriptRan');
  });

  test('warns about a missing description', () => {
    expect(record('docs-writer/command/release-notes')?.description).toBeNull();
    expect(catalog.warnings).toEqual([
      'plugins/docs-writer/commands/release-notes.md: command "release-notes" has no description',
    ]);
  });
});

describe('artifacts', () => {
  test('knows how each one is invoked', () => {
    expect(artifact('quality-tools/skill/code-review').invocation).toBe('/quality-tools:code-review');
    expect(artifact('quality-tools/skill/team-conventions').invocation).toBeNull();
    expect(artifact('quality-tools/command/commit').manualOnly).toBe(true);
  });

  test('reads tools from strings and lists', () => {
    expect(artifact('quality-tools/skill/code-review').tools).toEqual(['Read', 'Grep', 'Bash(git diff:*)']);
    expect(artifact('quality-tools/skill/write-tests').tools).toEqual(['Read', 'Edit', 'Bash']);
    expect(artifact('quality-tools/agent/security-auditor').tools).toEqual(['Read', 'Grep', 'Glob']);
  });
});

describe('access', () => {
  test('reads hooks and MCP servers declared in plugin.json', () => {
    const { hooks, mcpServers } = plugin('frontend-kit').access;
    expect(hooks.map((hook) => hook.event)).toEqual(['SessionStart']);
    expect(mcpServers.map((server) => server.target)).toEqual(['npx design-tokens-server']);
  });

  test('lists scripts', () => {
    expect(plugin('quality-tools').access.scripts).toEqual([
      'plugins/quality-tools/scripts/format.sh',
      'plugins/quality-tools/scripts/guard.sh',
    ]);
  });

  test('shows names of variables and headers but never their values', () => {
    const [postgres, metrics] = plugin('data-tools').access.mcpServers;
    expect(postgres).toMatchObject({ transport: 'stdio', env: ['DATABASE_URL'] });
    expect(metrics).toMatchObject({
      transport: 'http', target: 'https://metrics.example.com/mcp', headers: ['Authorization'],
    });
    expect(JSON.stringify(catalog)).not.toMatch(/fixture-(env|header|query)-value|fixture-password/);
  });
});

test('the site shows exactly the plugins of this repository', () => {
  const marketplace = JSON.parse(readFileSync(join(CATALOG_ROOT, '.claude-plugin/marketplace.json'), 'utf8'));
  expect(CATALOG_ROOT).toBe(fileURLToPath(new URL('../..', import.meta.url)).replace(/\/$/, ''));
  expect(readCatalog(CATALOG_ROOT, options).plugins.map((item) => item.record.id))
    .toEqual(marketplace.plugins.map((item: { name: string }) => item.name));
});

test('changelog is sorted by date and attached to plugins', () => {
  expect(catalog.changelog.map((entry) => entry.name))
    .toEqual(['quality-tools', 'docs-writer', 'Marketplace', 'data-tools', 'frontend-kit']);
  expect(plugin('quality-tools').changelog[0]?.items).toEqual([
    'The review now checks error handling.',
    'Formatting runs after every edit.',
  ]);
});

describe('problems', () => {
  const copies: string[] = [];
  afterEach(() => copies.splice(0).forEach((path) => rmSync(path, { recursive: true })));

  const readWith = (path: string, content: string) => {
    const root = mkdtempSync(join(tmpdir(), 'catalog-'));
    copies.push(root);
    cpSync(FIXTURES, root, { recursive: true });
    writeFileSync(join(root, path), content);
    return readCatalog(root, options);
  };
  const marketplace = (entry: object) =>
    JSON.stringify({ name: 'x', plugins: [{ name: 'docs-writer', source: './plugins/docs-writer', ...entry }] });

  const SKILL = 'plugins/docs-writer/skills/api-reference/SKILL.md';
  const MANIFEST = 'plugins/docs-writer/.claude-plugin/plugin.json';
  const MARKETPLACE = '.claude-plugin/marketplace.json';

  test.each([
    ['broken frontmatter', SKILL, '---\nname: [x\n---\n', 'invalid frontmatter'],
    ['unclosed frontmatter', SKILL, '---\nname: x\n', 'not closed'],
    ['broken JSON', MANIFEST, '{', 'invalid JSON'],
    ['custom component path', MANIFEST, '{"name":"docs-writer","skills":"./other"}', 'custom "skills"'],
    ['custom hooks path', MANIFEST, '{"name":"docs-writer","hooks":"./other.json"}', 'custom "hooks"'],
    ['different plugin name', MANIFEST, '{"name":"other"}', '"name" must be "docs-writer"'],
    ['source outside plugins', MARKETPLACE, marketplace({ source: './plugins/../site' }), 'must start with'],
    ['missing source', MARKETPLACE, marketplace({ source: './plugins/none' }), 'does not exist'],
  ])('%s stops the build and names the file', (_, path, content, problem) => {
    const read = () => readWith(path, content);
    expect(read).toThrow(CatalogError);
    expect(read).toThrow(path);
    expect(read).toThrow(problem);
  });

  test('duplicate ids stop the build', () => {
    const agent = '---\nname: security-auditor\ndescription: Copy\n---\n';
    expect(() => readWith('plugins/quality-tools/agents/copy.md', agent)).toThrow('duplicate id');
  });

  test('an unexpected changelog heading is skipped with a warning', () => {
    const result = readWith('CHANGELOG.md', '# Changelog\n\n## docs-writer\n\n- Text\n\n## docs-writer, 2026-02-30\n');
    expect(result.changelog).toEqual([]);
    expect(result.warnings.filter((warning) => warning.startsWith('CHANGELOG.md'))).toHaveLength(2);
  });
});
