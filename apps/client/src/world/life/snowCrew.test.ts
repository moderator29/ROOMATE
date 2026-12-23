import { describe, expect, it } from 'vitest';
import { MARKET_ROW, MARKET_ROW_MARKET, SNOW_CREW } from '@roomate/content';
import { outOfBlocks, type CrowdPerson } from '@roomate/sim';
import { crowdGroundFor, generateDistrict } from '@roomate/world';
import { createSnowCrew } from './snowCrew.ts';

const layout = generateDistrict(MARKET_ROW);
const ground = crowdGroundFor(layout, MARKET_ROW_MARKET);

describe('the snow crew on Market Row', () => {
  const crew = createSnowCrew(MARKET_ROW.seed, ground);
  const near: CrowdPerson[] = [];
  crew.near({ x: -18, z: 18 }, near);

  it('has somebody clearing a step near Number 14, in hi-vis, with a brush', () => {
    expect(near.length).toBeGreaterThan(0);
    for (const p of near.filter(({ id }) => id.startsWith('snow-crew:'))) {
      expect(p.workwear).toBe(SNOW_CREW.workwear);
      expect(p.carry).toBe('sweeping');
    }
  });

  it('clears some doors, not all of them, and the same ones every time', () => {
    const again: CrowdPerson[] = [];
    createSnowCrew(MARKET_ROW.seed, ground).near({ x: -18, z: 18 }, again);
    expect(again.map((p) => p.id)).toEqual(near.map((p) => p.id));
    expect(crew.capacity).toBeLessThan(ground.stations.length);
  });

  it('has two neighbours brushing the same heap at each other, out of the middle of the pavement', () => {
    const [a, b] = near.filter(({ id }) => id.startsWith('snow-feud:'));
    if (a === undefined || b === undefined) throw new Error('nobody is at it');
    for (const [me, other] of [
      [a, b],
      [b, a],
    ] as const) {
      const dx = other.x - me.x;
      const dz = other.z - me.z;
      const ahead = (Math.sin(me.facing) * dx + Math.cos(me.facing) * dz) / Math.hypot(dx, dz);
      expect(ahead).toBeGreaterThan(0.99);
      /* The kerb is at 19.4: room for two to pass behind them. */
      expect(19.4 - me.z).toBeGreaterThan(2);
    }
    /* From the door, further along the same wall, both are seen. */
    expect(Math.abs(a.z - b.z)).toBeGreaterThan(0.35);
  });

  it('never stands anybody in a stall or a parked car', () => {
    for (const p of near) {
      const out = outOfBlocks(ground.blocks, p.x, p.z);
      expect(Math.hypot(out.x - p.x, out.z - p.z)).toBeLessThan(0.05);
    }
  });
});
