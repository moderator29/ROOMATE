/**
 * Whether he is between two places, and nothing about his day moves.
 *
 * A journey costs the minutes it promised and no others. They are spent when
 * it lands, so while it plays, and until the door at the far end opens, the
 * room's own clock stands still. Both answers come off the stores each time
 * they are asked: a journey that is over, or a place that is given up, holds
 * nothing.
 */

import { useKerb } from '../screens/transit/useKerb.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { useTravel } from './travelStore.ts';

/** Put down somewhere by a journey, and its door still shut. */
export const doorStillShut = (): boolean => usePlace.getState().placing;

/** In a car he called at the kerb, or waiting for it: from agreeing to it until he is there. */
const riding = (): boolean => {
  const { ride } = useKerb.getState();
  return ride !== null && ride.phase !== 'arrived';
};

export const onTheWay = (): boolean =>
  useTravel.getState().journey?.phase === 'travelling' || riding();
