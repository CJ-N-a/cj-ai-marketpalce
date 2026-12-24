// Prints the catalog as JSON: npm run --silent catalog [-- <repository root>]
import { fileURLToPath } from 'node:url';
import { CatalogError, readCatalog } from './index.ts';

try {
  const root = process.argv[2] ?? fileURLToPath(new URL('../../..', import.meta.url));
  const catalog = readCatalog(root);
  for (const warning of catalog.warnings) console.error(`Warning: ${warning}`);
  console.log(JSON.stringify(catalog, null, 2));
} catch (error) {
  if (!(error instanceof CatalogError)) throw error;
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
}
