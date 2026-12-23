/**
 * Puts the bodies of the flat on their way, beside the code that will draw
 * them and not after it (`game/bodiesToBring.ts`).
 */

import { HOME_UNIT } from '@roomate/content';
import { bodiesToBring } from '../game/bodiesToBring.ts';
import { preloadModel } from '../perf/preloadModel.ts';
import { useProfile } from '../state/profile.ts';
import { usePlace } from '../world/place/placeStore.ts';

/** The files, his own first; nothing but his own when his session opens somewhere else. */
export function bodiesAhead(): readonly string[] {
  const { place, landing } = usePlace.getState();
  const bodies = bodiesToBring(useProfile.getState().characterId, landing);
  return place === HOME_UNIT ? bodies : bodies.slice(0, 1);
}

/** Asks for them now: he has pressed Play. */
export function askForBodies(): void {
  bodiesAhead().forEach(preloadModel);
}
