import { describe, expect, it } from 'vitest';
import { HERO_CORNER } from '@roomate/content';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { heroBuildings, heroEdges, heroShops, heroWindows, homeDoor } from './heroLayout.ts';

const home = MARKET_ROW_LAYOUT.buildings.find((b) => b.id === HERO_CORNER.home);
const windows = heroWindows(MARKET_ROW_LAYOUT);

describe('the hero corner, laid out', () => {
  it('takes in Number 14 and its neighbours, and nobody across the street', () => {
    const ids = heroBuildings(MARKET_ROW_LAYOUT).map((b) => b.id);
    expect(ids).toContain(HERO_CORNER.home);
    expect(ids.length).toBeGreaterThan(2);
    expect(ids.length).toBeLessThan(12);
  });

  it('fits a window on every face of Number 14, each facing out of its own wall', () => {
    if (home === undefined) throw new Error('no Number 14');
    const mine = windows.filter((w) => w.id.startsWith(`${home.id}:`));
    const facings = new Set(
      mine.map((w) => Math.round((((w.yaw % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) * 100)),
    );
    expect(facings.size).toBe(4);
    for (const w of mine) {
      /* A step out of the wall along its yaw leaves the footprint. */
      const x = w.x + Math.sin(w.yaw) * 0.3 - home.x;
      const z = w.z + Math.cos(w.yaw) * 0.3 - home.z;
      expect(Math.abs(x) > home.width / 2 || Math.abs(z) > home.depth / 2).toBe(true);
    }
  });

  it('leaves the ground floor clear where the shopfronts and the door are', () => {
    if (home === undefined) throw new Error('no Number 14');
    const door = homeDoor(MARKET_ROW_LAYOUT);
    expect(door?.x).toBeCloseTo(home.x, 3);
    expect(door?.z).toBeCloseTo(home.z + home.depth / 2, 3);
    const shops = heroShops(MARKET_ROW_LAYOUT);
    expect(shops).toHaveLength(2);
    const ground = windows.filter(
      (w) => w.id.startsWith(`${home.id}:`) && w.y < home.floorHeight && Math.abs(w.yaw) < 0.01,
    );
    for (const w of ground) {
      for (const shop of [
        ...shops,
        { x: door?.x ?? 0, width: HERO_CORNER.entrance.canopy.width },
      ]) {
        expect(Math.abs(w.x - shop.x)).toBeGreaterThan(shop.width / 2);
      }
    }
  });

  it('lights some rooms and leaves others dark', () => {
    const share = windows.filter((w) => w.lit).length / windows.length;
    expect(share).toBeGreaterThan(0.3);
    expect(share).toBeLessThan(0.8);
  });

  it('runs a cornice along all four top edges of each hero building', () => {
    expect(heroEdges(MARKET_ROW_LAYOUT)).toHaveLength(heroBuildings(MARKET_ROW_LAYOUT).length * 4);
  });
});
