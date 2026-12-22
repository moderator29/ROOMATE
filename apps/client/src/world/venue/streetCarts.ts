/**
 * The carts of the shops that serve off one (`streetCounters`): each in its
 * brand's own colours with its own trade on top (`frontage/cart.ts`), and the
 * shop's name over the canopy.
 * They go into the frontage's merged pieces and the street's one sheet of
 * names, so a cart adds no draw call.
 */

import { brandForVenue } from '@roomate/content';
import type { DistrictLayout } from '@roomate/world';
import type { SignQuad } from '../city/signPlan.ts';
import type { CartTrade } from '../frontage/cart.ts';
import type { BuiltPlace } from '../frontage/plan.ts';
import { streetCounters, type Counter } from './stands.ts';

const TRADES: Readonly<Record<string, CartTrade>> = {
  'hardware-stall': 'hardware',
  'homeware-showroom': 'homeware',
  'market-row-dealer': 'homes',
};

/** The market hall's stalls are its own (`MarketStalls.tsx`). */
const cartsOf = (layout: DistrictLayout): readonly Counter[] =>
  streetCounters(layout).filter(({ kind, venue }) => kind === 'cart' && venue.kind !== 'market');

export function streetCarts(layout: DistrictLayout): readonly BuiltPlace[] {
  return cartsOf(layout).flatMap(({ venue, x, z, facing, width, depth }): BuiltPlace[] => {
    const palette = brandForVenue(venue.id)?.palette;
    const trade = TRADES[venue.id];
    if (palette === undefined || trade === undefined) return [];
    return [
      {
        kind: 'cart',
        x,
        z,
        facing,
        pick: 0,
        cart: { width, depth, colours: [palette.primary, palette.accent], trade },
      },
    ];
  });
}

/** The name over the canopy, four times as wide as tall like every sign, its middle this high. */
const NAME = { width: 2.4, y: 2.86, outM: -1.0 } as const;

export function cartSigns(layout: DistrictLayout): readonly SignQuad[] {
  return cartsOf(layout).flatMap(({ venue, entrance, out, facing }): SignQuad[] => {
    const brand = brandForVenue(venue.id);
    if (brand === undefined) return [];
    return [
      {
        brandId: brand.id,
        x: entrance.x + out.x * NAME.outM,
        y: NAME.y,
        z: entrance.z + out.z * NAME.outM,
        rotationY: facing,
        width: NAME.width,
        height: NAME.width / 4,
      },
    ];
  });
}
