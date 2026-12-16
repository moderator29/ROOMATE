/**
 * The raccoons at the restaurants' terrace tables (`plan.ts`, `seats`): a
 * crowd person in each taken chair, sat facing the table, with a seeded look
 * the same on every device. They stay put; the street's crowd draws them
 * with everyone else (`CityLife`, `still`).
 */

import { makeCitizens, type CrowdPerson } from '@roomate/sim';
import type { SeatPlace } from './plan.ts';

export function terraceDiners(seed: string, seats: readonly SeatPlace[]): readonly CrowdPerson[] {
  const looks = makeCitizens(
    `${seed}:terrace`,
    { ways: [], stations: [{ id: 'home', kind: 'home', x: 0, z: 0, facing: 0, way: 0, at: 0 }] },
    seats.length,
  );
  const out: CrowdPerson[] = [];
  seats.forEach((seat, index) => {
    const look = looks[index]?.look;
    if (look === undefined) return;
    out.push({
      id: `terrace-${index}`,
      index: 100_000 + index,
      tier: 'middle',
      x: seat.x,
      z: seat.z,
      facing: seat.facing,
      speed: 0,
      activity: 'sitting',
      look,
      workwear: null,
      seatY: seat.seatY,
      reason: null,
    });
  });
  return out;
}
