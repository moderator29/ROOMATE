import { expect, it } from 'vitest';
import { PerspectiveCamera } from 'three';
import { InTheLens } from './inTheLens.ts';

it('sees what is before it and just beside, and nothing behind', () => {
  const camera = new PerspectiveCamera(74, 390 / 844, 0.3, 6000);
  camera.position.set(22, 1.9, 24);
  const lens = new InTheLens();
  lens.look(camera);
  expect(lens.sees(22, 0, -60, 4)).toBe(true);
  /* Half the picture is 19 degrees wide: 24 degrees off is out of it, and may be in the next one. */
  expect(lens.sees(22 + 80 * Math.tan((24 * Math.PI) / 180), 0, -56, 1)).toBe(true);
  expect(lens.sees(22 + 80 * Math.tan((45 * Math.PI) / 180), 0, -56, 4)).toBe(false);
  expect(lens.sees(22, 0, 60, 4)).toBe(false);
});
