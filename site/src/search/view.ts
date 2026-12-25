// HTML of the search results. Everything from the index is escaped.
import type { ArtifactType, IndexRecord } from '../catalog/types.ts';
import { installCommand, link } from '../site.ts';
import { t } from '../translations.ts';
import { findFragment } from './search.ts';

const escape = (value: string): string => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

function fragment(record: IndexRecord, query: string): string {
  const found = findFragment(record, query);
  if (!found) return '';
  const text = found.parts.map((part) => (part.match ? `<mark>${escape(part.text)}</mark>` : escape(part.text))).join('');
  return `<p class="fragment">${found.cutBefore ? '…' : ''}${text}${found.cutAfter ? '…' : ''}</p>`;
}

function card(record: IndexRecord, query: string, marketplace: string): string {
  const name = escape(record.name);
  const plugin = escape(record.plugin);
  const url = escape(link(record.url));
  const keywords = record.keywords.slice(0, 3).map((word) => `#${escape(word)}`).join(' ');
  return `<article class="card">
    <div class="head"><span class="badge ${record.type}">${escape(t.types[record.type].one)}</span><span class="small">${escape([record.version && `v${record.version}`, record.updated].filter(Boolean).join(' · '))}</span></div>
    <h2><a href="${url}">${name}</a></h2>
    <p class="desc">${escape(record.description ?? t.common.noDescription)}</p>
    ${fragment(record, query)}
    ${keywords && `<p class="small mono">${keywords}</p>`}
    ${record.type === 'plugin' ? '' : `<p class="small">${escape(t.results.partOf)} <a href="${escape(link(`plugins/${record.plugin}/`))}">${plugin}</a></p>`}
    <footer>
      <button class="btn" type="button" data-copy="${escape(installCommand(record.plugin, marketplace))}" aria-label="${escape(t.results.copyInstallLabel(record.plugin))}">${escape(t.results.copyInstall)}</button>
      <a class="btn primary" href="${url}" aria-label="${escape(t.results.openLabel(record.name))}">${escape(t.results.open)}</a>
    </footer>
  </article>`;
}

export interface ResultsView {
  query: string;
  types: ArtifactType[];
  /** Types that exist in the catalog; the filter offers only these. */
  available: ArtifactType[];
  found: IndexRecord[];
  marketplace: string;
}

export function renderResults({ query, types, available, found, marketplace }: ResultsView): { html: string; status: string } {
  const shown = types.length ? found.filter((record) => types.includes(record.type)) : found;
  const status = t.results.count(shown.length);
  const option = (type: string, label: string, count: number, on: boolean) =>
    `<button type="button" data-type="${type}" aria-pressed="${on}"><span class="dot ${type}"></span>${escape(label)}<span class="small">${count}</span></button>`;
  const filter = [
    option('all', t.results.all, found.length, !types.length),
    ...available.map((type) =>
      option(type, t.types[type].many, found.filter((record) => record.type === type).length, types.includes(type))),
  ].join('');
  const content = shown.length
    ? `<h1>${escape(query ? t.results.foundFor(query) : t.results.browse)}</h1><p class="dim">${escape(status)}</p>
       <div class="grid">${shown.map((record) => card(record, query, marketplace)).join('')}</div>`
    : `<div class="message"><h1>${escape(query ? t.results.nothingFor(query) : t.results.nothing)}</h1>
       <p>${escape(t.results.nothingText)}</p><a class="btn" href="${link('?type=all')}">${escape(t.results.clear)}</a></div>`;
  return { html: `<div class="filter" role="group" aria-label="${escape(t.results.filter)}">${filter}</div><div>${content}</div>`, status };
}
