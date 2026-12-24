import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  BoxGeometry,
  DirectionalLight,
  Mesh,
  MeshBasicMaterial,
  Scene,
  WebGLRenderTarget,
  type WebGLRenderer,
} from 'three';
import { BEHIND_WALLS_LAYER } from './behindWalls.ts';
import { StillShadows } from './StillShadows.ts';
import { stillCaster } from './stillCasters.ts';

let scene: Scene;
let light: DirectionalLight;
let shadows: StillShadows;
/** How many casters each bake drew. */
let bakes: number[];
const releases: ((() => void) | undefined)[] = [];

const stand = (shown = true): Mesh => {
  const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
  mesh.castShadow = true;
  mesh.visible = shown;
  scene.add(mesh);
  releases.push(stillCaster(mesh));
  return mesh;
};

beforeEach(() => {
  scene = new Scene();
  light = new DirectionalLight();
  light.castShadow = true;
  scene.add(light);
  bakes = [];
  /* Only what a bake asks of a renderer. */
  const gl = {
    info: { autoReset: true },
    getRenderTarget: () => null,
    setRenderTarget: vi.fn(),
    compile: vi.fn(),
    render: (baked: Scene) => {
      bakes.push(baked.children.length - 1);
      light.shadow.map = new WebGLRenderTarget(1, 1);
    },
  };
  shadows = new StillShadows(gl as unknown as WebGLRenderer, scene, light);
  for (let i = 0; i < 10; i += 1) stand();
  shadows.update(true);
});

afterEach(() => {
  for (const release of releases.splice(0)) release?.();
});

it('bakes once and then leaves the kept map alone', () => {
  for (let i = 0; i < 20; i += 1) shadows.update(false);
  expect(bakes).toEqual([10]);
});

it('lets a newcomer cast for itself, then joins it', () => {
  const chair = stand();
  shadows.update(false);
  expect(bakes).toEqual([10]);
  expect(chair.castShadow).toBe(true);
  for (let i = 0; i < 20; i += 1) shadows.update(false);
  expect(bakes).toEqual([10, 11]);
  expect(chair.castShadow).toBe(false);
});

it('counts a piece as come once it is shown, not when it is mounted', () => {
  const chair = stand(false);
  for (let i = 0; i < 20; i += 1) shadows.update(false);
  expect(bakes).toEqual([10]);
  chair.visible = true;
  shadows.update(false);
  expect(bakes).toEqual([10]);
  expect(chair.castShadow).toBe(true);
});

it('never leaves the shadow of one that is hidden or gone', () => {
  const [wall, sofa] = scene.children.filter((one): one is Mesh => one instanceof Mesh).slice(-2);
  if (wall === undefined || sofa === undefined) throw new Error('No casters.');
  wall.visible = false;
  shadows.update(false);
  expect(bakes).toEqual([10, 9]);
  /* One goes as another comes: the count alone would not show it. */
  scene.remove(sofa);
  stand();
  shadows.update(false);
  expect(bakes).toEqual([10, 9, 9]);
});

it('lets the sun see what is behind walls, which the lens does not draw', () => {
  const sofa = stand();
  sofa.layers.set(BEHIND_WALLS_LAYER);
  expect(sofa.layers.test(light.shadow.camera.layers)).toBe(true);
});
