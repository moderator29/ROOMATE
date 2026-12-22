/**
 * The code of the places outside the flat, and trying again for it.
 *
 * `React.lazy` keeps its first answer for ever. A place whose code FAILED
 * used to throw the whole game onto the "offline" screen; now its door
 * stays shut and offers another try, and trying again makes a new `lazy`,
 * which asks again. A request that HANGS never answers, and a second import
 * joins it, so then trying again is a fresh page that opens at the same
 * door (`platform/comeBack.ts`). A train or a plane that hangs is left out,
 * and he is where he paid to go (`rides.ts`).
 */

import { createElement, lazy, type ComponentType, type FunctionComponent } from 'react';
import { ChunkLoadError } from '../../platform/loadChunk.ts';
import { comeBack } from '../../platform/comeBack.ts';
import { placeComing, useWorldLoad, worldLost, worldPending } from '../../perf/worldLoad.ts';
import { usePlace } from './placeStore.ts';
import { skipRide } from './rides.ts';

/** Called when he tries again, or goes somewhere else: what was lost is asked for anew. */
const forget = new Set<() => void>();

usePlace.subscribe((now, before) => {
  if (
    now.tries === before.tries &&
    now.arrivals === before.arrivals &&
    now.aboard === before.aboard
  )
    return;
  for (const one of forget) one();
  forget.clear();
});

/** One component of a place, fetched when it is first drawn. Draw it inside a `Suspense`. */
export function fetched<P extends object>(
  load: () => Promise<ComponentType<P>>,
): FunctionComponent<P> {
  const ask = (): ComponentType<P> =>
    lazy(async () => {
      try {
        return { default: await load() };
      } catch (error) {
        /* A bug in the place, or a piece lost once he is in: not a matter for the door. */
        if (!(error instanceof ChunkLoadError) || !worldPending()) throw error;
        const givenUp = placeComing();
        forget.add(() => {
          givenUp();
          current = ask();
        });
        worldLost();
        /* Still on its way, as far as React knows: the door says the rest. */
        return new Promise<never>(() => undefined);
      }
    });
  let current = ask();
  return function Fetched(props: P) {
    return createElement(current, props);
  };
}

/**
 * What the button on a stuck door does. A ride that cannot be shown sets him
 * down where he paid to go, whether its code hangs or is lost: after a new
 * version goes out, an open page may never get the old file again.
 */
export function tryAgain(): void {
  const { place, landing, retry } = usePlace.getState();
  if (skipRide()) return;
  if (useWorldLoad.getState().lost) retry();
  else comeBack({ place, landing });
}
