import { describe, expect, it } from 'vitest';
import { MARKET_ROW, DOWNTOWN_TOWERS, SKYLINE_TOWERS } from '@roomate/content';
import { generateDistrict } from './generate.js';
import { districtTowers, skylineRing, towerBoxes, towerObstacles } from './towers.js';

const layout = generateDistrict(MARKET_ROW);

describe('downtown towers', () => {
  const towers = districtTowers(layout);

  it('stands towers in most of the blocks, never on the square', () => {
    expect(towers.length).toBeGreaterThanOrEqual(Math.floor(layout.blocks.length * 0.5));
    for (const tower of towers) {
      expect(tower.id.startsWith(layout.square?.blockId ?? 'none')).toBe(false);
    }
  });

  it('is a city: every tower is at least eighteen storeys', () => {
    for (const tower of towers) {
      const top = Math.max(...tower.tiers.map((tier) => tier.top));
      expect(top).toBeGreaterThanOrEqual(DOWNTOWN_TOWERS.minFloors * DOWNTOWN_TOWERS.storey - 0.01);
    }
  });

  it('keeps every tower behind the shops, set back from each street edge', () => {
    for (const tower of towers) {
      const block = layout.blocks.find((b) => tower.id === `${b.id}-tower`);
      expect(block).toBeDefined();
      if (block === undefined) continue;
      for (const tier of tower.tiers) {
        expect(tier.minX).toBeGreaterThanOrEqual(block.x + DOWNTOWN_TOWERS.setback - 0.01);
        expect(tier.maxX).toBeLessThanOrEqual(
          block.x + block.width - DOWNTOWN_TOWERS.setback + 0.01,
        );
        expect(tier.minZ).toBeGreaterThanOrEqual(block.z + DOWNTOWN_TOWERS.setback - 0.01);
        expect(tier.maxZ).toBeLessThanOrEqual(
          block.z + block.depth - DOWNTOWN_TOWERS.setback + 0.01,
        );
      }
    }
  });

  it('steps each stage back inside the one below', () => {
    for (const tower of towers) {
      tower.tiers.forEach((tier, index) => {
        const below = tower.tiers[index - 1];
        if (below === undefined) return;
        expect(tier.base).toBeCloseTo(below.top);
        expect(tier.minX).toBeGreaterThanOrEqual(below.minX);
        expect(tier.maxX).toBeLessThanOrEqual(below.maxX);
      });
    }
  });

  it('is the same city on every device', () => {
    expect(districtTowers(generateDistrict(MARKET_ROW))).toEqual(towers);
  });

  it('blocks a raccoon at the foot of each tower', () => {
    expect(towerObstacles(towers)).toHaveLength(towers.length);
  });
});

describe('the skyline ring', () => {
  const ring = skylineRing(layout.bounds);

  it('fills the horizon with skyscrapers', () => {
    expect(ring.length).toBeGreaterThan(SKYLINE_TOWERS.count * 0.6);
    const tall = ring.filter((t) => Math.max(...t.tiers.map((x) => x.top)) > 150);
    expect(tall.length).toBeGreaterThan(5);
  });

  it('never stands two towers in one another', () => {
    const feet = ring.map((t) => t.tiers[0]);
    feet.forEach((a, i) => {
      feet.slice(i + 1).forEach((b) => {
        if (a === undefined || b === undefined) return;
        const apart = a.maxX <= b.minX || b.maxX <= a.minX || a.maxZ <= b.minZ || b.maxZ <= a.minZ;
        expect(apart).toBe(true);
      });
    });
  });

  it('crowns every tower', () => {
    for (const tower of ring.slice(0, 40)) {
      const boxes = towerBoxes(tower);
      const top = Math.max(...tower.tiers.map((t) => t.top));
      expect(boxes.some((box) => box.kind !== 'facade' && box.base >= top)).toBe(true);
    }
  });
});
