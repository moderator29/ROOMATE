/**
 * The ground the Row's crowd walks on, as the game draws it.
 *
 * The district's own plan (`crowdGroundFor`) knows its doors and stalls; the
 * street's furniture is the road kit's and the shops' own, so the seats come
 * from there: benches on the furniture line, chairs on the café terraces,
 * and the benches round the fountain. Only seats that are really drawn.
 */

import {
  STREET_KIT,
  SQUARE_SURFACE_Y,
  TERRACE_CHAIR_SEAT_M,
  squareObjects,
} from '@roomate/content';
import type { CrowdGround, CrowdStation } from '@roomate/sim';
import { crowdGroundFor, streetHeight, type DistrictLayout, type MarketDef } from '@roomate/world';
import type { FrontagePlan } from '../frontage/plan.ts';
import { districtDoors } from '../road/doors.ts';
import { districtRoads } from '../road/districtRoads.ts';
import { streetPieces } from '../road/furnish.ts';
import { type pedCrossings } from '../road/pedCrossings.ts';

type Seat = Omit<CrowdStation, 'way' | 'at'>;

/** Every seat drawn on the street. `way` and `at` are worked out by whoever sits there. */
function seatsOf(
  layout: DistrictLayout,
  frontage: Pick<FrontagePlan, 'chairs' | 'tables'> | null,
): readonly CrowdStation[] {
  const roads = districtRoads(layout);
  const groundAt = streetHeight(roads, layout);
  const seats: Seat[] = [];
  for (const piece of streetPieces(roads, districtDoors(layout))) {
    if (piece.kind !== 'bench') continue;
    seats.push({
      id: `seat-${piece.id}`,
      kind: 'green',
      x: piece.at.x,
      z: piece.at.z,
      /* Its back is to the road. */
      facing: Math.atan2(-piece.toRoad.x, -piece.toRoad.z),
      seatY: groundAt(piece.at.x, piece.at.z) + STREET_KIT.bench.seatY,
    });
  }
  for (const [i, chair] of (frontage?.chairs ?? []).entries()) {
    const table = frontage?.tables.reduce((best, one) =>
      Math.hypot(one.x - chair.x, one.z - chair.z) < Math.hypot(best.x - chair.x, best.z - chair.z)
        ? one
        : best,
    );
    seats.push({
      id: `seat-chair-${String(i)}`,
      kind: 'cafe',
      x: chair.x,
      z: chair.z,
      facing: table === undefined ? 0 : Math.atan2(table.x - chair.x, table.z - chair.z),
      seatY: chair.y + TERRACE_CHAIR_SEAT_M * chair.scale,
    });
  }
  for (const object of layout.square === null ? [] : squareObjects(layout.square)) {
    if (object.kind !== 'park-bench') continue;
    seats.push({
      id: `seat-${object.id}`,
      kind: 'green',
      x: object.x,
      z: object.z,
      facing: ((object.rotation ?? 0) * Math.PI) / 180,
      /* The seat is about half way up the back. */
      seatY: SQUARE_SURFACE_Y + object.height / 2,
    });
  }
  return seats.map((seat) => ({ ...seat, way: 0, at: 0 }));
}

/** The whole of it: pavements, doors, seats, and the zebras the townsfolk cross at. */
export function streetGround(
  layout: DistrictLayout,
  market: MarketDef | undefined,
  crossings: ReturnType<typeof pedCrossings>,
  frontage: Pick<FrontagePlan, 'chairs' | 'tables'> | null,
): CrowdGround {
  return {
    ...crowdGroundFor(layout, market),
    seats: seatsOf(layout, frontage),
    /*
     * The mid-block zebras, where the traffic gives way at any time; the
     * lights' crossings are the passers-by's, who wait for the walking
     * figure (`passers.ts`).
     */
    crossings: crossings.filter((crossing) => crossing.nodeId === null),
  };
}
