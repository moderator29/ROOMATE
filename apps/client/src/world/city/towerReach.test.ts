import { describe, expect, it } from 'vitest';
import { GRAPHICS_TIERS } from '@roomate/content';
import { MARKET_ROW_CITY_BOXES, MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { towerGeometries, type TowerGeometries } from './towerGeometry.ts';
import { beyondReach } from './towerReach.ts';

const triangles = ({ metal, matte, stone }: TowerGeometries): number =>
  [...metal, ...matte, ...stone].reduce((sum, tile) => sum + (tile.index?.count ?? 0) / 3, 0);

describe('towers nobody gets near', () => {
  const far = beyondReach(MARKET_ROW_LAYOUT, GRAPHICS_TIERS.mid.towerReliefM);

  it('never counts a tower of the district itself', () => {
    const { buildings } = MARKET_ROW_LAYOUT;
    const inside = MARKET_ROW_CITY_BOXES.filter((box) =>
      buildings.some((b) => b.x > box.minX && b.x < box.maxX && b.z > box.minZ && b.z < box.maxZ),
    );
    expect(inside.length).toBeGreaterThan(0);
    expect(inside.some(far)).toBe(false);
  });

  it('is nobody at all on the high tier', () => {
    const none = beyondReach(MARKET_ROW_LAYOUT, GRAPHICS_TIERS.high.towerReliefM);
    expect(MARKET_ROW_CITY_BOXES.some(none)).toBe(false);
  });

  it('halves the relief, and leaves every painted wall standing', () => {
    const full = towerGeometries(MARKET_ROW_CITY_BOXES);
    const plain = towerGeometries(MARKET_ROW_CITY_BOXES, far);
    expect(triangles(plain)).toBeLessThan(triangles(full) / 2);
    const walls = (g: TowerGeometries): number =>
      [...g.facades.values()].flat().reduce((sum, tile) => sum + (tile.index?.count ?? 0), 0);
    expect(walls(plain)).toBe(walls(full));
  });
});
