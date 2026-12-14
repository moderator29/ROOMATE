/**
 * What is on the local raccoon's feet, for his footsteps.
 *
 * Lane 6's footwear model (`feetOf`) answers from his own art and anything
 * worn on the feet; this reads the wardrobe's worn line live, so putting on
 * shoes changes the very next step from a pad to a shoe.
 */

import { useMemo } from 'react';
import { getCharacter, MARKET_ROW, type CharacterId, type StepFootwear } from '@roomate/content';
import { feetOf, weatherOnDay } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { outfitFrom, useThings } from '../state/things.ts';

export function useFeet(characterId: CharacterId | undefined): StepFootwear {
  const items = useThings((s) => s.items);
  const placements = useThings((s) => s.placements);
  return useMemo(() => {
    const own = characterId === undefined ? 'none' : getCharacter(characterId).ownFootwear;
    return feetOf(own, outfitFrom({ items, placements, nextId: 1 }).feet);
  }, [characterId, items, placements]);
}

/** Whether the ground out of doors is wet today: the day's weather is rain. */
export function useWetGround(): boolean {
  const day = useGameStore((s) => s.clock.day);
  return weatherOnDay(MARKET_ROW.seed, day).id === 'rain';
}
