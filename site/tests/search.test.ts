import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { readCatalog, type IndexRecord } from '../src/catalog/index.ts';
import { createSearch, findFragment } from '../src/search/search.ts';
import { renderResults } from '../src/search/view.ts';

const root = fileURLToPath(new URL('fixtures', import.meta.url));
const { records } = readCatalog(root, { updatedDate: () => '2026-12-20' });
const search = createSearch(records);
const names = (query: string) => search(query).map((record) => record.name);

describe('search', () => {
  test('understands a sentence', () => {
    expect(names('I need a skill for code review')[0]).toBe('code-review');
  });

  test.each(['review', 'reveiw', 'reviw', 'REVIEW!'])('finds code-review by "%s"', (query) => {
    expect(names(query).slice(0, 3)).toContain('code-review');
  });

  test('finds every artifact by its name', () => {
    for (const record of records) expect(names(record.name).slice(0, 3)).toContain(record.name);
  });

  test('returns nothing for an unknown word and everything for an empty query', () => {
    expect(names('zzzz')).toEqual([]);
    expect(search('')).toHaveLength(records.length);
    expect(search('')[0]?.type).toBe('plugin');
  });

  test('is fast enough to run while typing', () => {
    const text = Array.from({ length: 400 }, (_, index) => `word${index}`).join(' ');
    const many = Array.from({ length: 500 }, (_, index) => ({ ...records[index % records.length]!, body: text }));
    const searchMany = createSearch(many);
    const start = performance.now();
    searchMany('I need a skill for code review');
    expect(performance.now() - start).toBeLessThan(100);
  });
});

test('a match found only in the body is shown as a fragment', () => {
  const record = records.find((item) => item.name === 'explain-query')!;
  expect(findFragment(record, 'expensive')?.parts.find((part) => part.match)?.text).toBe('expensive');
  expect(findFragment(record, 'slow')).toBeNull();
});

test('the filter offers only types that exist in the catalog', () => {
  const { html } = renderResults({ query: '', types: [], available: ['plugin'], found: records, marketplace: 'x' });
  expect(html).toContain('data-type="plugin"');
  expect(html).not.toContain('data-type="mcp"');
});

test('results escape text from plugins and from the query', () => {
  const evil = '<img src=x onerror=alert(1)>';
  const record: IndexRecord = { ...records[0]!, name: evil, description: evil, keywords: [evil], body: evil };
  const { html } = renderResults({ query: evil, types: [], available: ['plugin'], found: [record], marketplace: 'x' });
  expect(html).not.toContain('<img');
});
