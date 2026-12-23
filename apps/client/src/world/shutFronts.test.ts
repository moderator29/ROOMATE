/**
 * Nobody walks into a house from its street. Number 4 is two flats with a
 * front door each, and the upper one had nothing solid behind it: a raccoon
 * walked up to it stood half inside a shut door (23 December).
 */

import { describe, expect, it } from 'vitest';
import { FERN_CLOSE_GROUND, FERN_CLOSE_LOTS, FERN_CLOSE_ORIGIN, MOVEMENT } from '@roomate/content';
import { buildObstacles, isWalkable, moveWithCollision, type Position } from '@roomate/sim';

const R = MOVEMENT.radius;
const GROUND = buildObstacles(FERN_CLOSE_GROUND);
const SIDEWAYS = [-0.6, 0, 0.6] as const;
const FPS = [10, 30, 60] as const;

describe.each([
  ['Number 4', FERN_CLOSE_LOTS.number4],
  ['Number 9', FERN_CLOSE_LOTS.number9],
  ['Glasshouse', FERN_CLOSE_LOTS.glasshouse],
] as const)('%s from the street', (_name, { house }) => {
  it('keeps the whole of him out, all along its front', () => {
    const front = house.front - FERN_CLOSE_ORIGIN.z;
    const [from, to] = house.x.map((x) => x - FERN_CLOSE_ORIGIN.x) as [number, number];
    const inside: string[] = [];
    let walked = 0;
    for (let x = from; x <= to; x += 0.1) {
      for (const aside of SIDEWAYS) {
        for (const fps of FPS) {
          let at: Position = { x, z: front + 1.2 };
          if (!isWalkable(at.x, at.z, R, GROUND)) continue;
          walked += 1;
          const step = MOVEMENT.runSpeed / fps;
          const long = Math.hypot(aside, 1);
          for (let i = 0; i < 2 * fps; i += 1)
            at = moveWithCollision(at, (aside / long) * step, -step / long, R, GROUND);
          /* Slid off its end he is in the garden beside it, which is his to walk. */
          if (at.x < from || at.x > to) continue;
          if (at.z - R < front) inside.push(`${at.x.toFixed(2)}: ${(front - at.z + R).toFixed(2)}`);
        }
      }
    }
    expect(walked).toBeGreaterThan(300);
    expect(inside).toEqual([]);
  });
});
