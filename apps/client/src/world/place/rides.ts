/**
 * What is drawn instead of the place he is in: a train, a plane, the coast.
 *
 * Each is a scene of its own that takes the place's canvas away and gives it
 * back, so going in and coming out are both arrivals, with a door to wait at
 * (`PlaceTransition.tsx`). This is the one spot that tells the door about
 * them, whichever of the three stores moved.
 */

import { useCabinRide } from '../../state/cabinRide.ts';
import { useTrainRide } from '../../state/trainRide.ts';
import { useTrip } from '../../state/trip.ts';
import { usePlace, type Aboard } from './placeStore.ts';

/** In the order the game draws them. */
function aboardNow(): Aboard | null {
  const train = useTrainRide.getState().riding;
  if (train !== null) return { kind: 'train', name: train.toName };
  const flight = useCabinRide.getState().riding;
  if (flight !== null) return { kind: 'cabin', name: flight.toName };
  return useTrip.getState().away === null ? null : { kind: 'coast', name: null };
}

/* A page that opens at the coast already has the game's own door before it. */
usePlace.setState({ aboard: aboardNow() });

for (const store of [useTrainRide, useCabinRide, useTrip])
  store.subscribe(() => {
    usePlace.getState().board(aboardNow());
  });

/**
 * A ride that will not load is left out: he paid to get there, so he gets
 * there. False when he is on no ride.
 */
export function skipRide(): boolean {
  const kind = usePlace.getState().aboard?.kind;
  if (kind === 'train') useTrainRide.getState().skip();
  else if (kind === 'cabin') useCabinRide.getState().land();
  else return false;
  return true;
}
