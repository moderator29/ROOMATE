/**
 * Feeding him, wherever he is standing when he eats.
 *
 * A flat that is running keeps his needs itself: it writes them to the store
 * many times a second and never reads them back, so a meal put only in the
 * store is gone before he has swallowed. The running flat therefore says
 * here that it is running, and is told. With no flat running the store is
 * the only record there is, and the next flat starts from it.
 *
 * It does not decide whether he paid. Call it once, when an order settles.
 */

import type { NeedKey } from '@roomate/content';
import { applyNeedDeltas } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';

type Deltas = Readonly<Partial<Record<NeedKey, number>>>;
type Eater = (deltas: Deltas) => void;

let running: Eater | null = null;

/** The flat has started, and will keep what he is fed. Call what comes back when it stops. */
export function eatsInFlat(eat: Eater): () => void {
  running = eat;
  return () => {
    if (running === eat) running = null;
  };
}

/** Whether a flat is on screen, living the day by itself. */
export const flatRunning = (): boolean => running !== null;

export function feed(deltas: Deltas): void {
  if (Object.keys(deltas).length === 0) return;
  if (running !== null) {
    running(deltas);
    return;
  }
  const store = useGameStore.getState();
  store.patch({ needs: applyNeedDeltas(store.needs, deltas) });
}
