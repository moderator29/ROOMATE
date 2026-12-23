/**
 * People placed in a district: each spot becomes a crowd person with a
 * seeded look (`makeCitizens`), standing, sitting or queuing where the
 * district puts them. The crowd renderer draws them (`../life/Crowd.tsx`).
 */

import { makeCitizens, type CrowdActivity, type CrowdPerson } from '@roomate/sim';

export interface PersonSpot {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly activity: CrowdActivity;
  /** Seat height for someone sitting, metres above their ground. */
  readonly seatY?: number;
  /** The seat is long enough to have their legs up on (`CrowdPerson.legsAlong`). */
  readonly legsAlong?: true;
  /** The floor under their feet, where it is not the district's own ground. */
  readonly floorY?: number;
}

export function placePeople(seed: string, spots: readonly PersonSpot[]): CrowdPerson[] {
  const looks = makeCitizens(
    seed,
    { ways: [], stations: [{ id: 'home', kind: 'home', x: 0, z: 0, facing: 0, way: 0, at: 0 }] },
    spots.length,
  );
  const out: CrowdPerson[] = [];
  spots.forEach((spot, index) => {
    const look = looks[index]?.look;
    if (look === undefined) return;
    out.push({
      id: `${seed}-${index}`,
      index,
      tier: 'middle',
      x: spot.x,
      z: spot.z,
      facing: spot.facing,
      speed: 0,
      activity: spot.activity,
      look,
      workwear: null,
      seatY: spot.seatY ?? null,
      reason: null,
      ...(spot.legsAlong === undefined ? {} : { legsAlong: spot.legsAlong }),
      ...(spot.floorY === undefined ? {} : { floorY: spot.floorY }),
    });
  });
  return out;
}
