/**
 * Turning a district's streets into lanes a vehicle can run on.
 *
 * `packages/world`'s generator already lays out the carriageways; this reads
 * them and gives each one two lanes, one in each direction, set either side
 * of the centre line. Nothing is authored: a district with more streets gets
 * more lanes for free, and the simulation never learns what a street is.
 *
 * District metres, the same ones the layout uses.
 */

import { TRAFFIC } from '@roomate/content';
import { trafficLane, type TrafficLane } from '@roomate/sim';
import type { DistrictLayout } from '@roomate/world';

/** A quarter turn clockwise: the near side of a street, looking along it. */
function nearSide(dx: number, dz: number): { readonly x: number; readonly z: number } {
  const length = Math.hypot(dx, dz);
  if (length === 0) return { x: 0, z: 0 };
  return { x: dz / length, z: -dx / length };
}

/**
 * Both directions of every street in a district.
 *
 * Priority — who goes first where two streets cross — is the lane's length,
 * which makes the long through-streets the main roads without anybody having
 * to mark them. Oncoming lanes never cross each other, so the two sides of
 * one street never argue.
 */
export function lanesOfDistrict(layout: DistrictLayout): readonly TrafficLane[] {
  const lanes: TrafficLane[] = [];
  for (const street of layout.streets) {
    const dx = street.to.x - street.from.x;
    const dz = street.to.z - street.from.z;
    const side = nearSide(dx, dz);
    /*
     * Half the carriageway, halved again: the middle of its own side of the
     * road. The pavement eats into the street's width from each kerb, so
     * the drivable part is narrower than the street, and a lane set by the
     * street's full width would have put a van's wheels on the pavement.
     */
    const drivableHalf = Math.max(1.6, street.width / 2 - layout.def.grid.pavement);
    const offset = Math.min(TRAFFIC.laneOffsetM, drivableHalf / 2);
    lanes.push(
      trafficLane(
        `${street.id}-out`,
        { x: street.from.x + side.x * offset, z: street.from.z + side.z * offset },
        { x: street.to.x + side.x * offset, z: street.to.z + side.z * offset },
      ),
    );
    lanes.push(
      trafficLane(
        `${street.id}-back`,
        { x: street.to.x - side.x * offset, z: street.to.z - side.z * offset },
        { x: street.from.x - side.x * offset, z: street.from.z - side.z * offset },
      ),
    );
  }
  return lanes;
}

/** The lane nearest a point, for pulling a hailed car in at a kerb. */
export function laneNearest(
  lanes: readonly TrafficLane[],
  at: { readonly x: number; readonly z: number },
): TrafficLane | null {
  let best: TrafficLane | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const lane of lanes) {
    const dx = lane.toX - lane.fromX;
    const dz = lane.toZ - lane.fromZ;
    const length = Math.hypot(dx, dz);
    if (length === 0) continue;
    const t = Math.max(
      0,
      Math.min(1, ((at.x - lane.fromX) * dx + (at.z - lane.fromZ) * dz) / (length * length)),
    );
    const distance = Math.hypot(lane.fromX + dx * t - at.x, lane.fromZ + dz * t - at.z);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = lane;
    }
  }
  return best;
}
