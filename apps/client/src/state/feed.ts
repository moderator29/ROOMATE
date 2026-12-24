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
/** Lives so many sim minutes at once: his needs, the house and the hour. */
type Passer = (minutes: number) => void;

let running: { readonly eat: Eater; readonly pass: Passer } | null = null;

/** The flat has started, and will keep what he is fed. Call what comes back when it stops. */
export function eatsInFlat(eat: Eater, pass: Passer): () => void {
  const flat = { eat, pass };
  running = flat;
  return () => {
    if (running === flat) running = null;
  };
}

/** Minutes that went by at once for whoever is in the running flat: a journey's. */
export function passInFlat(minutes: number): void {
  running?.pass(minutes);
}

/** Whether a flat is on screen, living the day by itself. */
export const flatRunning = (): boolean => running !== null;

export function feed(deltas: Deltas): void {
  if (Object.keys(deltas).length === 0) return;
  if (running !== null) {
    running.eat(deltas);
    return;
  }
  const store = useGameStore.getState();
  store.patch({ needs: applyNeedDeltas(store.needs, deltas) });
}
