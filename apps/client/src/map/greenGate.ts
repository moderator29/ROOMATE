/**
 * Where The Green lies on the plan.
 *
 * The plan has one point for it, and it is where its roads, its station and
 * its landing meet: the gate. The park's own metres have their origin in the
 * middle of the lake. So the park is laid from its gate, and a player in it
 * stands where the drawing says that ground is.
 */

import { GREEN_WALK, SEED_CITY, THE_GREEN, districtPlot, type GreenSpot } from '@roomate/content';
import type { CityPoint } from '@roomate/sim';

const GATE: GreenSpot = GREEN_WALK[0] ?? { x: 0, z: 0 };

/** The last part of its address, as the drawing names districts. */
export const GREEN_ID = THE_GREEN.slice(SEED_CITY.length + 1);

/** The middle of the lake, in city metres. */
export function greenOrigin(): CityPoint {
  const { x, z } = districtPlot(GREEN_ID)?.centre ?? { x: 0, z: 0 };
  return { x: x - GATE.x, z: z - GATE.z };
}
