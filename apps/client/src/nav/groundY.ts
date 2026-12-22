/**
 * How high the ground is under the guide's marks, by the street's own answer
 * (`streetHeight`), built once for each place and kept.
 */

import { COAST_HALT_ID, KERB, SEED_DISTRICT } from '@roomate/content';
import { streetHeight, type GroundHeight } from '@roomate/world';
import { MARKET_ROW_LAYOUT } from '../world/marketRowLayout.ts';
import { marketRowRoads } from '../world/marketRowSolid.ts';

const MAKERS: Readonly<Record<string, () => GroundHeight>> = {
  [SEED_DISTRICT]: () => streetHeight(marketRowRoads(), MARKET_ROW_LAYOUT),
  [COAST_HALT_ID]: () => () => KERB.height,
};

const FLAT: GroundHeight = () => 0;
const made = new Map<string, GroundHeight>();

/** The height of a place's ground. Indoors, and anywhere unknown, it is the floor. */
export function groundOf(area: string): GroundHeight {
  const held = made.get(area);
  if (held !== undefined) return held;
  const fresh = MAKERS[area]?.() ?? FLAT;
  made.set(area, fresh);
  return fresh;
}
