import { describe, expect, it } from 'vitest';
import { weldedCorners } from './crowdBake.ts';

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
