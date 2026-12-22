import { join, resolve } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Object3D } from 'three';
import { CROWD_LOD, CROWD_MODEL_IDS } from '@roomate/content';
import { describe, expect, it } from 'vitest';
import { farUrl } from './crowdCasting.ts';
import { placesOf, sharedNormals, skinned, thinOf } from './crowdBake.ts';

describe('the figure furthest off', () => {
  const root = resolve(import.meta.dirname, '../../../public');

  it.each(CROWD_MODEL_IDS)(
    '%s carries it, thinner than the far copy and over its points',
    async (id) => {
      const io = new NodeIO()
        .registerExtensions(ALL_EXTENSIONS)
        .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
      await MeshoptDecoder.ready;
      const doc = await io.read(join(root, farUrl(id)));
      const [mesh] = doc.getRoot().listMeshes();
      const points = mesh?.listPrimitives()[0]?.getAttribute('POSITION')?.getCount() ?? 0;
      const { at: thin, skin } = thinOf(
        Object.assign(new Object3D(), { userData: mesh?.getExtras() }),
      );
      expect(skin).toHaveLength(thin.length);
      expect(thin.length / 3).toBeGreaterThan(CROWD_LOD.liteTriangles * 0.8);
      expect(thin.length / 3).toBeLessThanOrEqual(CROWD_LOD.liteTriangles);
      expect([...thin, ...skin].every((v) => Number.isInteger(v) && v >= 0 && v < points)).toBe(
        true,
      );
    },
  );
});

describe('a corner that stands at one point and is coloured from another', () => {
  it('is the other itself where a seam split them, and one point more where not', () => {
    /* Points 0 and 2 are one place. */
    const { corners, extra } = skinned({ at: [0, 1, 0, 1], skin: [2, 1, 1, 1] }, [0, 1, 0]);
    expect(corners).toEqual([2, 1, 3, 1]);
    expect(extra).toEqual([{ at: 0, skin: 1 }]);
  });
});

/* 22 December: the queue in the mall, seven metres off, was all facets. */
describe('sharedNormals', () => {
  /* A ridge of two slopes, its two middle points split by a texture's seam. */
  const ridge = Float32Array.from([
    -1, 0, 0, 0, 1, 0, 0, 1, 1, -1, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1,
  ]);
  const corners = [0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6];

  it('finds the points a seam has split', () => {
    expect([...placesOf(ridge)]).toEqual([0, 1, 2, 3, 1, 5, 6, 2]);
  });

  it('lights both sides of a seam alike', () => {
    const normals = sharedNormals(ridge, corners, placesOf(ridge));
    const facing = (from: Float32Array, v: number): number[] => [
      ...from.subarray(v * 3, v * 3 + 3),
    ];
    expect(facing(normals, 4)).toEqual(facing(normals, 1));
    expect(facing(normals, 7)).toEqual(facing(normals, 2));
    expect(normals[1 * 3 + 1]).toBeGreaterThan(0.9);
    /* Each on its own, as it was: the two sides face apart. */
    const alone = sharedNormals(
      ridge,
      corners,
      Int32Array.from({ length: 8 }, (_, i) => i),
    );
    expect((alone[4 * 3] ?? 0) - (alone[1 * 3] ?? 0)).toBeGreaterThan(1);
  });
});
