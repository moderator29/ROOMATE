/**
 * A brand venue sounds like its kind of place (Lane 29).
 *
 * The `venue` zone carries every brand category's own loops as beds gated
 * by an input (`venue.<sound>`, `soundscape/zones.ts`). While the player is
 * inside a venue, this opens the inputs for that venue's category in the
 * brand bible: the kitchen behind a fried-chicken counter, the espresso
 * machine in a café, the freezers of a supermarket. Leaving closes them.
 */

import { useEffect } from 'react';
import { BRAND_CATEGORY_BED, BRANDS, venueAt, type BrandCategory } from '@roomate/content';
import { setSoundInput } from './engine/engine.ts';

/** The brand category a place trades as, if it is a brand venue. */
export function brandCategoryAt(place: string): BrandCategory | null {
  const venue = venueAt(place);
  if (venue === undefined) return null;
  return BRANDS.find((brand) => brand.venueId === venue.id)?.category ?? null;
}

export function useVenueSound(place: string): void {
  useEffect(() => {
    const category = brandCategoryAt(place);
    if (category === null) return;
    const own = BRAND_CATEGORY_BED[category].own;
    for (const loop of own) setSoundInput(`venue.${loop.sound}`, loop.gain);
    return () => {
      for (const loop of own) setSoundInput(`venue.${loop.sound}`, null);
    };
  }, [place]);
}
