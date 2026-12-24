import { resolve, sep } from 'node:path';
import type { AstroIntegration } from 'astro';

/** Local server only: rereads the catalog and reloads the page when marketplace files change. */
export function watchCatalog(root: string): AstroIntegration {
  const paths = ['plugins', '.claude-plugin', 'CHANGELOG.md'].map((path) => resolve(root, path));
  const isCatalogFile = (file: string) =>
    paths.some((path) => resolve(file) === path || resolve(file).startsWith(path + sep));
  return {
    name: 'watch-catalog',
    hooks: {
      'astro:server:setup': ({ server }) => {
        let timer: NodeJS.Timeout | undefined;
        server.watcher.add(paths);
        server.watcher.on('all', (_event, file) => {
          if (!isCatalogFile(file)) return;
          // One save or a branch switch can touch many files.
          clearTimeout(timer);
          timer = setTimeout(() => {
            for (const environment of Object.values(server.environments)) {
              environment.moduleGraph.invalidateAll();
              environment.hot.send({ type: 'full-reload' });
            }
          }, 100);
        });
      },
    },
  };
}
