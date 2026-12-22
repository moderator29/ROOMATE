import { expect, it } from 'vitest';
import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  type Object3D,
  type WebGLRenderer,
} from 'three';
import { coverScene } from '../world/winter/snowCover.ts';
import { compileQuietly } from './compileQuietly.ts';
import { touchUp } from './lastTouches.ts';

/** Builds `root` as a late model is built; which shader its one material asked for. */
async function built(scene: Scene, root: Object3D, material: MeshStandardMaterial) {
  let key = '';
  const gl = {
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    compileAsync: () => {
      key = material.customProgramCacheKey();
      return Promise.resolve();
    },
  } as unknown as WebGLRenderer;
  await compileQuietly(gl, root, new PerspectiveCamera(), scene, false);
  return key;
}

function bench(scene: Scene): { root: Group; material: MeshStandardMaterial } {
  const material = new MeshStandardMaterial();
  const root = new Group().add(new Mesh(new BoxGeometry(), material));
  scene.add(root);
  return { root, material };
}

it('lays the snow on a bench before its shader is built, and only in the street', async () => {
  const street = new Scene();
  const flat = new Scene();
  const thaw = touchUp(street, coverScene);
  const outside = bench(street);
  const inside = bench(flat);
  expect(await built(street, outside.root, outside.material)).toContain('roomate-snow');
  expect(await built(flat, inside.root, inside.material)).not.toContain('roomate-snow');
  /* What was built is what is worn: nothing is left for the snow to change. */
  expect(coverScene(street)).toBe(0);

  thaw();
  const spring = bench(street);
  expect(await built(street, spring.root, spring.material)).not.toContain('roomate-snow');
});
