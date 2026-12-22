/**
 * Where the ploughed snow is dug through, besides the dropped kerbs: across
 * the pavement from every door on the street, and beside every place a car
 * stands, so a raccoon steps out of it and onto the pavement.
 */

import { KERB_SNOW } from '@roomate/content';
import { facingRadians, kerbSpots, type DistrictLayout } from '@roomate/world';
import { p2, type P2 } from '../road/geometry2d.ts';
import { HOME_LANDMARK } from '../marketRowLayout.ts';

/** One way through the bank: the kerb within `reach` of `at`, `halfM` either side of it. */
export interface KerbGap {
  readonly id: string;
  readonly at: P2;
  /** From the pavement out to the road, for a door: the kerb it faces and no other. */
  readonly out: P2 | null;
  readonly halfM: number;
  readonly reachM: number;
}

export function kerbGaps(layout: DistrictLayout): readonly KerbGap[] {
  const { doorM, doorReachM, carM, carReachM, ownCars } = KERB_SNOW.gap;
  const doors = layout.buildings.map(({ id, entrance }): KerbGap => {
    /* The way in, so the way out is behind it. */
    const inward = facingRadians(entrance.facing);
    return {
      id: `door:${id}`,
      at: p2(entrance.x, entrance.z),
      out: p2(-Math.sin(inward), -Math.cos(inward)),
      halfM: doorM / 2,
      reachM: doorReachM,
    };
  });
  const bay = (id: string, x: number, z: number): KerbGap => ({
    id: `car:${id}`,
    at: p2(x, z),
    out: null,
    halfM: carM / 2,
    reachM: carReachM,
  });
  return [
    ...doors,
    ...layout.dressing.filter((d) => d.kind === 'car').map((car) => bay(car.id, car.x, car.z)),
    ...kerbSpots(layout, HOME_LANDMARK, ownCars).map((spot, k) =>
      bay(`own-${String(k)}`, spot.x, spot.z),
    ),
  ];
}

/** Whether a gap goes through the kerb at `at`, which runs along `tangent` with the pavement on `outward`. */
export function gapOpens(gap: KerbGap, at: P2, tangent: P2, outward: P2): boolean {
  if (gap.out !== null && gap.out.x * outward.x + gap.out.z * outward.z > -0.7) return false;
  const dx = at.x - gap.at.x;
  const dz = at.z - gap.at.z;
  return (
    Math.abs(dx * tangent.x + dz * tangent.z) < gap.halfM &&
    Math.abs(dx * outward.x + dz * outward.z) < gap.reachM
  );
}
