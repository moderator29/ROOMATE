import { describe, expect, it } from 'vitest';
import { MOVEMENT } from '@roomate/content';
import { stepMovement, type MoverState } from '../core/movement.js';
import { moveWithCollision, type Obstacles, type Position } from './collision.js';

const R = MOVEMENT.radius;
const STEP = MOVEMENT.walkSpeed / 30;
const arena = { minX: -10, maxX: 10, minZ: -10, maxZ: 10 };

/** Where he is after walking one way for some seconds. */
function walk(from: Position, x: number, z: number, seconds: number, room: Obstacles): Position {
  let at = from;
  for (let i = 0; i < seconds * 30; i += 1) at = moveWithCollision(at, x * STEP, z * STEP, R, room);
  return at;
}

describe('a corner caught with the shoulder', () => {
  const pot: Obstacles = { arena, boxes: [{ minX: -0.25, maxX: 0.25, minZ: -0.25, maxZ: 0.25 }] };

  it("is gone round, from a hand's breadth on: he does not stop dead beside a plant", () => {
    const past = walk({ x: -2, z: -(0.25 + R - 0.1) }, 1, 0, 3, pot);
    expect(past.x).toBeGreaterThan(1);
  });

  it('is not gone through', () => {
    let at: Position = { x: -2, z: -(0.25 + R - 0.1) };
    for (let i = 0; i < 90; i += 1) {
      at = moveWithCollision(at, STEP, 0, R, pot);
      const x = at.x - Math.min(Math.max(at.x, -0.25), 0.25);
      const z = at.z - Math.min(Math.max(at.z, -0.25), 0.25);
      expect(Math.hypot(x, z)).toBeGreaterThanOrEqual(R);
    }
  });

  it('still stops him walking into the flat of it', () => {
    const at = walk({ x: -2, z: 0.1 }, 1, 0, 3, pot);
    expect(at.x).toBeLessThan(-0.25 - R + 1e-9);
    expect(at.z).toBe(0.1);
  });

  it('lets him through a door he walks at a little off its middle', () => {
    const half = R + 0.05;
    const door: Obstacles = {
      arena,
      boxes: [
        { minX: -5, maxX: -half, minZ: -0.07, maxZ: 0.07 },
        { minX: half, maxX: 5, minZ: -0.07, maxZ: 0.07 },
      ],
    };
    expect(walk({ x: 0.2, z: -1.5 }, 0, 1, 3, door).z).toBeGreaterThan(1);
    expect(walk({ x: -0.2, z: 1.5 }, 0, -1, 3, door).z).toBeLessThan(-1);
  });

  it('never lets him through a gap narrower than he is, at any pace or frame rate', () => {
    const half = R - 0.01;
    const gap: Obstacles = {
      arena,
      boxes: [
        { minX: -5, maxX: -half, minZ: -0.01, maxZ: 0.01 },
        { minX: half, maxX: 5, minZ: -0.01, maxZ: 0.01 },
      ],
    };
    for (const fps of [10, 17, 30, 60]) {
      for (let off = -0.4; off <= 0.4; off += 0.05) {
        for (let lean = -0.6; lean <= 0.6; lean += 0.2) {
          let at: Position = { x: off, z: -1 };
          const step = MOVEMENT.runSpeed / fps;
          for (let i = 0; i < 2 * fps; i += 1)
            at = moveWithCollision(at, Math.sin(lean) * step, Math.cos(lean) * step, R, gap);
          expect(
            at.z,
            `${String(fps)} fps, ${off.toFixed(2)} off, leaning ${lean.toFixed(1)}`,
          ).toBeLessThan(0);
        }
      }
    }
  });

  it('lets him step out of a thing put down on him, and only out', () => {
    expect(walk({ x: 0.5, z: 0.1 }, 1, 0, 1, pot).x).toBeGreaterThan(1);
    expect(walk({ x: 0.5, z: 0.1 }, -1, 0, 1, pot).x).toBe(0.5);
  });

  it("is the same step for whoever takes it: the player's own page and the server", () => {
    const inputs = Array.from({ length: 200 }, (_, i) => ({
      x: Math.sin(i * 0.7),
      z: Math.cos(i * 0.31),
      run: i % 3 === 0,
    }));
    const start: MoverState = { x: -0.7, z: -0.5, facing: 0, speed: 0 };
    const alone: MoverState[] = [];
    let one = start;
    for (const input of inputs) alone.push((one = stepMovement(one, input, 1 / 20, pot)));
    /* The server has others to move in between, in other rooms. */
    let two = start;
    const busy = inputs.map((input, i) => {
      walk({ x: i % 5, z: 3 }, 0, 1, 0.1, { arena, boxes: [] });
      return (two = stepMovement(two, input, 1 / 20, pot));
    });
    expect(busy).toEqual(alone);
  });
});
