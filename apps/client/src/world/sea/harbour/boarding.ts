/**
 * The staged boarding, as a pure function of the scene's clock (founder,
 * 16 December: characters walk from where people stand on the quay, along
 * the timber to the boat, get in, take the wheel and drive off). One cycle:
 *
 * 1. a couple walk from the quay, down the gangway and along the pontoon;
 * 2. they sit, the driver at the wheel and the other beside, a moment;
 * 3. the speedboat runs out of the harbour, round, and back to its berth;
 * 4. a moment, then they step off and walk back up to the quay;
 * 5. they stand on the quay a while, and it starts again.
 *
 * Same answer for the same second on every device, so a still is repeatable.
 */

import { CatmullRomCurve3, Vector3 } from 'three';
import { BOARDING, BOAT_SPECS, COAST_TOWN_SEA, HARBOUR } from '@roomate/content';
import { helmSeat } from '../boats/boatKit.ts';

const P = HARBOUR.pontoon;
const A = HARBOUR.apron;
const SEA = COAST_TOWN_SEA.level;
const PONTOON_Y = SEA + P.topAboveWater;
const SPEC = BOAT_SPECS.speed;

/** The speedboat's berth: stern to the spine, bow out to sea. */
export const BOARDING_BERTH = {
  x: BOARDING.berthX,
  z: P.spineZ - P.width / 2 - 0.9 - SPEC.length / 2,
  /** Bow towards -z. */
  yaw: Math.PI / 2,
} as const;

/** The walk from the quay to the boat's side, on the floor each point stands on. */
const WALK: readonly (readonly [number, number, number])[] = [
  [BOARDING.from[0], A.topY, BOARDING.from[1]],
  [P.gangwayX, A.topY, A.quayZ + 1.5],
  [P.gangwayX, A.topY, A.quayZ],
  [P.gangwayX, PONTOON_Y, P.spineZ + P.width / 2],
  [P.gangwayX + 0.2, PONTOON_Y, P.spineZ - 0.3],
  [BOARDING.berthX + 0.6, PONTOON_Y, P.spineZ - 0.6],
];

function walkLength(): number {
  let total = 0;
  for (let i = 1; i < WALK.length; i += 1) {
    const a = WALK[i - 1];
    const b = WALK[i];
    if (a && b) total += Math.hypot(b[0] - a[0], b[2] - a[2]);
  }
  return total;
}

/** A point a distance along the walk, its floor, and the way it faces. */
function alongWalk(d: number): { x: number; y: number; z: number; facing: number } {
  let left = Math.max(0, d);
  for (let i = 1; i < WALK.length; i += 1) {
    const a = WALK[i - 1];
    const b = WALK[i];
    if (!a || !b) continue;
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (left <= len || i === WALK.length - 1) {
      const t = len === 0 ? 1 : Math.min(1, left / len);
      return {
        x: a[0] + (b[0] - a[0]) * t,
        y: a[1] + (b[1] - a[1]) * t,
        z: a[2] + (b[2] - a[2]) * t,
        facing: Math.atan2(b[0] - a[0], b[2] - a[2]),
      };
    }
    left -= len;
  }
  const last = WALK[WALK.length - 1] ?? [0, 0, 0];
  return { x: last[0], y: last[1], z: last[2], facing: 0 };
}

const ROUTE = new CatmullRomCurve3(
  [
    new Vector3(BOARDING_BERTH.x, 0, BOARDING_BERTH.z),
    ...BOARDING.route.map(([x, z]) => new Vector3(x, 0, z)),
    new Vector3(BOARDING_BERTH.x, 0, BOARDING_BERTH.z),
  ],
  false,
  'centripetal',
);
const ROUTE_LENGTH = ROUTE.getLength();
const WALK_LENGTH = walkLength();
/** How far behind the driver the other walks, metres. */
const BEHIND = 1.3;

const T_WALK = (WALK_LENGTH + BEHIND) / BOARDING.walkSpeed;
const T_DRIVE = ROUTE_LENGTH / BOARDING.driveSpeed;
export const BOARDING_CYCLE = T_WALK * 2 + BOARDING.settle * 2 + T_DRIVE + BOARDING.ashore;

export interface BoardingPose {
  readonly boat: {
    readonly x: number;
    readonly z: number;
    readonly yaw: number;
    readonly under: number;
  };
  /** The two people: where, on what floor, facing, and whether walking or sat. */
  readonly people: readonly {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly facing: number;
    readonly walking: boolean;
    readonly sitting: boolean;
  }[];
}

const point = new Vector3();
const tangent = new Vector3();

/** The seats, in the boat's frame: the driver at the wheel, the other beside. */
const SEATS = (() => {
  const h = helmSeat(SPEC);
  return [
    { x: h.x - 0.7, y: h.y, z: h.z },
    { x: h.x - 0.7, y: h.y, z: -h.z },
  ];
})();

export function boardingPose(seconds: number): BoardingPose {
  const t = ((seconds % BOARDING_CYCLE) + BOARDING_CYCLE) % BOARDING_CYCLE;
  const toBoat = T_WALK;
  const sitOut = toBoat + BOARDING.settle;
  const back = sitOut + T_DRIVE;
  const sitIn = back + BOARDING.settle;
  const ashore = sitIn + T_WALK;

  /* The boat: at its berth, or on its run. */
  let boat: BoardingPose['boat'] = {
    x: BOARDING_BERTH.x,
    z: BOARDING_BERTH.z,
    yaw: BOARDING_BERTH.yaw,
    under: 0,
  };
  if (t >= sitOut && t < back) {
    const u = (t - sitOut) / T_DRIVE;
    ROUTE.getPointAt(u, point);
    ROUTE.getTangentAt(u, tangent);
    /* Ease off the throttle leaving and arriving. */
    const under = Math.min(1, u * 12, (1 - u) * 12);
    boat = { x: point.x, z: point.z, yaw: Math.atan2(-tangent.z, tangent.x), under };
  }

  const aboard = t >= toBoat && t < sitIn;
  if (aboard) {
    const c = Math.cos(boat.yaw);
    const s = Math.sin(boat.yaw);
    return {
      boat,
      people: SEATS.map((seat) => ({
        x: boat.x + seat.x * c + seat.z * s,
        y: SEA + seat.y,
        z: boat.z - seat.x * s + seat.z * c,
        facing: boat.yaw + Math.PI / 2,
        walking: false,
        sitting: true,
      })),
    };
  }
  /* Walking in, walking back, or standing on the quay. */
  const walked =
    t < toBoat ? t * BOARDING.walkSpeed : t < ashore ? (ashore - t) * BOARDING.walkSpeed : 0;
  const walking = t < toBoat || (t >= sitIn && t < ashore);
  const outbound = t < toBoat;
  const people = [walked, walked - BEHIND].map((d, k) => {
    const p = alongWalk(Math.min(WALK_LENGTH, Math.max(0, d)));
    const facing = outbound ? p.facing : p.facing + Math.PI;
    return {
      x: p.x + (k === 1 && !walking ? 0.9 : 0),
      y: p.y,
      z: p.z,
      facing: walking ? facing : Math.PI,
      walking,
      sitting: false,
    };
  });
  return { boat, people };
}
