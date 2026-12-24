// Checks what `claude plugin validate` does not: versions, references between plugins, and shared files.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const errors = [];
const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const files = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true })
        .map((name) => join(dir, name))
        .filter((path) => statSync(path).isFile())
    : [];
const git = (...args) => {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
};
const compare = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

const catalog = json('.claude-plugin/marketplace.json').plugins.map((entry) => {
  const dir = entry.source.replace(/^\.\//, '');
  return { entry, dir, manifest: json(join(dir, '.claude-plugin/plugin.json')) };
});
const byName = new Map(catalog.map((plugin) => [plugin.entry.name, plugin]));

const main = git('rev-parse', '-q', '--verify', 'origin/main');
const base = main && git('merge-base', 'origin/main', 'HEAD');
if (!base) console.warn('Warning: origin/main is not available, so version increases are not checked.');

for (const { entry, dir, manifest } of catalog) {
  const { name } = entry;
  const { version, dependencies = [] } = manifest;
  if (manifest.name !== name) errors.push(`${dir}: name differs from the catalog entry "${name}"`);
  if (entry.version) errors.push(`${name}: set version in plugin.json, not in the catalog`);

  if (version) {
    if (!/^\d+\.\d+\.\d+$/.test(version)) errors.push(`${name}: version "${version}" is not MAJOR.MINOR.PATCH`);
    const changelog = join(dir, 'CHANGELOG.md');
    if (!existsSync(changelog) || !readFileSync(changelog, 'utf8').includes(`\n## ${version}, `)) {
      errors.push(`${changelog}: no entry "## ${version}, <date>"`);
    }
    // Users with a fixed version receive a change only when the version increases.
    const changed = base && (git('diff', '--name-only', base, '--', dir) || git('ls-files', '-o', '--exclude-standard', '--', dir));
    const published = changed && git('show', `${main}:${dir}/.claude-plugin/plugin.json`);
    const old = published && JSON.parse(published).version;
    if (old && compare(version, old) <= 0) errors.push(`${name}: files changed, so version must be higher than ${old}`);
  }

  const available = new Set([name]);
  for (const dependency of dependencies) {
    const target = typeof dependency === 'string' ? dependency : dependency.name;
    available.add(target);
    if (!byName.has(target)) errors.push(`${name}: dependency "${target}" is not in the catalog`);
  }

  // Claude Code skips an unknown skill of an agent without an error.
  for (const file of files(join(dir, 'agents')).filter((path) => path.endsWith('.md'))) {
    const header = readFileSync(file, 'utf8').split(/^---$/m)[1] ?? '';
    const list = /^skills:\n((?:[ \t]+- .+\n)+)/m.exec(header)?.[1] ?? '';
    for (const [, reference] of list.matchAll(/- (.+)/g)) {
      const [plugin, skill] = reference.includes(':') ? reference.split(':') : [name, reference];
      if (!available.has(plugin)) errors.push(`${file}: skill "${reference}" is not from a declared dependency`);
      else if (!existsSync(join('plugins', plugin, 'skills', skill, 'SKILL.md'))) {
        errors.push(`${file}: skill "${reference}" does not exist`);
      }
    }
    if (/^(hooks|mcpServers|permissionMode):/m.test(header)) {
      errors.push(`${file}: Claude Code ignores hooks, mcpServers, and permissionMode in plugin agents`);
    }
  }

  // Full names in the text, such as `research-tools:researcher`, must exist too.
  for (const file of ['agents', 'skills', 'scripts'].flatMap((sub) => files(join(dir, sub)))) {
    const text = readFileSync(file, 'utf8');
    if (/dev-?digest/i.test(text)) errors.push(`${file}: mentions the source project DevDigest`);
    if (/\/(Users|home)\/[A-Za-z][\w.-]*\//.test(text)) errors.push(`${file}: contains a path to a personal home directory`);
    for (const [, plugin, part] of text.matchAll(/(?<![\w/@.-])([a-z][a-z0-9-]+):([a-z][a-z0-9-]+)/g)) {
      const target = byName.get(plugin);
      if (!target) continue;
      if (!existsSync(join(target.dir, 'skills', part, 'SKILL.md')) && !existsSync(join(target.dir, 'agents', `${part}.md`))) {
        errors.push(`${file}: "${plugin}:${part}" does not exist`);
      } else if (!available.has(plugin)) {
        errors.push(`${file}: uses "${plugin}:${part}", but "${plugin}" is not in dependencies`);
      }
    }
  }
}

// Installed plugins cannot share files, so each guard has its own copy of the library.
const copies = catalog.map(({ dir }) => join(dir, 'scripts/guard_lib.py')).filter((path) => existsSync(path));
if (new Set(copies.map((path) => readFileSync(path, 'utf8'))).size > 1) errors.push(`These files must be identical: ${copies.join(', ')}`);

if (errors.length) {
  console.error(errors.map((error) => `Error: ${error}`).join('\n'));
  process.exit(1);
}
console.log(`Checked ${catalog.length} plugins`);
