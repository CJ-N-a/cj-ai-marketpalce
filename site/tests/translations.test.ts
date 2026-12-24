// Interface texts belong in src/translations.ts, not in components, pages, or browser scripts.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const SRC = fileURLToPath(new URL('../src', import.meta.url));

/** Texts between tags, in visible attributes, and in string literals that start like a sentence. */
function hardcodedTexts(source: string): string[] {
  const code = source
    .replace(/<script is:inline>[\s\S]*?<\/script>/g, '')
    .replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$|^import .*$|^.*console\..*$/gm, '');
  const template = code.replace(/^---\n[\s\S]*?\n---\n/, '');
  return [
    ...template.matchAll(/(?<![=\s])>([^<>{}`;=()]*\p{L}{2,}[^<>{}`;=()]*)(?=[<{$])/gu),
    ...template.matchAll(/\}([^<>{}`;=()]*\p{L}{2,}[^<>{}`;=()]*)(?=<\/)/gu),
    ...template.matchAll(/\s(?:aria-label|placeholder|title|alt)="([^"$]*\p{L}[^"$]*)"/gu),
    // Not after `=`: those are attributes, found by the rule above.
    ...code.matchAll(/(?<!=)['"`](\p{Lu}\p{Ll}+(?:[ ….:!?][^'"`]*)?)['"`]/gu),
  ].map((match) => match[1]!.trim());
}

const files = ['components', 'pages', 'scripts', 'search'].flatMap((dir) =>
  readdirSync(join(SRC, dir), { recursive: true, encoding: 'utf8' })
    .filter((name) => /\.(astro|ts)$/.test(name))
    .map((name) => join(dir, name)));

test('the check finds a hardcoded text', () => {
  expect(hardcodedTexts('<h2>Installation</h2>')).toEqual(['Installation']);
  expect(hardcodedTexts('<span>Updated {date}</span>')).toEqual(['Updated']);
  expect(hardcodedTexts('<span>{count} artifacts</span>')).toEqual(['artifacts']);
  expect(hardcodedTexts('<input placeholder="Search" />')).toEqual(['Search']);
  expect(hardcodedTexts("<p>{text ?? 'No description'}</p>")).toEqual(['No description']);
  expect(hardcodedTexts('<h2>{t.installation.title}</h2>')).toEqual([]);
});

test.each(files)('%s has no hardcoded texts', (file) => {
  expect(hardcodedTexts(readFileSync(join(SRC, file), 'utf8'))).toEqual([]);
});
