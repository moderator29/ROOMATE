import { expect, it } from 'vitest';
import { BoxGeometry, Group, Mesh, PerspectiveCamera } from 'three';
import { inView } from './inView.ts';

function standing(x: number, z: number): Group {
  const root = new Group().add(new Mesh(new BoxGeometry(0.4, 0.4, 0.4)));
  root.position.set(x, 0, z);
  root.visible = false;
  return root;
}

it('knows what is ahead, what is just past the edge, and what is behind', () => {
  const camera = new PerspectiveCamera(60, 0.5, 0.1, 100);
  camera.updateMatrixWorld();
  expect(inView(standing(0, -5), camera)).toBe(true);
  /* The picture is 1.44 m to each side out here. */
  expect(inView(standing(1.9, -5), camera)).toBe(true);
  expect(inView(standing(5, -5), camera)).toBe(false);
  expect(inView(standing(0, 5), camera)).toBe(false);
});
