/** What the street paints for itself on its first visit, in pieces small enough for a quiet moment. */

import { facadeSteps } from './city/CityTowers.tsx';
import { FOLIAGE_STEPS } from './landscape/foliageAtlas.ts';
import { MARKET_ROW_CITY_BOXES } from './marketRow.ts';

export const STREET_PAINT: readonly (() => void)[] = [
  ...FOLIAGE_STEPS,
  ...facadeSteps(MARKET_ROW_CITY_BOXES),
];
