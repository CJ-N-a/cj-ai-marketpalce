import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';

export type Json = Record<string, unknown>;

/** Stops the build. The message always starts with the file to fix. */
export class CatalogError extends Error {
  constructor(file: string, problem: string) {
    super(`${file}: ${problem}`);
    this.name = 'CatalogError';
  }
}

export const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const asString = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

export const asStrings = (value: unknown): string[] =>
  Array.isArray(value) ? value.map(asString).filter((item) => item !== null) : [];

/** Reads files by paths relative to the repository root, always with `/`. */
export class Repo {
  readonly root: string;

  constructor(root: string) {
    this.root = root;
  }

  exists(path: string): boolean {
    return existsSync(join(this.root, path));
  }

  text(path: string): string {
    try {
      return readFileSync(join(this.root, path), 'utf8');
    } catch (error) {
      throw new CatalogError(path, `cannot be read (${(error as Error).message})`);
    }
  }

  json(path: string): Json {
    const text = this.text(path);
    let value: unknown;
    try {
      value = JSON.parse(text);
    } catch (error) {
      throw new CatalogError(path, `invalid JSON (${(error as Error).message})`);
    }
    if (!isObject(value)) throw new CatalogError(path, 'must contain a JSON object');
    return value;
  }

  markdown(path: string): { data: Json; content: string } {
    const text = this.text(path).replace(/^\uFEFF/, '');
    if (!/^---[ \t]*\r?\n/.test(text)) return { data: {}, content: text };
    const match = /^---[ \t]*\r?\n([\s\S]*?)(?:^|\r?\n)---[ \t]*(?:\r?\n|$)/.exec(text);
    if (!match) throw new CatalogError(path, 'frontmatter is not closed with ---');
    let data: unknown;
    try {
      data = parseYaml(match[1] ?? '') ?? {};
    } catch (error) {
      throw new CatalogError(path, `invalid frontmatter (${(error as Error).message})`);
    }
    if (!isObject(data)) throw new CatalogError(path, 'frontmatter must be a set of fields');
    return { data, content: text.slice(match[0].length) };
  }

  /** Names in a directory, sorted; empty when it does not exist. */
  list(path: string, kind: 'file' | 'directory'): string[] {
    if (!this.exists(path)) return [];
    return readdirSync(join(this.root, path), { withFileTypes: true })
      .filter((item) => !item.name.startsWith('.'))
      .filter((item) => (kind === 'file' ? item.isFile() : item.isDirectory()))
      .map((item) => item.name)
      .sort();
  }

  /** Every file below a directory, as repository paths. */
  walk(path: string): string[] {
    return [
      ...this.list(path, 'file').map((name) => `${path}/${name}`),
      ...this.list(path, 'directory').flatMap((name) => this.walk(`${path}/${name}`)),
    ];
  }
}
