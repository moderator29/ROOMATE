/**
 * The terrace on Market Row's square: full on a bright afternoon, thinner
 * under cloud, empty in the rain and at night, talking at shared tables,
 * and never on a stool somebody from the crowd is already sat on.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW, MARKET_ROW_MARKET, TERRACE_SITTERS } from '@roomate/content';
import type { CrowdPerson } from '@roomate/sim';
import { crowdGroundFor, generateDistrict } from '@roomate/world';
import { createTerrace } from './terrace.ts';

const layout = generateDistrict(MARKET_ROW);
const ground = crowdGroundFor(layout, MARKET_ROW_MARKET);
const stools = ground.stations.filter((s) => s.kind === 'cafe');
const first = stools[0];
const viewer = first === undefined ? { x: 0, z: 0 } : { x: first.x, z: first.z };

function sitters(
  hour: number,
  weather: 'bright' | 'overcast' | 'rain',
  others: CrowdPerson[] = [],
) {
  const terrace = createTerrace(MARKET_ROW.seed, ground);
  const out: CrowdPerson[] = [];
  terrace.near({ viewer, hour, weather, others }, out);
  return out;
}

describe('sitting out on the terrace', () => {
  it('has stools to sit on', () => {
    expect(stools.length).toBeGreaterThan(3);
  });

  it('fills on a bright afternoon, less under cloud, and not at all in the rain or at night', () => {
    const bright = sitters(14, 'bright').length;
    expect(bright).toBeGreaterThan(0);
    expect(sitters(14, 'overcast').length).toBeLessThan(bright);
    expect(sitters(14, 'rain')).toHaveLength(0);
    expect(sitters(TERRACE_SITTERS.hours.to + 1, 'bright')).toHaveLength(0);
  });

  it('sits them on the stool, at the stool height, with tablemates talking', () => {
    const out = sitters(14, 'bright');
    for (const p of out) {
      const stool = stools.find((s) => p.id === `terrace:${s.id}`);
      expect(stool).toBeDefined();
      expect(p.activity).toBe('sitting');
      expect(p.seatY).toBe(stool?.seatY);
      if (p.talk !== undefined) {
        expect(p.talk.members.length).toBeGreaterThan(1);
        expect(p.talk.members).toContain(p.id);
      }
    }
  });

  it('leaves a stool to somebody from the crowd already on it', () => {
    const out = sitters(14, 'bright');
    const taken = out[0];
    if (taken === undefined) throw new Error('nobody out');
    const again = sitters(14, 'bright', [{ ...taken, id: 'citizen:1' }]);
    expect(again.some((p) => p.id === taken.id)).toBe(false);
  });
});
