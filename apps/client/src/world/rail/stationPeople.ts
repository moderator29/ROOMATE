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

import {
  kneesOver,
  RAIL_SEAT,
  REST,
  RIVERSIDE_CENTRAL,
  RIVERSIDE_QUEUE_MARKS,
} from '@roomate/content';
import { makeCitizens, type CrowdActivity, type CrowdPerson } from '@roomate/sim';
import { BENCH_DEPTH_M } from './parts.tsx';

const Q = RIVERSIDE_CENTRAL.concourse;
const P = RIVERSIDE_CENTRAL.platforms;
const SEAT_Y = REST.seat.cut.cushionM;
const KNEES_OVER_M = kneesOver(BENCH_DEPTH_M);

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

/**
 * A calm, purposeful few (founder, 14 December: "don't make it crowded …
 * make it organized neat"): every person is here for a reason, spaced out,
 * and nobody stands in a doorway, a gate lane or on the crossing.
 */
function spots(interior: boolean): Spot[] {
  const out: Spot[] = [];
  /* Concourse benches: a few seats taken, well apart. */
  for (const [x, row] of [
    [-12.6, 0],
    [-8.4, 1],
    [6.4, 0],
    [10.6, 1],
  ] as const) {
    out.push({
      x,
      z: -7 - row * 2.6 + KNEES_OVER_M,
      facing: 0,
      activity: 'sitting',
      seatY: SEAT_Y,
    });
  }
  /* One looking up at the board, one at a ticket machine, one at the kiosk. */
  out.push({ x: 1.8, z: -10.2, facing: NORTH, activity: 'standing' });
  out.push({ x: -30.1, z: -6.5, facing: WEST, activity: 'queuing' });
  out.push({ x: 21, z: -5.4, facing: NORTH, activity: 'queuing' });
  /* Staff by the wide gate. */
  const wide = -((Q.gates - 1) * Q.gateSpacing) / 2 + Q.gates * Q.gateSpacing + 1;
  out.push({ x: wide + 2.2, z: Q.gateLineZ + 2.2, facing: 0, activity: 'standing' });

  /* The platforms: one on a bench per island; the waiting queue at the door marks (below). */
  P.islands.forEach((z, i) => {
    out.push({
      x: i === 0 ? -14.5 : 5.6,
      z: z + KNEES_OVER_M,
      facing: 0,
      activity: 'sitting',
      seatY: SEAT_Y,
    });
  });

  /*
   * Queued at the painted marks beside a few doors, the way people wait for
   * a metro: either side of the door, never in front of it. Platform 3 is
   * film 2's, so it keeps its own cast.
   */
  const QUEUED: Readonly<Record<string, string>> = { '4': '2-2', '1': '3-1' };
  for (const mark of RIVERSIDE_QUEUE_MARKS) {
    if (QUEUED[mark.platform] !== mark.code) continue;
    if (mark.place > (mark.lane === 'left' ? 1 : 0)) continue;
    out.push({ x: mark.at[0], z: mark.at[2], facing: mark.facing, activity: 'queuing' });
  }

  /* The forecourt: one on a bench, two talking clear of the doors. */
  out.push({ x: -24, z: 16.4 - kneesOver(0.4), facing: NORTH, activity: 'sitting', seatY: SEAT_Y });
  out.push({ x: -30, z: 8, facing: EAST, activity: 'talking' });
  out.push({ x: -29, z: 8, facing: WEST, activity: 'talking' });

  /* Inside the first car of the train at platform 3, for the interior view. */
  if (interior) {
    const w = RIVERSIDE_CENTRAL.train.carWidth / 2;
    for (const [x, side] of [
      [35.9, -1],
      [44.1, 1],
    ] as const) {
      out.push({
        x,
        z: P.tracks[0] + side * (w - RAIL_SEAT.inM),
        facing: side > 0 ? NORTH : 0,
        activity: 'sitting',
        seatY: RAIL_SEAT.heightM,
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
