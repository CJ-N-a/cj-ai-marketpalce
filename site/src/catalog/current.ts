import { readCatalog } from './index.ts';
import { CATALOG_ROOT } from './root.ts';

/** The catalog being built. */
export const catalog = readCatalog(CATALOG_ROOT);

for (const warning of catalog.warnings) console.warn(`Warning: ${warning}`);
