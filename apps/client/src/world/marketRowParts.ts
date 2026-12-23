/**
 * What stands on Market Row in the district's own shapes: the market's
 * stalls, the pavement counters, the hospital's and the hotel's fronts. Told
 * once, so the street that draws them and the lens that keeps clear of them
 * (`marketRowStanding.ts`) read the same blocks.
 */

import { MARKET_ROW_MARKET } from '@roomate/content';
import type { KitInstance } from '@roomate/world';
import { mendFrontInstances } from './hospital/mendFront.ts';
import { overnightFrontInstances } from './leisure/overnightFront.ts';
import { marketStallInstances } from './MarketStalls.tsx';
import { MARKET_ROW_KIT_PLAN } from './marketRow.ts';
import { MARKET_ROW_LAYOUT } from './marketRowLayout.ts';
import { venueCounterInstances } from './venue/VenueCounters.tsx';

let made: readonly KitInstance[] | null = null;

export function marketRowParts(): readonly KitInstance[] {
  made ??= [
    ...marketStallInstances(MARKET_ROW_LAYOUT, MARKET_ROW_MARKET),
    ...venueCounterInstances(MARKET_ROW_LAYOUT, MARKET_ROW_KIT_PLAN.counterPlaces),
    ...mendFrontInstances(MARKET_ROW_LAYOUT),
    ...overnightFrontInstances(MARKET_ROW_LAYOUT),
  ];
  return made;
}
