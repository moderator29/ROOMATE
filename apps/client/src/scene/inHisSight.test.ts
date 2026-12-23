import { expect, it } from 'vitest';
import { PerspectiveCamera } from 'three';
import { FLAT_3B, FLAT_START } from '@roomate/content';
import { bodyAt, inHisSight } from './inHisSight.ts';

/** A lens behind him, looking along +x down the flat. */
function lens(): PerspectiveCamera {
  const camera = new PerspectiveCamera(60, 0.46, 0.1, 100);
  camera.position.set(2, 1.8, 3);
  camera.lookAt(12, 1, 3);
  camera.updateMatrixWorld();
  return camera;
}

it('is what is in the picture and not behind the lens', () => {
  const table = bodyAt({ x: 7, z: 3.2 });
  expect(inHisSight(FLAT_3B, table, lens(), FLAT_START)).toBe(true);
  /* Behind the lens. */
  expect(inHisSight(FLAT_3B, bodyAt({ x: -1.5, z: 3 }), lens(), FLAT_START)).toBe(false);
});

it('is not what a wall or a shut door hides, however straight he looks at it', () => {
  const dressing = bodyAt({ x: 16.5, z: 6 });
  const camera = lens();
  camera.lookAt(16.5, 1, 6);
  camera.updateMatrixWorld();
  expect(inHisSight(FLAT_3B, dressing, camera, FLAT_START)).toBe(false);
  camera.position.set(17.5, 1.8, 8.5);
  camera.lookAt(16.5, 1, 6);
  camera.updateMatrixWorld();
  expect(inHisSight(FLAT_3B, dressing, camera, { x: 16, z: 7 })).toBe(true);
});
