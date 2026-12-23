import { describe, expect, it } from 'vitest';
import { patchesOf, skinFor } from './thinFigure.ts';

/* Two squares side by side, the seam between them split: patch 0 to 3, and patch 4 to 7. */
const POINTS = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 2, 0, 0, 2, 1, 0, 1, 1, 0];
const CORNERS = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7];

describe('the thinned figure keeps to one patch of the texture', () => {
  it('knows the patches by their triangles', () => {
    expect([...patchesOf(CORNERS, 8)]).toEqual([0, 0, 0, 0, 4, 4, 4, 4]);
  });

  it('colours all of a triangle from the patch under its middle', () => {
    /* Its first corner was joined from the left square; it covers the right one. */
    expect(skinFor([1, 5, 6], CORNERS, POINTS, 0.1)).toEqual([4, 5, 6]);
  });

  it('gives a corner far outside its patch the colour of the middle, never another patch', () => {
    const skin = skinFor([0, 5, 6], CORNERS, POINTS, 0.1);
    expect(skin.every((v) => v >= 4)).toBe(true);
  });
});
