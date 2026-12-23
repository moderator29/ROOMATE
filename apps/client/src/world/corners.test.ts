/**
 * Every corner that sticks out, in every room and every street a player can
 * walk: with the stick held he goes round it, at any angle and any frame
 * rate, and never through anything.
 *
 * A caught shoulder used to stop him dead (23 December): at the hall plant of
 * Studio 12A, and in the doorway to the hall of Number 4 on his way out of it.
 */

import { describe, expect, it } from 'vitest';
import { INTERIORS, MOVEMENT } from '@roomate/content';
import {
  buildObstacles,
  clearLine,
  isWalkable,
  moveWithCollision,
  type Bounds,
  type Obstacles,
  type Position,
} from '@roomate/sim';
import { coastObstacles } from './coast/play/coastGround.ts';
import { greenObstacles } from './theGreen/greenPlan.ts';
import { marketRowObstacles } from './marketRowSolid.ts';

const R = MOVEMENT.radius;
const FPS = [10, 17, 30, 60] as const;
/** Headings he walks at each corner on, and how far off its point he aims, metres. */
const HEADINGS = 20;
const OFF_M = [-0.22, 0.04, 0.22] as const;
const RUN_UP_M = 0.7;
/** Seconds the stick is held. */
const HELD_S = 0.8;
/** A way on counts as a way on within this much of where the stick points: 60 degrees. */
const AWAY = 0.5;

const PLACES: readonly (readonly [string, Obstacles])[] = [
  ...Object.entries(INTERIORS).map(([place, room]) => [place, buildObstacles(room)] as const),
  ['Market Row', marketRowObstacles()],
  ['Gull Point', coastObstacles()],
  ['The Green', greenObstacles()],
  ['The Green in winter', greenObstacles(true)],
];

/** What stands within reach of a spot, so a street is not asked whole at every step. */
function around({ boxes, arena }: Obstacles, x: number, z: number): Obstacles {
  const reach = 2.5;
  return {
    arena,
    boxes: boxes.filter(
      (box) =>
        box.minX < x + reach &&
        box.maxX > x - reach &&
        box.minZ < z + reach &&
        box.maxZ > z - reach,
    ),
  };
}

interface Corner {
  readonly x: number;
  readonly z: number;
  /** Out of the box, across each of its sides. */
  readonly outX: 1 | -1;
  readonly outZ: 1 | -1;
}

function cornersOf(box: Bounds): readonly Corner[] {
  return [
    { x: box.minX, z: box.minZ, outX: -1, outZ: -1 },
    { x: box.maxX, z: box.minZ, outX: 1, outZ: -1 },
    { x: box.minX, z: box.maxZ, outX: -1, outZ: 1 },
    { x: box.maxX, z: box.maxZ, outX: 1, outZ: 1 },
  ];
}

/** Somewhere he could go on to, standing here with the stick held that way. */
function wayOn(at: Position, x: number, z: number, step: number, room: Obstacles): boolean {
  for (let k = 0; k < 48; k += 1) {
    const turn = (k / 48) * Math.PI * 2;
    const [ux, uz] = [Math.sin(turn), Math.cos(turn)];
    if (ux * x + uz * z < AWAY) continue;
    if (clearLine(at, { x: at.x + ux * step, z: at.z + uz * step }, R, room)) return true;
  }
  return false;
}

/** Walks at one corner every way there is, and says what went wrong. */
function walkAt(corner: Corner, room: Obstacles, faults: string[]): number {
  let tried = 0;
  for (let k = 0; k < HEADINGS; k += 1) {
    const turn = ((k + 0.37) / HEADINGS) * Math.PI * 2;
    const [x, z] = [Math.sin(turn), Math.cos(turn)];
    for (const off of OFF_M) {
      for (const fps of FPS) {
        const pace = tried % 2 === 0 ? MOVEMENT.walkSpeed : MOVEMENT.runSpeed;
        const step = pace / fps;
        let at: Position = {
          x: corner.x - x * RUN_UP_M + z * off,
          z: corner.z - z * RUN_UP_M - x * off,
        };
        if (!isWalkable(at.x, at.z, R, room)) continue;
        tried += 1;
        const note = (what: string): void => {
          if (faults.length < 6)
            faults.push(
              `${what} at ${at.x.toFixed(3)},${at.z.toFixed(3)}, heading ${turn.toFixed(2)}, ${String(fps)} fps`,
            );
        };
        let stood = false;
        for (let i = 0; i < HELD_S * fps; i += 1) {
          const to = moveWithCollision(at, x * step, z * step, R, room);
          const on = (to.x - at.x) * x + (to.z - at.z) * z;
          if (on < -1e-9) note('pushed back');
          if (Math.hypot(to.x - at.x, to.z - at.z) > step + 1e-9) note('thrown');
          if (!isWalkable(to.x, to.z, R, room)) note('inside something');
          /* Each side on its own, as he slides, or the one line round the corner. */
          const slid = { x: to.x, z: at.z };
          if (
            !clearLine(at, to, R, room) &&
            !(clearLine(at, slid, R, room) && clearLine(slid, to, R, room))
          )
            note('through something');
          /* One short step as he meets it is him leaning into it; two are him standing there. */
          const slow = Math.hypot(to.x - at.x, to.z - at.z) < step * 0.1;
          if (slow && stood && wayOn(at, x, z, step, room)) note('stuck');
          stood = slow;
          at = to;
        }
      }
    }
  }
  return tried;
}

describe('a corner that sticks out', () => {
  it.each(PLACES)(
    'is gone round, never through, in %s',
    (_, whole) => {
      const faults: string[] = [];
      let tried = 0;
      for (const box of whole.boxes) {
        for (const corner of cornersOf(box)) {
          const spot = {
            x: corner.x + corner.outX * (R + 0.02),
            z: corner.z + corner.outZ * (R + 0.02),
          };
          const room = around(whole, corner.x, corner.z);
          if (!isWalkable(spot.x, spot.z, R, room)) continue;
          tried += walkAt(corner, room, faults);
        }
      }
      expect(tried).toBeGreaterThan(0);
      expect(faults).toEqual([]);
    },
    120_000,
  );
});

describe('where he used to be left standing', () => {
  /** Where he is after the stick is held one way for a second and a half, at 30 frames a second. */
  function held(place: string, from: Position, x: number, z: number): Position {
    const room = PLACES.find(([name]) => name.endsWith(place))?.[1];
    if (room === undefined) throw new Error(`no ${place}`);
    const step = MOVEMENT.walkSpeed / 30;
    let at = from;
    for (let i = 0; i < 45; i += 1) at = moveWithCollision(at, x * step, z * step, R, room);
    return at;
  }

  it('past the hall plant of Studio 12A', () => {
    expect(held('/12a', { x: 4.5, z: 3.2 }, 1, 0).x).toBeGreaterThan(6.2);
  });

  it('in the doorway to the hall of Number 4', () => {
    expect(held('/number-4/f0', { x: 3.6, z: 6 }, -1, 0).x).toBeLessThan(1.5);
  });
});
