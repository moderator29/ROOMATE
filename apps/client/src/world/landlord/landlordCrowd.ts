/**
 * The Landlord in his own places: at a spot in Keyhole Lettings or at
 * Number 9, when his whereabouts (`sim/landlord/whereabouts.ts`) put him
 * there, and nowhere else. The flat's door is the confrontation's, not this.
 */

import {
  KEYHOLE_DESK_SPOT,
  KEYHOLE_LETTINGS,
  KEYHOLE_PLACE,
  LANDLORD_HOME,
  LANDLORD_HOME_PLACE,
  type InteriorDef,
  type PlaceCrowdDef,
} from '@roomate/content';
import type { LandlordWhereabouts } from '@roomate/sim';

const INTERIORS: Readonly<Record<string, InteriorDef>> = {
  [KEYHOLE_PLACE]: KEYHOLE_LETTINGS,
  [LANDLORD_HOME_PLACE]: LANDLORD_HOME,
};

/** True for the two places he can be found in. */
export function isLandlordPlace(place: string): boolean {
  return place in INTERIORS;
}

/** Who is in one of his places: him, at his spot, or nobody. Null elsewhere. */
export function landlordCrowd(place: string, where: LandlordWhereabouts): PlaceCrowdDef | null {
  const interior = INTERIORS[place];
  if (interior === undefined) return null;
  const empty: PlaceCrowdDef = { interior, posted: [], walkers: [], visitors: [] };
  if ((where.at !== 'home' && where.at !== 'office') || where.place !== place) return empty;
  const spot = interior.objects.find((object) => object.id === where.spot);
  if (spot === undefined) return empty;
  return {
    ...empty,
    posted: [
      {
        id: 'the-landlord',
        model: 'landlord',
        x: spot.x,
        z: spot.z,
        facing: ((spot.rotation % 360) + 360) % 360,
        busy: where.spot === KEYHOLE_DESK_SPOT,
      },
    ],
  };
}
