import { describe, expect, it } from 'vitest';
import { COAST_BEACH, COAST_BEACH_PEOPLE, COAST_LAYOUT } from '@roomate/content';
import { SEA_LEVEL, beachLayout, sandY } from './beachLayout.ts';

const B = COAST_BEACH;

describe('Gull Point beach layout', () => {
  const layout = beachLayout();

  it('is the same beach every time', () => {
    expect(beachLayout()).toEqual(layout);
  });

  it('furnishes the beach: rows of umbrellas, two loungers each, and towels', () => {
    expect(layout.umbrellas.length).toBeGreaterThan(20);
    expect(layout.loungers.length).toBe(layout.umbrellas.length * 2);
    expect(layout.towels.length).toBe(B.towels.count);
    expect(layout.walkways.length).toBe(B.stepsX.length);
  });

  it('puts everything on dry sand, between the seawall and the water', () => {
    const all = [...layout.umbrellas, ...layout.loungers, ...layout.towels, ...layout.coolers];
    for (const p of all) {
      expect(p.z).toBeLessThan(COAST_LAYOUT.seawall.edgeZ);
      expect(p.z).toBeGreaterThan(B.waterlineZ + 4);
      expect(p.y).toBeGreaterThan(SEA_LEVEL);
      expect(p.y).toBeCloseTo(sandY(p.x, p.z), 6);
    }
  });

  it('keeps the walkways, the bar, the tower and the clearing free', () => {
    const all = [...layout.umbrellas, ...layout.loungers, ...layout.towels];
    for (const p of all) {
      for (const x of B.stepsX) expect(Math.abs(p.x - x)).toBeGreaterThan(B.walkwayWidth / 2);
      expect(Math.hypot(p.x - B.lifeguard.x, p.z - B.lifeguard.z)).toBeGreaterThan(3);
      expect(Math.hypot(p.x - B.clearing.x, p.z - B.clearing.z)).toBeGreaterThan(B.clearing.radius);
    }
  });

  it('lays no two towels on top of each other', () => {
    layout.towels.forEach((a, i) => {
      layout.towels.slice(i + 1).forEach((b) => {
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(2.4);
      });
    });
  });

  it('leaves the seawall a step of a metre or so over the sand', () => {
    const drop = 0.15 - sandY(0, COAST_LAYOUT.seawall.edgeZ - 0.5);
    expect(drop).toBeGreaterThan(0.7);
    expect(drop).toBeLessThan(1.6);
    expect(COAST_BEACH_PEOPLE.swimmers).toBeGreaterThan(0);
  });
});
