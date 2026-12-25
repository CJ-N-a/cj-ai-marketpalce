import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { readCatalog } from '../src/catalog/index.ts';
import { renderResults } from '../src/search/view.ts';

const root = fileURLToPath(new URL('fixtures', import.meta.url));
const { records } = readCatalog(root, { updatedDate: () => '2026-12-20' });
const card = (id: string) => renderResults({
  query: '', types: [], available: [], marketplace: 'x', found: records.filter((record) => record.id === id),
}).html;

test('a card shows the version next to the date', () => {
  expect(card('quality-tools')).toContain('v2.3.1 · 2026-12-20');
});

test('a card without a version shows only the date', () => {
  expect(card('docs-writer')).toContain('<span class="small">2026-12-20</span>');
});
