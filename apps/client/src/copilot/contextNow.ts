/**
 * Reads the game's own stores for Nosy, at the moment it is asked.
 *
 * Not a subscription: the clock ticks many times a second and Nosy only
 * needs it when a question is asked, a chip is drawn or a hint is checked.
 */

import { useGameStore } from '../game/store.ts';
import { workStanding } from '../screens/work/workStore.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { buildContext, type NosyFacts } from './context.ts';
import { useNosySettings } from './settings.ts';
import type { CopilotContext } from '@roomate/sim';

function factsNow(): NosyFacts {
  const game = useGameStore.getState();
  return {
    clock: game.clock,
    placeId: usePlace.getState().place,
    household: game.household,
    work: workStanding(),
  };
}

/** The context the player's switches allow, right now. */
export function nosyContextNow(): CopilotContext {
  const settings = useNosySettings.getState();
  return buildContext(factsNow(), {
    where: settings.where,
    money: settings.money,
    work: settings.work,
  });
}
