/**
 * A build of the client that a script can walk about in, served from this
 * machine. One line is added to it: the game has no way in for a script, and
 * the dev server's own machinery holds things a player's page does not.
 */

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
/* Vite belongs to the client's own package, and the tools borrow it from there. */
import { build, preview } from '../../apps/client/node_modules/vite/dist/node/index.js';

const CLIENT = join(import.meta.dirname, '../../apps/client');

const WAY_IN = `
import { SEED_DISTRICT as tripStreet } from '@roomate/content';
import { useWorldLoad as tripLoad } from '../../perf/worldLoad.ts';
window.__trip = { usePlace, load: tripLoad, street: tripStreet };`;

/** `?hold=1` keeps everybody where they are, so two pictures are of one street. */
const CROWD_RUNS = 'frozen = false,';
const CROWD_HELD = `frozen = window.location.search.includes('hold=1'),`;

export interface Served {
  readonly url: string;
  readonly close: () => Promise<void>;
}

/**
 * @param kept A folder to use what was built there before, or to build into with `onlyBuild`.
 * @param onlyBuild Build and leave: the build is heavy and the browser run holds a lock.
 */
export async function tripBuild(kept: string | undefined, onlyBuild: boolean): Promise<Served> {
  const out = kept ?? mkdtempSync(join(tmpdir(), 'roomate-trips-'));
  if (kept === undefined || onlyBuild) {
    await build({
      root: CLIENT,
      logLevel: 'error',
      /* Names are kept, so a reading can say which component it is about. */
      build: { outDir: out, emptyOutDir: true, sourcemap: false, minify: false },
      plugins: [
        {
          name: 'trip-way-in',
          enforce: 'pre',
          transform: (code: string, id: string) => {
            if (id.endsWith('/world/place/placeStore.ts')) return `${code}\n${WAY_IN}`;
            if (!id.endsWith('/world/life/CityLife.tsx')) return null;
            if (!code.includes(CROWD_RUNS))
              throw new Error('CityLife no longer says how it is held.');
            return code.replace(CROWD_RUNS, CROWD_HELD);
          },
        },
      ],
    });
  }
  if (onlyBuild) process.exit(0);
  const server = await preview({
    root: CLIENT,
    logLevel: 'error',
    build: { outDir: out },
    /* Port 0: whichever is free, so a run never lands on somebody else's server. */
    preview: { port: 0 },
  });
  return {
    url: server.resolvedUrls?.local[0] ?? '',
    close: async () => {
      await server.close();
      if (kept === undefined) rmSync(out, { recursive: true, force: true });
    },
  };
}
