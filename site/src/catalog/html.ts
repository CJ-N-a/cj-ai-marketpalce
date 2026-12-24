import { posix } from 'node:path';
import { sanitize } from 'hast-util-sanitize';
import { toHtml } from 'hast-util-to-html';
import { toHast } from 'mdast-util-to-hast';
import { visit } from 'unist-util-visit';
import { sourceLink } from '../site.ts';
import { parseMarkdown } from './markdown.ts';

/** Points a link at GitHub unless it already has a full address. `file` is the Markdown file. */
export function resolveLink(url: string, file: string): string {
  if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) return url;
  const [, path = '', suffix = ''] = /^([^?#]*)(.*)$/s.exec(url) ?? [];
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    // Not percent-encoded; use the path as written.
  }
  const target = path ? posix.join('/', path.startsWith('/') ? '' : posix.dirname(file), decoded) : `/${file}`;
  return sourceLink(target.slice(1)) + suffix;
}

/** Renders Markdown from a plugin. Raw HTML is dropped and unsafe link schemes are removed. */
export function renderMarkdown(markdown: string, file: string): string {
  const tree = parseMarkdown(markdown);
  visit(tree, (node, index, parent) => {
    if (node.type === 'link' || node.type === 'definition') node.url = resolveLink(node.url, file);
    // The page already has its own h1 and h2.
    if (node.type === 'heading') node.depth = Math.min(node.depth + 2, 6) as typeof node.depth;
    // Images may be on other servers, so show a link instead of loading them.
    if ((node.type === 'image' || node.type === 'imageReference') && parent && index !== undefined) {
      const text = { type: 'text' as const, value: node.alt || 'Image' };
      const insideLink = parent.type === 'link' || parent.type === 'linkReference';
      if (insideLink) parent.children[index] = text;
      else if (node.type === 'image') {
        parent.children[index] = { type: 'link', url: resolveLink(node.url, file), children: [text] };
      } else {
        parent.children[index] = { ...node, type: 'linkReference', children: [text] };
      }
    }
  });
  return toHtml(sanitize(toHast(tree)));
}

