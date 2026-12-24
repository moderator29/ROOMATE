/**
 * Snow lies on roofs, not on people. The far crowd was one instanced mesh,
 * which the cover took for street furniture, and at ten metres everybody on
 * Market Row looked carved from snow (22 December).
 *
 * So the rule is held, not the one mesh: everything the street draws
 * somebody with is put under the cover here, and a new way of drawing
 * bodies fails the last test until it is put here too.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createElement as h } from 'react';
import { act, createRoot, extend } from '@react-three/fiber';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import {
  BoxGeometry,
  Group,
  InstancedMesh,
  type Material,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  type Object3D,
  SkinnedMesh,
  type WebGLRenderer,
} from 'three';
import type * as Bake from '../life/crowdBake.ts';
import { Crowd } from '../life/Crowd.tsx';
import { Riders } from '../vehicle/riders.ts';
import { coverScene } from './snowCover.ts';

/* The crowd's files and its bake need a browser; what it does with them is the crowd's own code. */
vi.mock('@react-three/drei', () => ({
  useGLTF: Object.assign(() => [], { preload: () => undefined }),
}));
vi.mock('../life/TalkBubbles.tsx', () => ({ TalkBubbles: () => null }));
vi.mock('../life/crowdBake.ts', async (load) => {
  const figure = () => ({
    geometry: new BoxGeometry(),
    material: new MeshLambertMaterial({ name: 'far body' }),
    trianglesPerFigure: 12,
  });
  return {
    ...(await load<typeof Bake>()),
    bakeFar: () => ({
      ...figure(),
      lite: figure(),
      ride: [],
      seat: [],
      leg: [],
      walkSeconds: [],
      textureBytes: 0,
      dispose: () => undefined,
    }),
  };
});

const covered = (material: Material): boolean => material.userData.roomateSnow === true;

async function mountedCrowd(): Promise<Object3D> {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('screen', { width: 390, height: 844 });
  extend(THREE as unknown as Parameters<typeof extend>[0]);
  const gl = {
    render: () => undefined,
    setPixelRatio: () => undefined,
    setSize: () => undefined,
    shadowMap: {},
    xr: { addEventListener: () => undefined, removeEventListener: () => undefined },
  } as unknown as WebGLRenderer;
  const root = createRoot({ addEventListener: () => undefined } as unknown as HTMLCanvasElement);
  await root.configure({
    gl,
    frameloop: 'never',
    size: { width: 390, height: 844, top: 0, left: 0 },
  });
  let scene: Object3D | undefined;
  await act(async () => {
    const store = root.render(
      h(Crowd, {
        peopleRef: { current: [] },
        capacity: 4,
        viewerRef: { current: { x: 0, z: 0 } },
        rolesRef: { current: new Map() },
        lite: { fromMetres: 20 },
      }),
    );
    scene = store.getState().scene;
    await Promise.resolve();
  });
  if (scene === undefined) throw new Error('Nothing mounted.');
  return scene;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the winter cover', () => {
  it('lies on a roof', () => {
    const roof = new Mesh(new BoxGeometry(), new MeshStandardMaterial());
    coverScene(new Group().add(roof));
    expect(covered(roof.material)).toBe(true);
  });

  it('never lies on the far crowd: passers-by, riders on bikes, keepers at their counters', async () => {
    const scene = await mountedCrowd();
    const bodies: Material[] = [];
    scene.traverse((object) => {
      const { material } = object as Mesh;
      if (object instanceof InstancedMesh && (material as Material).name === 'far body')
        bodies.push(material as Material);
    });
    /* The far figure and the lighter one past it. */
    expect(bodies).toHaveLength(2);
    coverScene(scene);
    expect(bodies.map(covered)).toEqual([false, false]);
  });

  it('never lies on a skinned body, nor on whoever is in the traffic', () => {
    const near = new SkinnedMesh(new BoxGeometry(), new MeshLambertMaterial());
    const riders = new Riders(2, new MeshStandardMaterial(), new MeshStandardMaterial());
    coverScene(new Group().add(near, riders.heads, riders.torsos));
    for (const { material } of [near, riders.heads, riders.torsos])
      expect(covered(material as Material)).toBe(false);
  });

  it('has met every way there is of drawing somebody without a skin', () => {
    const root = resolve(import.meta.dirname, '..');
    const makers = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter(
      (file) =>
        /\.tsx?$/.test(file) &&
        !file.includes('.test.') &&
        /\b(bakeFar|occupantHead|occupantTorso)\(/.test(readFileSync(join(root, file), 'utf8')),
    );
    /* The two that draw them, and the two that shape them. */
    expect(makers.map((file) => file.replaceAll('\\', '/')).sort()).toEqual([
      'life/Crowd.tsx',
      'life/crowdBake.ts',
      'vehicle/geometry/driver.ts',
      'vehicle/riders.ts',
    ]);
  });
});
