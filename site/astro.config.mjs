import { defineConfig } from 'astro/config';
import { CATALOG_ROOT } from './src/catalog/root.ts';
import { watchCatalog } from './src/catalog/watch.ts';
import { BASE, ORIGIN } from './src/site.ts';

export default defineConfig({
  site: ORIGIN,
  // GitHub Pages serves a project site from a folder named after the repository.
  base: BASE,
  trailingSlash: 'always',
  integrations: [watchCatalog(CATALOG_ROOT)],
  // Astro's own toolbar would cover the page during development.
  devToolbar: { enabled: false },
});
