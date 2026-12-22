/** The switch: with the rule off, a far copy is drawn wherever it was drawn before. */
import { describe, expect, it, vi } from 'vitest';
import { Object3D, PerspectiveCamera, Vector3 } from 'three';

vi.mock('@roomate/content', async (load) => {
  const real = await load<typeof import('@roomate/content')>();
  const { CROWD_LOD } = real;
  return {
    ...real,
    CROWD_LOD: { ...CROWD_LOD, farFromLens: { ...CROWD_LOD.farFromLens, on: false } },
  };
});

const { farSolid, lensIn } = await import('./farCopy.ts');

describe('the far copy with its rule off', () => {
  it('is whole at once, however close the lens', () => {
    for (const metres of [0.5, 5, 6.5, 30]) expect(farSolid(undefined, metres, 0.016)).toBe(1);
  });

  it('measures from the lens in the world, as it did', () => {
    const camera = new PerspectiveCamera();
    camera.position.set(4, 2, 9);
    const place = new Object3D();
    place.position.set(40, -6, 12);
    place.updateMatrixWorld(true);
    expect(lensIn(camera, place, new Vector3()).toArray()).toEqual([4, 2, 9]);
  });
});
