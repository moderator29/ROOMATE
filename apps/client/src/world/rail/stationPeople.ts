/**
 * The people at Riverside Central: seats first, then standing room.
 *
 * Passengers sitting on the concourse benches and the platform benches,
 * some standing under the board, a queue at the machines and at the coffee
 * kiosk, a member of staff by the wide gate, people waiting behind the white
 * line on the platforms, and a few on the forecourt. Each is a crowd person
 * the street's own renderer draws, with a seeded look, so the station is
 * the same on every device.
 *
 * Lane 1's people-in-a-place system takes this over once it is merged
 * (`docs/design/TRAIN.md` §2); until then the station seats its own people.
 */

import { RIVERSIDE_CENTRAL } from '@roomate/content';
import { makeCitizens, type CrowdActivity, type CrowdPerson } from '@roomate/sim';

const Q = RIVERSIDE_CENTRAL.concourse;
const P = RIVERSIDE_CENTRAL.platforms;
const SEAT_Y = 0.48;

interface Spot {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly activity: CrowdActivity;
  readonly seatY?: number;
}

const NORTH = Math.PI;
const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;

function spots(interior: boolean): Spot[] {
  const out: Spot[] = [];
  /* Concourse benches: about half the seats taken, never two side by side. */
  const takenSeats = [
    [-13, 0, -0.45],
    [-10.9, 0, 0.45],
    [-6.7, 0, -0.4],
    [-13, 1, 0.5],
    [-8.8, 1, -0.4],
    [6, 0, 0.4],
    [10.2, 0, -0.45],
    [8.1, 1, 0.45],
    [12.3, 1, -0.3],
  ] as const;
  for (const [x, row, dx] of takenSeats) {
    out.push({
      x: x + dx,
      z: -7 - row * 2.6 + 0.05,
      facing: 0,
      activity: 'sitting',
      seatY: SEAT_Y,
    });
  }
  /* Under the board, looking up at it. */
  for (const [x, z] of [
    [-2.5, -9.6],
    [1.8, -10.4],
    [3.4, -9.2],
  ] as const) {
    out.push({ x, z, facing: NORTH, activity: 'standing' });
  }
  /* A queue at the ticket machines, and at the kiosk. */
  for (const [x, z] of [
    [-30.1, -5],
    [-29.2, -5.1],
    [-30.1, -9.5],
  ] as const) {
    out.push({ x, z, facing: WEST, activity: 'queuing' });
  }
  for (const z of [-5.4, -4.4, -3.5]) out.push({ x: 21, z, facing: NORTH, activity: 'queuing' });
  /* Staff by the wide gate. */
  const wide = -((Q.gates - 1) * Q.gateSpacing) / 2 + Q.gates * Q.gateSpacing + 1;
  out.push({ x: wide + 2.2, z: Q.gateLineZ + 2.2, facing: 0, activity: 'standing' });
  /* Walking up to the gates. */
  out.push({ x: -1.6, z: Q.gateLineZ + 2.6, facing: NORTH, activity: 'standing' });

  /* The platforms: sitting on the benches, waiting behind the white line. */
  P.islands.forEach((z, i) => {
    for (const x of [-35.5, -14.5, 5.6, 25.4]) {
      out.push({ x, z: z + 0.05, facing: 0, activity: 'sitting', seatY: SEAT_Y });
    }
    for (const x of [-29.4, 21]) {
      out.push({ x, z: z - 0.5, facing: 0, activity: 'sitting', seatY: SEAT_Y });
    }
    for (const [x, side] of [
      [12, 1],
      [17, 1],
      [31, -1],
      [-4, -1],
      [36, 1],
      [-22, 1],
    ] as const) {
      const edge = z + side * (P.width / 2 - P.safetyLine - 0.5);
      out.push({ x: x + i * 3, z: edge, facing: side > 0 ? 0 : NORTH, activity: 'standing' });
    }
  });

  /* The forecourt: by the planters and at the crossing. */
  for (const [x, z, facing, activity] of [
    [-26, 15.4, NORTH, 'sitting'],
    [26.5, 15.4, NORTH, 'sitting'],
    [1.5, 24.6, 0, 'standing'],
    [-1.2, 24.4, 0, 'standing'],
    [-12, 8, EAST, 'talking'],
    [-11, 8, WEST, 'talking'],
  ] as const) {
    out.push({ x, z, facing, activity, ...(activity === 'sitting' ? { seatY: SEAT_Y } : {}) });
  }

  /* Inside the first car of the train at platform 3, for the interior view. */
  if (interior) {
    const w = RIVERSIDE_CENTRAL.train.carWidth / 2;
    for (const [x, side] of [
      [36, -1],
      [44, 1],
      [46.5, -1],
      [33, 1],
    ] as const) {
      out.push({
        x,
        z: P.tracks[0] + side * (w - 0.38),
        facing: side > 0 ? NORTH : 0,
        activity: 'sitting',
        seatY: 0.56,
      });
    }
  }
  return out;
}

/** The station's people, as the street renderer's crowd. */
export function stationPeople(interior: boolean): CrowdPerson[] {
  const placed = spots(interior);
  const looks = makeCitizens(
    'riverside-central',
    { ways: [], stations: [{ id: 'home', kind: 'home', x: 0, z: 0, facing: 0, way: 0, at: 0 }] },
    placed.length,
  );
  return placed.flatMap((spot, index): CrowdPerson[] => {
    const look = looks[index]?.look;
    if (look === undefined) return [];
    return [
      {
        id: `central-${index}`,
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
      },
    ];
  });
}
