import { describe, expect, it } from 'vitest';
import { BoxGeometry, type BufferGeometry, MeshBasicMaterial } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tileGeometry } from '../perf/tileGeometry.ts';
import { batchTiles } from './TileBatch.tsx';

/** Two boxes far apart; only the first has a UV that says anything. */
function twoBoxes(): BufferGeometry {
  const near = new BoxGeometry(2, 2, 2);
  const far = new BoxGeometry(2, 2, 2).translate(100, 0, 0);
  const uv = far.getAttribute('uv');
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, 0, 0);
  return mergeGeometries([near, far]);
}

describe('tiles in one batch', () => {
  const tiles = tileGeometry(twoBoxes(), 32);
  const batch = batchTiles(tiles, new MeshBasicMaterial());

  it('gives every tile the same attributes, though one tile has an empty UV', () => {
    expect(tiles.length).toBeGreaterThan(1);
    for (const tile of tiles)
      expect(Object.keys(tile.attributes).sort()).toEqual(['normal', 'position', 'uv']);
  });

  it('holds every tile, each still culled on its own', () => {
    expect(batch.instanceCount).toBe(tiles.length);
    expect(batch.perObjectFrustumCulled).toBe(true);
  });

  it('knows how far it reaches, so the whole batch is not culled by mistake', () => {
    expect(batch.boundingSphere?.radius ?? 0).toBeGreaterThan(50);
  });
});
