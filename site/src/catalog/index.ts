import { readHooks, readMcpServers } from './access.ts';
import { parseChangelog } from './changelog.ts';
import { CatalogError, Repo, asString, asStrings, isObject, type Json } from './files.ts';
import { lastCommitDate } from './git.ts';
import { markdownToText } from './markdown.ts';
import { slug } from './slug.ts';
import type {
  Artifact, ArtifactType, Catalog, ChangelogEntry, HookAccess, IndexRecord, McpAccess, Plugin,
} from './types.ts';

export { CatalogError } from './files.ts';
export type * from './types.ts';

const MARKETPLACE = '.claude-plugin/marketplace.json';
const CHANGELOG = 'CHANGELOG.md';
const COMPONENTS = ['skills', 'agents', 'commands', 'hooks', 'mcpServers'];

export interface CatalogOptions {
  /** Replaced in tests, where the fixtures have no history of their own. */
  updatedDate?: (root: string, path: string) => string | null;
}

/** Reads the whole marketplace. Throws CatalogError when the site must not be built. */
export function readCatalog(root: string, options: CatalogOptions = {}): Catalog {
  const repo = new Repo(root);
  const warnings: string[] = [];
  const marketplace = repo.json(MARKETPLACE);
  const name = asString(marketplace.name);
  if (!name) throw new CatalogError(MARKETPLACE, '"name" is missing');
  if (!Array.isArray(marketplace.plugins)) throw new CatalogError(MARKETPLACE, '"plugins" must be a list');

  const changelog = repo.exists(CHANGELOG)
    ? parseChangelog(CHANGELOG, repo.text(CHANGELOG), warnings)
    : [];
  const updatedDate = options.updatedDate ?? lastCommitDate;
  const plugins = marketplace.plugins.map((entry: unknown) =>
    readPlugin(repo, entry, changelog, (path) => updatedDate(root, path), warnings));

  const records = plugins.flatMap((plugin) => [
    plugin.record,
    ...plugin.artifacts.map((artifact) => artifact.record),
    ...hookRecords(plugin),
    ...mcpRecords(plugin),
  ]);
  const seen = new Map<string, IndexRecord>();
  for (const record of records) {
    const other = seen.get(record.id);
    if (other) throw new CatalogError(record.sourcePath, `duplicate id "${record.id}", also in ${other.sourcePath}`);
    seen.set(record.id, record);
    if (!record.description) warnings.push(`${record.sourcePath}: ${record.type} "${record.name}" has no description`);
  }
  return { marketplace: name, plugins, records, changelog, warnings };
}

function readPlugin(
  repo: Repo,
  entry: unknown,
  changelog: ChangelogEntry[],
  updatedDate: (path: string) => string | null,
  warnings: string[],
): Plugin {
  if (!isObject(entry)) throw new CatalogError(MARKETPLACE, 'each plugin must be an object');
  const name = asString(entry.name);
  if (!name || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
    throw new CatalogError(MARKETPLACE, `plugin name ${JSON.stringify(entry.name)} must be kebab-case`);
  }
  const dir = pluginDirectory(repo, name, entry.source);
  const declared = COMPONENTS.find((field) => field in entry);
  if (declared) throw new CatalogError(MARKETPLACE, `move "${declared}" of ${name} into the plugin; the site does not read it here`);

  const manifestPath = `${dir}/.claude-plugin/plugin.json`;
  const manifest = repo.json(manifestPath);
  if (manifest.name !== name) throw new CatalogError(manifestPath, `"name" must be "${name}", as in ${MARKETPLACE}`);
  for (const field of ['skills', 'agents', 'commands']) requireDefaultPath(manifestPath, manifest, field, field);

  const updated = updatedDate(dir);
  if (!updated) warnings.push(`${dir}: no commit date; is it committed, and is the clone complete?`);
  const readmePath = `${dir}/README.md`;
  const readme = repo.exists(readmePath) ? repo.text(readmePath) : null;
  const record: IndexRecord = {
    id: name,
    type: 'plugin',
    name: asString(entry.displayName) ?? asString(manifest.displayName) ?? name,
    description: asString(entry.description) ?? asString(manifest.description),
    plugin: name,
    author: isObject(manifest.author) ? asString(manifest.author.name) : asString(manifest.author),
    version: asString(manifest.version),
    updated,
    keywords: [...new Set([...asStrings(entry.keywords), ...asStrings(manifest.keywords)])],
    body: readme ? markdownToText(readme) : '',
    url: `plugins/${name}/`,
    sourcePath: dir,
  };

  const artifacts = readArtifacts(repo, dir, record, warnings);
  return {
    record,
    artifacts: artifacts.map(({ artifact }) => artifact),
    access: {
      hooks: [
        ...readPluginHooks(repo, dir, manifestPath, manifest),
        ...artifacts.flatMap(({ artifact, hooks }) =>
          hooks === undefined ? [] : readHooks(artifact.record.sourcePath, hooks)),
      ],
      mcpServers: readPluginMcp(repo, dir, manifestPath, manifest),
      scripts: repo.walk(`${dir}/scripts`),
    },
    readme,
    changelog: changelog.filter((item) => item.name === name),
  };
}

function pluginDirectory(repo: Repo, name: string, source: unknown): string {
  if (typeof source !== 'string' || !source.startsWith('./plugins/') || source.split('/').includes('..')) {
    throw new CatalogError(MARKETPLACE, `"source" of ${name} must start with ./plugins/ and not contain ..`);
  }
  const dir = source.slice(2).replace(/\/+$/, '');
  if (!repo.exists(dir)) throw new CatalogError(MARKETPLACE, `"source" of ${name} does not exist: ${source}`);
  return dir;
}

function requireDefaultPath(file: string, manifest: Json, field: string, path: string): void {
  const value = manifest[field];
  if (value === undefined) return;
  const paths = Array.isArray(value) ? value : [value];
  const isDefault = (item: unknown) => typeof item === 'string' && item.replace(/^\.\//, '').replace(/\/$/, '') === path;
  if (!paths.every(isDefault)) {
    throw new CatalogError(file, `custom "${field}" paths are not supported; use the default ${path}`);
  }
}

function readArtifacts(repo: Repo, dir: string, plugin: IndexRecord, warnings: string[]) {
  const files: { type: 'skill' | 'agent' | 'command'; fallback: string; path: string }[] = [];
  for (const folder of repo.list(`${dir}/skills`, 'directory')) {
    const path = `${dir}/skills/${folder}/SKILL.md`;
    if (repo.exists(path)) files.push({ type: 'skill', fallback: folder, path });
    else warnings.push(`${dir}/skills/${folder}: no SKILL.md, skipped`);
  }
  for (const type of ['agent', 'command'] as const) {
    for (const path of repo.walk(`${dir}/${type}s`)) {
      const fileName = path.slice(`${dir}/${type}s/`.length);
      if (!fileName.endsWith('.md')) continue;
      if (fileName.includes('/')) warnings.push(`${path}: nested ${type}s are not shown on the site`);
      else files.push({ type, fallback: fileName.slice(0, -3), path });
    }
  }
  return files.map(({ type, fallback, path }) => {
    const { data, content } = repo.markdown(path);
    const name = (type === 'command' ? null : asString(data.name)) ?? fallback;
    if (type === 'skill' && name !== fallback) {
      warnings.push(`${path}: name "${name}" differs from its directory "${fallback}"`);
    }
    const artifact: Artifact = {
      record: {
        ...childRecord(plugin, type, name),
        description: asString(data.description),
        body: markdownToText(content),
        url: `${plugin.url}${type}/${slug(name)}/`,
        sourcePath: path,
      },
      invocation: invocation(type, plugin.plugin, name, data),
      manualOnly: data['disable-model-invocation'] === true,
      tools: toolList(type === 'agent' ? data.tools : data['allowed-tools']),
      markdown: content,
    };
    return { artifact, hooks: type === 'skill' ? data.hooks : undefined };
  });
}

function invocation(type: ArtifactType, plugin: string, name: string, data: Json): string | null {
  if (type === 'agent') return `@${plugin}:${name}`;
  return data['user-invocable'] === false ? null : `/${plugin}:${name}`;
}

/** Accepts a list or a string such as `Read, Bash(git add:*)`. */
function toolList(value: unknown): string[] {
  if (Array.isArray(value)) return asStrings(value);
  return typeof value === 'string' ? (value.match(/[^\s,(]+(?:\([^)]*\))?/g) ?? []) : [];
}

function readPluginHooks(repo: Repo, dir: string, manifestPath: string, manifest: Json): HookAccess[] {
  const path = `${dir}/hooks/hooks.json`;
  const inline = isObject(manifest.hooks) ? manifest.hooks : null;
  if (!inline) requireDefaultPath(manifestPath, manifest, 'hooks', 'hooks/hooks.json');
  return [
    ...(repo.exists(path) ? readHooks(path, repo.json(path).hooks) : []),
    ...(inline ? readHooks(manifestPath, isObject(inline.hooks) ? inline.hooks : inline) : []),
  ];
}

function readPluginMcp(repo: Repo, dir: string, manifestPath: string, manifest: Json): McpAccess[] {
  const path = `${dir}/.mcp.json`;
  const inline = isObject(manifest.mcpServers) ? manifest.mcpServers : null;
  if (!inline) requireDefaultPath(manifestPath, manifest, 'mcpServers', '.mcp.json');
  const file = repo.exists(path) ? repo.json(path) : null;
  return [
    // The file may list servers directly or under "mcpServers".
    ...(file ? readMcpServers(path, file.mcpServers ?? file) : []),
    ...(inline ? readMcpServers(manifestPath, inline) : []),
  ];
}

/** One record per event, however many hooks it has. */
function hookRecords({ record: plugin, access }: Plugin): IndexRecord[] {
  return [...Map.groupBy(access.hooks, (hook) => hook.event)].map(([event, hooks]) => {
    const lines = hooks.map((hook) => [hook.matcher, hook.action].filter(Boolean).join(': '));
    return {
      ...childRecord(plugin, 'hook', event),
      description: lines.join('; ') || null,
      body: lines.join('\n'),
      sourcePath: hooks[0]?.sourcePath ?? plugin.sourcePath,
    };
  });
}

function mcpRecords({ record: plugin, access }: Plugin): IndexRecord[] {
  return access.mcpServers.map((server) => ({
    ...childRecord(plugin, 'mcp', server.name),
    description: `${server.transport}: ${server.target}`,
    body: [server.target, ...server.env, ...server.headers].join('\n'),
    sourcePath: server.sourcePath,
  }));
}

/** Fields that everything inside a plugin shares; the URL points to the access block. */
function childRecord(plugin: IndexRecord, type: ArtifactType, name: string): IndexRecord {
  return {
    ...plugin,
    id: `${plugin.plugin}/${type}/${slug(name)}`,
    type,
    name,
    url: `${plugin.url}#${type}-${slug(name)}`,
  };
}
