import { describe, expect, it } from 'vitest';
import { MARKET_ROW, DOWNTOWN_TOWERS, SKYLINE_TOWERS } from '@roomate/content';
import { generateDistrict } from './generate.js';
import {
  districtTowers,
  skylineRing,
  streetRunOuts,
  towerBoxes,
  towerObstacles,
} from './towers.js';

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

describe('the tower rebuild (15 December)', () => {
  const towers = districtTowers(generateDistrict(MARKET_ROW));

  it('makes the tallest tower the diagrid hero with a lit lantern', () => {
    const heroes = towers.filter((tower) => tower.facade === 'diagrid');
    expect(heroes).toHaveLength(1);
    const top = (tower: (typeof towers)[number]): number =>
      tower.tiers[tower.tiers.length - 1]?.top ?? 0;
    const hero = heroes[0];
    expect(hero?.crown).toBe('lantern');
    expect(Math.max(...towers.map(top))).toBe(hero === undefined ? -1 : top(hero));
  });

  it('builds downtown in glass and stone-and-glass only', () => {
    for (const tower of towers) {
      expect(['curtain', 'stoneglass', 'fins', 'diagrid']).toContain(tower.facade);
    }
  });

  it('cuts the corners of some towers and not others', () => {
    const cut = towers.filter((tower) => (tower.tiers[0]?.chamfer ?? 0) > 0);
    expect(cut.length).toBeGreaterThan(0);
    expect(cut.length).toBeLessThan(towers.length);
  });

  it('gives every near tower a lit lobby at the pavement', () => {
    for (const tower of towers) {
      const boxes = towerBoxes(tower);
      expect(boxes.some((box) => box.facade === 'shopfront' && box.base === 0)).toBe(true);
    }
  });
});

describe('the roads out of the district', () => {
  const roads = streetRunOuts(layout, 170);
  const ring = skylineRing(layout.bounds, undefined, roads);

  it('runs every street on past the edge, both ends', () => {
    expect(roads).toHaveLength(layout.streets.length * 2);
  });

  it('keeps the skyline off them, so a street ends between towers and not in one', () => {
    for (const tower of ring) {
      for (const tier of tower.tiers) {
        for (const road of roads) {
          const apart =
            tier.maxX <= road.minX ||
            road.maxX <= tier.minX ||
            tier.maxZ <= road.minZ ||
            road.maxZ <= tier.minZ;
          expect(apart).toBe(true);
        }
      }
    }
    expect(ring.length).toBeGreaterThan(SKYLINE_TOWERS.count * 0.6);
  });
});
