/**
 * Nobody but the keeper is ever at or behind a shop counter, whatever sends
 * them there: their own walk, somebody they give room to, or a car.
 */
import { describe, expect, it } from 'vitest';
import { CROWD } from '@roomate/content';
import { outOfBlocks, type CrowdBlock } from './ground.js';
import { standClear } from './vehicles.js';

/** A shop's counter (`STREET_COUNTER` in the world package), and where its customer stands. */
const COUNTER = { width: 2.8, depth: 0.6, clear: 0.25, stand: 0.82 };

/** That counter at the origin, its front towards +z. */
const counter: CrowdBlock = {
  x: 0,
  z: 0,
  facing: 0,
  halfAlong: COUNTER.width / 2 + COUNTER.clear,
  halfThrough: COUNTER.depth / 2 + COUNTER.clear,
  behind: 1.1,
  approach: 1.4,
};
const blocks = [counter];
const front = counter.halfThrough - 1e-6;

describe('a shop counter', () => {
  it.each([-1, -0.4, 0, 0.3])('is walked round in front, coming along at %s', (lane) => {
    let was = outOfBlocks(blocks, -4, lane);
    for (let x = -4; x <= 4; x += 0.05) {
      const at = outOfBlocks(blocks, x, lane);
      if (Math.abs(x) < COUNTER.width / 2) expect(at.z).toBeGreaterThanOrEqual(front);
      /* Curving out, never jumping: a step of 5 cm along moves nobody 9 cm. */
      expect(Math.hypot(at.x - was.x, at.z - was.z)).toBeLessThan(0.09);
      was = at;
    }
  });

  it('never has a passer-by pushed behind it by the customer they step round', () => {
    const customer = { x: 0, z: COUNTER.stand };
    for (let x = -1.6; x <= 1.6; x += 0.1) {
      for (const z of [0.56, 0.7, 0.94, 1.2]) {
        const at = standClear(blocks, [], [customer], x, z);
        const inFront = Math.abs(at.x) > COUNTER.width / 2 || at.z >= front;
        expect(inFront, `${String(x)}, ${String(z)}`).toBe(true);
        const room = Math.hypot(at.x - customer.x, at.z - customer.z);
        expect(room).toBeGreaterThan(CROWD.spacing.castClearMetres * 0.8);
      }
    }
  });
});
