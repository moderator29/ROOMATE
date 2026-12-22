import { describe, expect, it } from 'vitest';
import { BoxGeometry, MeshBasicMaterial, Vector3 } from 'three';
import { FRONTAGE } from '@roomate/content';
import { tileGeometry } from '../perf/tileGeometry.ts';
import { marketRowFrontage, marketRowRoads } from '../world/marketRowSolid.ts';
import { frontageGeometry } from '../world/frontage/frontageParts.ts';
import { bankStretches, kerbBankGeometry } from '../world/winter/kerbSnow.ts';
import { LevelBatch, pairTiles, type LevelTile } from './levelTiles.ts';

const triangles = (tiles: readonly LevelTile[], level: 'near' | 'far'): number =>
  tiles.reduce((sum, tile) => sum + (tile[level].index?.count ?? 0) / 3, 0);

function strip(segments: number): ReturnType<typeof tileGeometry> {
  const box = new BoxGeometry(59.8, 1, 1, segments, 1, 1);
  box.translate(0, 0, 0.5);
  return tileGeometry(box.toNonIndexed(), 10);
}

describe('street pieces at two levels', () => {
  it('pairs two cuts of one strip by the ground they cover', () => {
    const tiles = pairTiles(strip(48), strip(12));
    expect(tiles).toHaveLength(6);
    for (const { near, far } of tiles) {
      const apart = near.boundingSphere?.center.distanceTo(
        far.boundingSphere?.center ?? new Vector3(Infinity),
      );
      expect(apart).toBeLessThan(3);
    }
  });

  it('draws what the camera is beside as built, and the rest plain, never both', () => {
    const tiles = [...pairTiles(strip(48), strip(12))].sort(
      (a, b) => (a.near.boundingSphere?.center.x ?? 0) - (b.near.boundingSphere?.center.x ?? 0),
    );
    const batch = new LevelBatch(tiles, new MeshBasicMaterial());
    const shownAt = (x: number): readonly boolean[] => {
      batch.look(x, 0);
      return tiles.map((_, i) => {
        const near = batch.mesh.getVisibleAt(i * 2);
        expect(batch.mesh.getVisibleAt(i * 2 + 1)).toBe(!near);
        return near;
      });
    };
    const west = shownAt(-30);
    const east = shownAt(30);
    expect(west.filter(Boolean).length).toBeGreaterThan(0);
    expect(west.filter(Boolean).length).toBeLessThan(6);
    expect([...east].reverse()).toEqual(west);
    expect(shownAt(200).some(Boolean)).toBe(false);
  });

  it('takes well over half the triangles out of the frontage and the kerb snow', () => {
    const frontage = frontageGeometry(marketRowFrontage().built, FRONTAGE.surfaceY, true).solid;
    expect(triangles(frontage, 'far')).toBeLessThan(triangles(frontage, 'near') * 0.4);
    const roads = marketRowRoads();
    /* One block of the Row is enough snow to compare. */
    const stretches = bankStretches(roads, (x, z) => x > -54 && x < -8 && z > 15 && z < 40);
    expect(stretches.length).toBeGreaterThan(0);
    const near = kerbBankGeometry(roads, stretches).bank.index?.count ?? 0;
    const far = kerbBankGeometry(roads, stretches, true).bank.index?.count ?? 0;
    expect(far).toBeLessThan(near * 0.25);
  });
});
