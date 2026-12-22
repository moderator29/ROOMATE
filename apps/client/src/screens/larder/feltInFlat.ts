/**
 * What the kitchen did to a raccoon, told to the flat he is standing in.
 *
 * Opened at the cooker, the Larder sits over a flat that is still running,
 * and that flat keeps his needs itself: it writes them to the store and never
 * reads them back. So a meal eaten here moved the meter on this screen and
 * was forgotten when the cupboards closed. The flat is told the change, the
 * way a night in a hotel is, and keeps it.
 *
 * With no flat behind the screen there is nobody to tell: the next flat
 * starts from the store.
 */

import { NEED_KEYS, type NeedKey } from '@roomate/content';
import { useGameStore } from '../../game/store.ts';
import type { GameApi } from '../../game/types.ts';

export function feltInFlat<T>(game: Pick<GameApi, 'awayNeeds'> | null, act: () => T): T {
  const before = useGameStore.getState().needs;
  const done = act();
  const after = useGameStore.getState().needs;
  if (game === null || after === before) return done;
  const deltas: Partial<Record<NeedKey, number>> = {};
  for (const key of NEED_KEYS) {
    const change = after[key] - before[key];
    if (change !== 0) deltas[key] = change;
  }
  game.awayNeeds(deltas);
  return done;
}
