import { describe, expect, it } from 'vitest';
import { placesOf, sharedNormals, weldedCorners } from './crowdBake.ts';

describe('weldedCorners', () => {
  /* Two triangles of a unit quad, and a sliver whose corners sit in one cube. */
  const standing = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0.01, 0.01, 0, 0.02, 0, 0];
  const uv = [0, 0, 0.1, 0, 0.1, 0.1, 0, 0.1, 0, 0, 0, 0];
  const index = [0, 1, 2, 0, 2, 3, 0, 4, 5];

  it('keeps triangles wider than a cell and names only the model’s own vertices', () => {
    const out = weldedCorners(index, standing, uv, 0.1);
    expect(out).toEqual([0, 1, 2, 0, 2, 3]);
    expect(out.every((v) => v >= 0 && v < 6)).toBe(true);
  });

  it('drops what a coarse cell folds to a line', () => {
    expect(weldedCorners(index, standing, uv, 4)).toEqual([]);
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
