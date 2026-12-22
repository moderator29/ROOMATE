import { describe, expect, it } from 'vitest';
import { MeshBasicMaterial } from 'three';
import { GRAPHICS_TIERS, TOWER_RELIEF_NEAR_M } from '@roomate/content';
import { LevelBatch } from '../../render/levelTiles.ts';
import { MARKET_ROW_CITY_BOXES, MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { towerGeometries, type TowerGeometries } from './towerGeometry.ts';
import { beyondReach } from './towerReach.ts';

const triangles = ({ metal, matte, relief }: TowerGeometries): number =>
  [...metal, ...matte, ...relief.metal, ...relief.matte, ...relief.stone].reduce(
    (sum, tile) => sum + (tile.index?.count ?? 0) / 3,
    0,
  );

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

  it('draws what stands proud of a wall only on the ones near the camera', () => {
    const { relief } = towerGeometries(MARKET_ROW_CITY_BOXES, far);
    const tiles = [...relief.metal, ...relief.stone].map((near) => ({ near, far: null }));
    const batch = new LevelBatch(tiles, new MeshBasicMaterial(), TOWER_RELIEF_NEAR_M);
    expect(batch.shown()).toBe(0);
    const all = tiles.reduce((sum, { near }) => sum + (near.index?.count ?? 0) / 3, 0);
    batch.look(-45, 18);
    expect(batch.shown()).toBeGreaterThan(1000);
    expect(batch.shown()).toBeLessThan(all / 2);
  });
});
