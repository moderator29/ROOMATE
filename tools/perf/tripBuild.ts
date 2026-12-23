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

/* `TRIP_CLIENT` builds another checkout's client, to put two versions side by side with one tool. */
const CLIENT = process.env['TRIP_CLIENT'] ?? join(import.meta.dirname, '../../apps/client');

const WAY_IN = `
import { COAST_ARRIVAL, SECOND_CITY, FLAT_3B as tripFlat, SEED_DISTRICT as tripStreet, SEED_PLACES as tripPlaces } from '@roomate/content';
import { findPath as tripPath, navGridFor as tripGrid } from '@roomate/sim';
import { useWorldLoad as tripLoad } from '../../perf/worldLoad.ts';
import { cameraView as tripView, playerBody as tripBody } from '../../scene/cameraView.ts';
import { _roots as tripRoots } from '@react-three/fiber';
window.__trip = { usePlace, load: tripLoad, street: tripStreet, view: tripView, body: tripBody,
  route: (from, to) => tripPath(tripGrid(tripFlat), from, to),
  /* The canvas he is looking at: a place may have one of its own, and the last one goes a moment later. */
  canvas: () => { const all = [...tripRoots.entries()].filter(([canvas]) => canvas.isConnected); return all.at(-1)?.[1].store.getState() ?? null; },
  /* The two that are ridden to and not walked into. */
  ride: async (where) => {
    if (where === 'train') return (await import('../../state/trainRide.ts')).useTrainRide.setState({ riding: { fromName: 'Market Row', toName: 'Tower Quay', label: 'Metro', cruiseSeconds: 40 }, seconds: 0 });
    const { useTrip } = await import('../../state/trip.ts');
    usePlace.getState().placeAt(SECOND_CITY, COAST_ARRIVAL);
    useTrip.setState({ away: 'gull-point' });
  },
  arrival: (id) => tripPlaces.find((one) => one.id === id)?.arrival ?? { x: 0, z: 0, facing: 0 } };`;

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
          transform: (code: string, id: string) =>
            id.endsWith('/world/place/placeStore.ts') ? `${code}\n${WAY_IN}` : null,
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
