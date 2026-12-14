import { describe, expect, it } from 'vitest';
import { EXAMPLE_POOL, MOVEMENT, POOL_KIT, poolFromRect, type PoolDef } from '@roomate/content';
import { circleHitsBounds, moveWithCollision, type Obstacles } from '../world/collision.js';
import {
  poolAnchors,
  poolDepthAt,
  poolFootprint,
  poolLights,
  poolLoungers,
  poolObstacles,
  poolProblems,
  poolSwimmable,
  poolWater,
  rippleRings,
} from './pool.js';

const POOLS: readonly PoolDef[] = [
  EXAMPLE_POOL,
  poolFromRect('lap', { x: 4, z: -3, width: 3, depth: 14 }, 1.6),
  poolFromRect('plunge', { x: 0, z: 0, width: 3, depth: 3 }, 1.2, { loungers: 0 }),
];

describe('the pool kit', () => {
  it('gives every pool coping, and a way out', () => {
    for (const pool of POOLS) {
      expect(poolProblems(pool), pool.id).toEqual([]);
      expect(pool.coping).toBeGreaterThanOrEqual(POOL_KIT.copingMin);
      expect(pool.coping).toBeLessThanOrEqual(POOL_KIT.copingMax);
      expect(pool.exits.length).toBeGreaterThan(0);
      expect(pool.exits.some((exit) => exit.kind === 'steps')).toBe(true);
    }
  });

  it('says what is wrong with a pool that has neither', () => {
    const bare: PoolDef = { ...EXAMPLE_POOL, coping: 0, exits: [] };
    const problems = poolProblems(bare).join(' ');
    expect(problems).toContain('coping');
    expect(problems).toContain('no way out');
  });

  it('refuses steps on an infinity edge', () => {
    const wrong: PoolDef = { ...EXAMPLE_POOL, exits: [{ kind: 'steps', side: 'north', along: 0 }] };
    expect(poolProblems(wrong).join(' ')).toContain('infinity edge');
  });

  it('is walked round, not through, and its coping is walked on', () => {
    const obstacles: Obstacles = {
      boxes: poolObstacles(EXAMPLE_POOL),
      arena: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 },
    };
    let at = { x: -9, z: 0 };
    for (let i = 0; i < 400; i += 1)
      at = moveWithCollision(at, 0.05, 0, MOVEMENT.radius, obstacles);
    expect(at.x).toBeLessThan(poolWater(EXAMPLE_POOL).minX);
    /* He stopped on the coping, which is inside the pool's footprint. */
    expect(at.x).toBeGreaterThan(poolFootprint(EXAMPLE_POOL).minX);
  });

  it('puts every swim anchor on dry coping, facing the water', () => {
    for (const pool of POOLS) {
      const water = poolWater(pool);
      for (const anchor of poolAnchors(pool)) {
        expect(
          circleHitsBounds(anchor.x, anchor.z, MOVEMENT.radius, water),
          `${pool.id} ${anchor.kind}`,
        ).toBe(false);
        const toWaterX = anchor.waterX - anchor.x;
        const toWaterZ = anchor.waterZ - anchor.z;
        const faceX = Math.sin(anchor.facing);
        const faceZ = Math.cos(anchor.facing);
        expect(faceX * toWaterX + faceZ * toWaterZ).toBeGreaterThan(0);
        expect(anchor.waterX).toBeGreaterThan(water.minX);
        expect(anchor.waterX).toBeLessThan(water.maxX);
        expect(anchor.waterZ).toBeGreaterThan(water.minZ);
        expect(anchor.waterZ).toBeLessThan(water.maxZ);
      }
    }
  });

  it('slopes from the shallow end to the deep end', () => {
    const water = poolWater(EXAMPLE_POOL);
    expect(poolDepthAt(EXAMPLE_POOL, water.minX, 0)).toBeCloseTo(EXAMPLE_POOL.shallow, 5);
    expect(poolDepthAt(EXAMPLE_POOL, water.maxX, 0)).toBeCloseTo(EXAMPLE_POOL.deep, 5);
    expect(poolSwimmable(EXAMPLE_POOL, water.maxX - 1, 0)).toBe(true);
    expect(poolSwimmable(EXAMPLE_POOL, water.maxX + 1, 0)).toBe(false);
  });

  it('puts the steps at the shallow end', () => {
    for (const pool of POOLS) {
      const steps = poolAnchors(pool).find((anchor) => anchor.kind === 'steps');
      if (steps === undefined) throw new Error('no steps');
      expect(poolDepthAt(pool, steps.waterX, steps.waterZ)).toBeLessThan(
        (pool.shallow + pool.deep) / 2 + 0.01,
      );
    }
  });

  it('sets loungers and lights clear of the water and of each other', () => {
    for (const pool of POOLS) {
      const footprint = poolFootprint(pool);
      const loungers = poolLoungers(pool);
      expect(loungers.length).toBeLessThanOrEqual(pool.loungers);
      for (const spot of loungers) {
        const inside =
          spot.x > footprint.minX &&
          spot.x < footprint.maxX &&
          spot.z > footprint.minZ &&
          spot.z < footprint.maxZ;
        expect(inside, pool.id).toBe(false);
      }
      for (let i = 1; i < loungers.length; i += 1) {
        const a = loungers[i - 1];
        const b = loungers[i];
        if (a === undefined || b === undefined) continue;
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(
          POOL_KIT.lounger.width + 0.3,
        );
      }
      expect(poolLights(pool)).toHaveLength(pool.lights);
    }
  });

  it('ripples outward and dies away', () => {
    expect(rippleRings(-1)).toEqual([]);
    const early = rippleRings(0.4);
    const late = rippleRings(1.8);
    expect(early.length).toBeGreaterThan(0);
    expect(late[0]?.radius ?? 0).toBeGreaterThan(early[0]?.radius ?? 0);
    expect(late[0]?.strength ?? 1).toBeLessThan(early[0]?.strength ?? 0);
    expect(rippleRings(POOL_KIT.rippleSeconds + 0.1)).toEqual([]);
  });
});
