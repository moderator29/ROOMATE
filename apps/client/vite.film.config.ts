import { fileURLToPath } from 'node:url';
import { defineConfig, mergeConfig } from 'vite';
import base from './vite.config.ts';

/**
 * A frozen build of the film pages, for the renderer only.
 *
 * A film set takes an hour to capture in chunks. On the dev server an edit
 * half way through reloads the page and puts two versions of the game in one
 * set. `tools/film/freeze.sh` builds this instead: the code is fixed until
 * the next freeze, and the page loads without compiling. The developer
 * switches in the query (`weather=`, `at=`, `film=`) stay on, as on the dev
 * server. It is never deployed.
 */
const pages = [
  'film1',
  'film1takes',
  'meet',
  'film2-card',
  'film3',
  'index',
  'rail',
  'nightlife',
  'lift',
  'mall',
  'airport',
  'cabin',
  'car',
  'coast',
  'districts',
  'homes',
  'activity',
  'sea',
  'nav',
  'vehicles',
  'architecture',
  'stills',
];

export default mergeConfig(
  base,
  defineConfig({
    define: { 'import.meta.env.DEV': 'true', 'import.meta.env.PROD': 'false' },
    build: {
      copyPublicDir: false,
      sourcemap: false,
      emptyOutDir: true,
      chunkSizeWarningLimit: 10_000,
      rollupOptions: {
        input: Object.fromEntries(
          pages.map((page) => [page, fileURLToPath(new URL(`./${page}.html`, import.meta.url))]),
        ),
      },
    },
  }),
);
