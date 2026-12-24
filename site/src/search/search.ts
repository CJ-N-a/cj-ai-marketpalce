// Keyword search over the index. Runs in the browser; the query is not sent anywhere.
import type { IndexRecord } from '../catalog/types.ts';

const STOP_WORDS = new Set(
  ('a an and are can do for find from help how i in is it me my need of on or please show some '
    + 'that the to want we what which with you').split(' '),
);
const WEIGHTS = { name: 10, keywords: 5, description: 4, plugin: 2, type: 1, body: 1 } as const;
type Field = keyof typeof WEIGHTS;
const FIELDS = Object.entries(WEIGHTS) as [Field, number][];

const MIN_TYPO_LENGTH = 5;

const words = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** True when one letter is missing, extra, wrong or swapped with its neighbor. */
function hasOneTypo(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  const x = a.slice(start);
  const y = b.slice(start);
  return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1)
    || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

function matchQuality(term: string, word: string): number {
  if (word === term) return 1;
  if (word.startsWith(term)) return 0.7;
  return term.length >= MIN_TYPO_LENGTH && hasOneTypo(term, word) ? 0.5 : 0;
}

function queryTerms(query: string): string[] {
  const all = words(query);
  const useful = all.filter((word) => !STOP_WORDS.has(word));
  return [...new Set(useful.length ? useful : all)];
}

export type Search = (query: string) => IndexRecord[];

export function createSearch(records: IndexRecord[]): Search {
  const byName = (a: IndexRecord, b: IndexRecord) => a.name.localeCompare(b.name);
  const indexed = records.map((record) => ({
    record,
    fields: FIELDS.map(([field, weight]) =>
      ({ weight, words: new Set(words([record[field] ?? ''].flat().join(' '))) })),
  }));

  return (query) => {
    const terms = queryTerms(query);
    if (!terms.length) {
      return records.toSorted((a, b) => Number(b.type === 'plugin') - Number(a.type === 'plugin') || byName(a, b));
    }
    return indexed
      .map(({ record, fields }) => {
        const scores = terms.map((term) => fields.reduce((sum, field) => {
          let best = 0;
          for (const word of field.words) best = Math.max(best, matchQuality(term, word));
          return sum + field.weight * best;
        }, 0));
        return {
          record,
          matched: scores.filter((score) => score > 0).length,
          score: scores.reduce((a, b) => a + b, 0),
        };
      })
      .filter((hit) => hit.matched > 0)
      .sort((a, b) => b.matched - a.matched || b.score - a.score || byName(a.record, b.record))
      .map((hit) => hit.record);
  };
}

export interface Fragment {
  parts: { text: string; match: boolean }[];
  cutBefore: boolean;
  cutAfter: boolean;
}

/** The piece of the body that matched, or null when the card already shows a match. */
export function findFragment(record: IndexRecord, query: string): Fragment | null {
  const terms = queryTerms(query);
  const matches = (text: string) => words(text).some((word) => terms.some((term) => matchQuality(term, word) > 0));
  const visible = [record.name, record.description, record.plugin, record.type, ...record.keywords].join(' ');
  if (!terms.length || matches(visible)) return null;
  const line = record.body.split('\n').find(matches);
  if (!line) return null;
  const parts = line.split(/([\p{L}\p{N}]+)/u);
  const from = Math.max(0, parts.findIndex(matches) - 14);
  const to = from + 30;
  return {
    parts: parts.slice(from, to).map((text) => ({ text, match: matches(text) })),
    cutBefore: from > 0,
    cutAfter: to < parts.length,
  };
}
