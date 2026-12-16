import { describe, expect, it } from 'vitest';
import { STREET_MOTION, STREET_WALL } from '@roomate/content';
import { onStreetWall, streetWallHeight } from '@roomate/world';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import {
  CLOTH_BILLOW,
  CLOTH_STILL,
  CLOTH_SWING,
  chimneyParts,
  chimneySpots,
  facadeCloth,
} from './FacadeLife.tsx';

describe('life on the street wall', () => {
  const cloth = facadeCloth(MARKET_ROW_LAYOUT);
  const wall = MARKET_ROW_LAYOUT.buildings.filter(onStreetWall);

  it('hangs washing on some lines and blows curtains out of some windows, never all', () => {
    const garments = cloth.filter((c) => c.kind === CLOTH_SWING);
    const curtains = cloth.filter((c) => c.kind === CLOTH_BILLOW);
    expect(garments.length).toBeGreaterThan(0);
    expect(curtains.length).toBeGreaterThan(0);
    expect(curtains.length).toBeLessThan(wall.length);
    /* Every curtain has its open window behind it. */
    expect(cloth.filter((c) => c.kind === CLOTH_STILL).length).toBeGreaterThanOrEqual(
      curtains.length,
    );
  });

  it('keeps it all on the upper floors, above the shops, below the roof', () => {
    const top = Math.max(...wall.map(streetWallHeight));
    for (const c of cloth) {
      expect(c.y - c.drop).toBeGreaterThan(STREET_WALL.podium);
      expect(c.y).toBeLessThan(top);
    }
  });

  it('puts the same stacks on the roofs every load, smoke rising from their tops', () => {
    const spots = chimneySpots(MARKET_ROW_LAYOUT);
    expect(spots.length).toBeGreaterThan(0);
    expect(spots.length).toBeLessThan(wall.length);
    const parts = chimneyParts(MARKET_ROW_LAYOUT);
    parts.forEach((part, i) => {
      expect(part.y + part.sy / 2).toBeCloseTo(spots[i]?.y ?? 0, 5);
      expect(part.colour).toBe(STREET_MOTION.chimney.colour);
    });
    expect(chimneySpots(MARKET_ROW_LAYOUT)).toEqual(spots);
  });
});
