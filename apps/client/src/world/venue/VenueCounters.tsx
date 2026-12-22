/**
 * The canopies over the carts of Market Row's shops. The carts themselves and
 * the shops' names are `streetCarts.ts`; the keepers behind them are the
 * crowd's own raccoons (`keeper-` people in the crowd snapshot).
 *
 * A run of shopfronts has to read from across the road, so every canopy takes
 * its colour from the district's own awning palette and no two are the same.
 * No mesh of its own: a canopy is a shape the district already draws, so it
 * goes into the district's batches.
 */

import { type DistrictLayout, type KitInstance } from '@roomate/world';
import { streetCounters } from './stands.ts';

/** Metres: well clear of a raccoon's ears. */
const AWNING_AT = 2.34;
/** The canopy hangs off the wall over the cart: its middle this far in from the entrance point, and its depth. */
const CANOPY_IN = 0.68;
const CANOPY_DEPTH = 0.84;
/** And past each end of the cart, over the keeper and whoever is served. */
const CANOPY_PAST = 0.7;

/** Every cart's canopy, as kit instances. */
export function venueCounterInstances(
  layout: DistrictLayout,
  /** Places whose counter is drawn elsewhere (the district kit's rebuilt shops). */
  drawnElsewhere?: ReadonlySet<string>,
): readonly KitInstance[] {
  const canopies = layout.def.palette.awnings;
  return streetCounters(layout).flatMap(
    ({ venue, facing, entrance, out, width }, index): KitInstance[] => {
      /* The market hall's stalls bring their own roofs. */
      if (venue.kind === 'market' || drawnElsewhere?.has(venue.place) === true) return [];
      return [
        {
          part: 'awning',
          x: entrance.x - out.x * CANOPY_IN,
          y: AWNING_AT,
          z: entrance.z - out.z * CANOPY_IN,
          rotationY: facing,
          tiltX: -0.16,
          sx: width + CANOPY_PAST * 2,
          sy: 0.14,
          sz: CANOPY_DEPTH,
          colour: canopies[index % canopies.length] ?? venue.keeper.look.trim,
        },
      ];
    },
  );
}
