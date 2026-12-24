import { parseMarkdown, toText } from './markdown.ts';
import type { ChangelogEntry } from './types.ts';

const isDate = (text: string): boolean => {
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
};

/** Reads `## <name>, <YYYY-MM-DD>` headings and the lists under them, newest first. */
export function parseChangelog(file: string, markdown: string, warnings: string[]): ChangelogEntry[] {
  const entries: ChangelogEntry[] = [];
  let current: ChangelogEntry | null = null;
  for (const node of parseMarkdown(markdown).children) {
    if (node.type === 'heading' && node.depth <= 2) {
      current = null;
      if (node.depth === 1) continue;
      const heading = toText(node).trim();
      const match = /^(.+?),\s*(\d{4}-\d{2}-\d{2})$/.exec(heading);
      if (match?.[1] && match[2] && isDate(match[2])) {
        current = { name: match[1], date: match[2], items: [] };
        entries.push(current);
      } else {
        warnings.push(`${file}: skipped "${heading}"; expected "<name>, <YYYY-MM-DD>"`);
      }
    } else if (node.type === 'list' && current) {
      current.items.push(...node.children.map((item) => toText(item).trim()));
    }
  }
  return entries.sort((a, b) => b.date.localeCompare(a.date));
}
