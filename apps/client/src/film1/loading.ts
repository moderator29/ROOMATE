/**
 * Whether film 1's current set is still loading: the shared loaders'
 * count (`film3/loading.ts`, the same `DefaultLoadingManager` hooks), and
 * any wait a set registers while it is mounted, such as a cast whose
 * models are not in yet.
 */

import { filmBusy as loadersBusy } from '../film3/loading.ts';

const waits = new Set<() => boolean>();

/** Registers a check that is true while the set is not ready; returns its removal. */
export function waitFor(notReady: () => boolean): () => void {
  waits.add(notReady);
  return () => {
    waits.delete(notReady);
  };
}

export function filmBusy(): boolean {
  if (loadersBusy()) return true;
  for (const wait of waits) if (wait()) return true;
  return false;
}
