// The search on the home page. The address (?q=…&type=…) holds the whole state.
import type { ArtifactType, IndexRecord } from '../catalog/types.ts';
import { createSearch, type Search } from '../search/search.ts';
import { renderResults } from '../search/view.ts';
import { link, TYPE_NAMES } from '../site.ts';
import { t } from '../translations.ts';

const TYPING_DELAY = 120;
const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const headerInput = element<HTMLInputElement>('q');
const heroInput = element<HTMLInputElement>('hero-q');
const results = element('results');
const live = element('live');
const welcomeTitle = document.title;

let index: { marketplace: string; available: ArtifactType[]; search: Search } | null = null;
let failed = false;
let timer: number | undefined;

function readAddress() {
  const params = new URLSearchParams(location.search);
  const requested = (params.get('type') ?? '').split(',');
  return {
    query: params.get('q')?.trim() ?? '',
    types: TYPE_NAMES.filter((type) => requested.includes(type)),
    active: params.has('q') || params.has('type'),
  };
}

function address(query: string, types: ArtifactType[]): string {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  if (types.length || !query.trim()) params.set('type', types.join(',') || 'all');
  return link(`?${params}`);
}

function render(): void {
  const { query, types, active } = readAddress();
  document.documentElement.dataset.view = active ? 'results' : 'welcome';
  document.title = active ? `${query || t.results.pageTitle} · ${t.siteName}` : welcomeTitle;
  if (!active) return;
  if (!index) {
    results.innerHTML = `<p class="dim">${failed ? t.results.failed : t.results.loading}</p>`;
    return;
  }
  const { html, status } = renderResults({
    query, types, available: index.available, found: index.search(query), marketplace: index.marketplace,
  });
  results.innerHTML = html;
  live.textContent = status;
}

function renderFromAddress(): void {
  headerInput.value = readAddress().query;
  render();
}

heroInput?.addEventListener('input', () => {
  if (!heroInput.value.trim()) return;
  // Results replace the welcome screen, so typing continues in the header field.
  history.pushState(null, '', address(heroInput.value, []));
  headerInput.value = heroInput.value;
  heroInput.value = '';
  render();
  headerInput.focus();
});

const applyHeader = () => {
  window.clearTimeout(timer);
  history.replaceState(null, '', address(headerInput.value, readAddress().types));
  render();
};
headerInput.addEventListener('input', () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(applyHeader, TYPING_DELAY);
});
headerInput.form!.addEventListener('submit', (event) => {
  event.preventDefault();
  applyHeader();
});
heroInput?.form!.addEventListener('submit', (event) => event.preventDefault());

results.addEventListener('click', (event) => {
  const type = (event.target as Element).closest<HTMLElement>('[data-type]')?.dataset.type;
  if (!type) return;
  const { types } = readAddress();
  const next = TYPE_NAMES.filter((name) => type !== 'all' && types.includes(name) !== (name === type));
  window.clearTimeout(timer);
  history.replaceState(null, '', address(headerInput.value, next));
  render();
  results.querySelector<HTMLElement>(`[data-type="${type}"]`)?.focus();
});
window.addEventListener('popstate', renderFromAddress);

renderFromAddress();
try {
  const response = await fetch(link('index.json'));
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = (await response.json()) as { marketplace: string; records: IndexRecord[] };
  index = {
    marketplace: data.marketplace,
    available: TYPE_NAMES.filter((type) => data.records.some((record) => record.type === type)),
    search: createSearch(data.records),
  };
} catch (error) {
  failed = true;
  console.error('Search index:', error);
}
render();
