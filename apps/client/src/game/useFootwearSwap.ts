/**
 * The slippers change, wired to the running action and the wardrobe.
 * The stages are `footwearSwap.ts`; this reads where the action is and,
 * once it has gone past the point the slippers are on, makes the change
 * real when it ends, so a change abandoned while bent over leaves the
 * shoes on.
 */

import { useEffect, useMemo, useRef } from 'react';
import { FOOTWEAR_SWAP, type Outfit } from '@roomate/content';
import { useThings } from '../state/things.ts';
import { useGameStore } from './store.ts';
import { slippersToWear, swapStage, swappedOutfit } from './footwearSwap.ts';

export function useFootwearSwap(outfit: Outfit): Outfit {
  const items = useThings((s) => s.items);
  const putOn = useThings((s) => s.putOn);
  const changing = useGameStore((s) =>
    s.action?.interactionId === FOOTWEAR_SWAP.interactionId ? s.action.progress : null,
  );
  const pair = useMemo(
    () => slippersToWear(items.filter((line) => line.place !== 'worn')),
    [items],
  );
  const reached = useRef(0);

  useEffect(() => {
    if (changing !== null) {
      reached.current = Math.max(reached.current, changing);
      return;
    }
    const done = reached.current >= FOOTWEAR_SWAP.slippersOn;
    reached.current = 0;
    if (done && pair !== undefined) putOn(pair.id);
  }, [changing, pair, putOn]);

  if (changing === null || pair === undefined) return outfit;
  return swappedOutfit(outfit, swapStage(changing), pair.itemId);
}
