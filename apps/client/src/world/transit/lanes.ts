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

import { DRIVE_SIDE, ROAD_CLASSES, ROAD_SECTION_OF_DISTRICT, TRAFFIC } from '@roomate/content';
import { trafficLane, type TrafficLane } from '@roomate/sim';
import type { Bounds, DistrictLayout } from '@roomate/world';
import type { PedCrossing } from '../road/pedCrossings.ts';

/**
 * The right-hand side of a street, looking along it: traffic keeps right.
 *
 * Most of the world drives on the right, and the vehicles are built for it:
 * the driver sits on the left, by the centre line, and a bus opens its
 * doors on the right, at the kerb (`docs/design/VEHICLE-DATA-SHAPE.md`).
 * Left in vehicle space is +X, so the right is the lane's direction turned
 * a quarter towards -X.
 */
function nearSide(dx: number, dz: number): { readonly x: number; readonly z: number } {
  const length = Math.hypot(dx, dz);
  if (length === 0) return { x: 0, z: 0 };
  return { x: -dz / length, z: dx / length };
}

/**
 * How far from the centre line the traffic runs, from the road kit's own
 * cross-section (Lane 21's `ROAD_CLASSES`): the middle of the running band
 * on the kept side nearest the kerb, so a car sits in the lane that is
 * painted for it. Null when the district's section has no running band.
 */
export function laneOffsetOf(
  layout: DistrictLayout,
  kind: 'running' | 'cycle' = 'running',
): number | null {
  const section = ROAD_CLASSES[ROAD_SECTION_OF_DISTRICT[layout.def.kind]];
  const total = section.bands.reduce((sum, band) => sum + band.width, 0);
  let edge = -total / 2;
  let best: number | null = null;
  for (const band of section.bands) {
    const middle = edge + band.width / 2;
    edge += band.width;
    if (band.kind !== kind || band.flow !== 1) continue;
    /* Bands run from the left kerb; along-traffic sits right of centre when
       keeping right, left when keeping left. Keep the kerb-side one. */
    const kept = DRIVE_SIDE === 'right' ? middle : -middle;
    if (kept > 0 && (best === null || kept > best)) best = kept;
  }
  return best;
}

/** Within this of the district's edge, a street end is on it. */
const EDGE_M = 0.5;

function onEdge(point: { readonly x: number; readonly z: number }, bounds: Bounds): boolean {
  return (
    Math.abs(point.x - bounds.minX) < EDGE_M ||
    Math.abs(point.x - bounds.maxX) < EDGE_M ||
    Math.abs(point.z - bounds.minZ) < EDGE_M ||
    Math.abs(point.z - bounds.maxZ) < EDGE_M
  );
}

/**
 * A street's ends, each carried on `TRAFFIC.runOutM` past the district's
 * edge where it meets the edge, so the ring a vehicle runs round wraps out
 * of sight. An end inside the district (a street that stops at another) is
 * left where it is: running it on would drive through the block beyond.
 */
function runOut(
  street: DistrictLayout['streets'][number],
  bounds: Bounds,
): { readonly from: { x: number; z: number }; readonly to: { x: number; z: number } } {
  const dx = street.to.x - street.from.x;
  const dz = street.to.z - street.from.z;
  const length = Math.hypot(dx, dz);
  const ux = length === 0 ? 0 : dx / length;
  const uz = length === 0 ? 0 : dz / length;
  const before = onEdge(street.from, bounds) ? TRAFFIC.runOutM : 0;
  const after = onEdge(street.to, bounds) ? TRAFFIC.runOutM : 0;
  return {
    from: { x: street.from.x - ux * before, z: street.from.z - uz * before },
    to: { x: street.to.x + ux * after, z: street.to.z + uz * after },
  };
}

/**
 * Both directions of every street in a district.
 *
 * Priority — who goes first where two streets cross — is the street's own
 * length, which makes the long through-streets the main roads without
 * anybody having to mark them. Oncoming lanes never cross each other, so the
 * two sides of one street never argue. Each lane runs on past the edge
 * (`runOut`), outside every crossing, so the junctions and their lights are
 * the same ones they were.
 */
export function lanesOfDistrict(layout: DistrictLayout): readonly TrafficLane[] {
  return lanesAt(layout, laneOffsetOf(layout), '');
}

/**
 * The bicycles' lanes: down the middle of the painted cycle band on each
 * side, the same streets and the same run-out as the cars, so a bike meets
 * the same junctions and stops on the same painted line. Empty where the
 * district's road section paints no cycle band.
 */
export function cycleLanesOfDistrict(layout: DistrictLayout): readonly TrafficLane[] {
  const painted = laneOffsetOf(layout, 'cycle');
  return painted === null ? [] : lanesAt(layout, painted, 'cycle-');
}

function lanesAt(
  layout: DistrictLayout,
  painted: number | null,
  prefix: string,
): readonly TrafficLane[] {
  const lanes: TrafficLane[] = [];
  for (const street of layout.streets) {
    const dx = street.to.x - street.from.x;
    const dz = street.to.z - street.from.z;
    const side = nearSide(dx, dz);
    const streetM = Math.hypot(dx, dz);
    const priority = Math.round(streetM);
    const { from, to } = runOut(street, layout.bounds);
    /*
     * Half the carriageway, halved again: the middle of its own side of the
     * road. The pavement eats into the street's width from each kerb, so
     * the drivable part is narrower than the street, and a lane set by the
     * street's full width would have put a van's wheels on the pavement.
     */
    const drivableHalf = Math.max(1.6, street.width / 2 - layout.def.grid.pavement);
    const offset = painted ?? Math.min(TRAFFIC.laneOffsetM, drivableHalf / 2);
    lanes.push(
      {
        ...trafficLane(
          `${prefix}${street.id}-out`,
          { x: from.x + side.x * offset, z: from.z + side.z * offset },
          { x: to.x + side.x * offset, z: to.z + side.z * offset },
          priority,
        ),
        streetM,
      },
      {
        ...trafficLane(
          `${prefix}${street.id}-back`,
          { x: to.x - side.x * offset, z: to.z - side.z * offset },
          { x: from.x - side.x * offset, z: from.z - side.z * offset },
          priority,
        ),
        streetM,
      },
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

/**
 * The carriageways, as boxes on the ground: each street between its kerbs.
 *
 * What a driven car reads to know the road from the pavement
 * (`stepDriveAmong`). The same half-width the lanes are set from, so a car
 * in the parking band at the kerb is on the road and one with its middle
 * past the kerbstone is not. Crossing streets overlap at the junction,
 * which is what makes a junction all road.
 */
export function roadsOfDistrict(layout: DistrictLayout): readonly Bounds[] {
  return layout.streets.map((street) => {
    const half = Math.max(1.6, street.width / 2 - layout.def.grid.pavement);
    const alongX = street.axis === 'x';
    return {
      minX: Math.min(street.from.x, street.to.x) - (alongX ? 0 : half),
      maxX: Math.max(street.from.x, street.to.x) + (alongX ? 0 : half),
      minZ: Math.min(street.from.z, street.to.z) - (alongX ? half : 0),
      maxZ: Math.max(street.from.z, street.to.z) + (alongX ? half : 0),
    };
  });
}

/** The lanes with the plain zebras painted across them, from the two kerbs each one joins. */
export function withZebras(
  lanes: readonly TrafficLane[],
  crossings: readonly PedCrossing[],
): readonly TrafficLane[] {
  const plain = crossings.filter((crossing) => crossing.nodeId === null);
  return lanes.map((lane) => {
    const ux = (lane.toX - lane.fromX) / lane.length;
    const uz = (lane.toZ - lane.fromZ) / lane.length;
    const zebras = plain.flatMap(({ a, b }) => {
      const side = (p: { readonly x: number; readonly z: number }): number =>
        (p.x - lane.fromX) * uz - (p.z - lane.fromZ) * ux;
      /* It crosses this lane when its two kerbs are either side of it. */
      if (side(a) * side(b) >= 0) return [];
      const alongM = ((a.x + b.x) / 2 - lane.fromX) * ux + ((a.z + b.z) / 2 - lane.fromZ) * uz;
      if (alongM < 0 || alongM > lane.length) return [];
      return [{ fromM: alongM - TRAFFIC.zebra.halfM, toM: alongM + TRAFFIC.zebra.halfM }];
    });
    return zebras.length === 0 ? lane : { ...lane, zebras };
  });
}
