import { describe, expect, test } from 'vitest';
import { renderMarkdown, resolveLink } from '../src/catalog/html.ts';

const FILE = 'plugins/x/README.md';
const BLOB = 'https://github.com/CJ-N-a/cj-ai-marketpalce/blob/main';

describe('links', () => {
  test.each([
    ['scripts/run.sh', `${BLOB}/plugins/x/scripts/run.sh`],
    ['../y/README.md#use', `${BLOB}/plugins/y/README.md#use`],
    ['/CHANGELOG.md', `${BLOB}/CHANGELOG.md`],
    ['#setup', `${BLOB}/plugins/x/README.md#setup`],
    ['../../../../outside', `${BLOB}/outside`],
    ['https://example.com/a', 'https://example.com/a'],
  ])('%s', (url, expected) => expect(resolveLink(url, FILE)).toBe(expected));
});

describe('rendering', () => {
  const render = (markdown: string) => renderMarkdown(markdown, FILE);

  test('drops raw HTML and unsafe links', () => {
    const html = render('<script>alert(1)</script>\n\n[a](javascript:alert(1)) <b onclick="x()">b</b>');
    expect(html).not.toMatch(/script|onclick/);
  });

  test('turns images into links', () => {
    const html = render('![Diagram](a.png) [![Badge](https://example.com/b.svg)](https://example.com) ![Ref][r]\n\n[r]: c.png');
    expect(html).not.toContain('<img');
    expect(html).toContain(`<a href="${BLOB}/plugins/x/a.png">Diagram</a>`);
    expect(html).toContain('<a href="https://example.com">Badge</a>');
    expect(html).toContain(`<a href="${BLOB}/plugins/x/c.png">Ref</a>`);
  });

  test('puts headings below the headings of the page', () => {
    expect(render('# Title')).toBe('<h3>Title</h3>');
  });
});
