/**
 * A raccoon goes through his frames. On 22 December one wrong name in the
 * rig's frame stopped every raccoon in the game from being drawn, and every
 * test passed: each asks one of the rig's parts, and none ran the whole.
 * This mounts the real rig on a shipped model, without a screen, and turns
 * its clock.
 */

import { createElement } from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { act, advance, createRoot, extend, type RootState } from '@react-three/fiber';
import * as THREE from 'three';
import { CHARACTERS, GLASSHOUSE, type CharacterId } from '@roomate/content';
import { restFrameFor } from '@roomate/sim';
import type * as Drei from '@react-three/drei';
import { wearerReady } from './bodyReady.ts';
import { loadFile } from './clips/posedBody.testkit.ts';
import type { Motion } from './motion.ts';

const files = vi.hoisted(() => new Map<string, unknown>());
/* The files come off the disk; everything else is the game's own. */
vi.mock('@react-three/drei', async (load) => {
  const real = await load<typeof Drei>();
  const useGLTF = Object.assign((url: string) => files.get(url), { preload: () => undefined });
  return { ...real, useGLTF };
});
vi.mock('../perf/characterLod.ts', () => ({ useCharacterLods: () => undefined }));

const { CharacterRig } = await import('./CharacterRig.tsx');

const WHO: CharacterId = 'freeloader';
const FRAME_S = 1 / 30;

/** A canvas nobody sees: whatever is drawn on it is swallowed. */
function blankCanvas(): object {
  const pen: object = new Proxy(
    {},
    {
      get: (_, name) =>
        name === 'getImageData' || name === 'createImageData'
          ? (...of: number[]) => ({
              data: new Uint8ClampedArray((of.at(-2) ?? 1) * (of.at(-1) ?? 1) * 4),
            })
          : () => pen,
      set: () => true,
    },
  );
  return { width: 1, height: 1, style: {}, getContext: () => pen };
}

/** What the renderer is asked by a frame, answered by nobody. */
function noScreen(): { canvas: HTMLCanvasElement; gl: () => never } {
  const canvas = {
    width: 320,
    height: 240,
    style: {},
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  } as unknown as HTMLCanvasElement;
  const nothing = (): undefined => undefined;
  const known: Record<string, unknown> = {
    coordinateSystem: THREE.WebGLCoordinateSystem,
    domElement: canvas,
    shadowMap: {},
    xr: { addEventListener: nothing, removeEventListener: nothing },
    capabilities: { getMaxAnisotropy: () => 1 },
    setPixelRatio: nothing,
    setSize: nothing,
    render: nothing,
    getPixelRatio: () => 1,
    getSize: (v: { set: (x: number, y: number) => unknown }) => v.set(320, 240),
  };
  const gl = new Proxy(known, {
    /* Not a promise, whatever is asked of it. */
    get: (all, name: string) => (name in all || name === 'then' ? all[name] : () => null),
  });
  return { canvas, gl: () => gl as never };
}

describe('the rig, whole', () => {
  beforeAll(async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('document', {
      createElement: blankCanvas,
      createElementNS: blankCanvas,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      documentElement: { dataset: {} },
      hidden: false,
    });
    vi.stubGlobal('window', {
      location: { search: '', hash: '' },
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      devicePixelRatio: 1,
      innerWidth: 320,
      innerHeight: 240,
    });
    extend(THREE as unknown as Parameters<typeof extend>[0]);
    const url = CHARACTERS.find(({ id }) => id === WHO)?.model ?? null;
    if (url === null) throw new Error('he has no model');
    const file = await loadFile(url);
    /* The rig waits for his skin and his clips (`bodyReady.ts`); here it is got ready first. */
    await wearerReady(file.scene, { characterId: WHO, animations: file.animations, young: false });
    files.set(url, file);
  }, 60_000);

  async function played(motion: Motion, seconds: number): Promise<RootState> {
    const { canvas, gl } = noScreen();
    const root = createRoot(canvas);
    await root.configure({
      gl,
      frameloop: 'never',
      size: { width: 320, height: 240, top: 0, left: 0 },
    });
    let store: ReturnType<typeof root.render> | null = null;
    await act(async () => {
      store = root.render(
        createElement(CharacterRig, { characterId: WHO, motion: { current: motion } }),
      );
      /* Long enough for a promise already kept to be read as one. */
      await new Promise((done) => setTimeout(done, 0));
    });
    const state = (store as ReturnType<typeof root.render> | null)?.getState();
    if (state === undefined) throw new Error('nothing was mounted');
    for (let t = 0; t <= seconds; t += FRAME_S) advance(t, true, state);
    return state;
  }

  const sofa = GLASSHOUSE.objects.find(({ id }) => id === 'sofa-long');
  const still = { x: 2, z: 3, facing: 0, speed: 0, action: null } as const;
  it.each<[string, Motion]>([
    ['stood, looking at somebody', { ...still, lookAt: { x: 4, y: 1, z: 3 } }],
    ['walking', { ...still, speed: 1.2 }],
    ['talking', { ...still, clip: 'talk', talk: 0.5 }],
    ['sat down', { ...still, rest: (sofa && restFrameFor(sofa, 'sit', 0)) ?? null }],
  ])('draws him %s', async (_, motion) => {
    const { scene } = await played(motion, 1);
    const seen: THREE.SkinnedMesh[] = [];
    scene.updateMatrixWorld(true);
    scene.traverseVisible((node) => {
      if (node instanceof THREE.SkinnedMesh) seen.push(node as THREE.SkinnedMesh);
    });
    expect(seen.length, 'bodies in the scene').toBeGreaterThan(0);
    const box = new THREE.Box3();
    for (const mesh of seen) box.expandByObject(mesh, true);
    const size = box.getSize(new THREE.Vector3());
    expect(size.y, 'he takes up room').toBeGreaterThan(0.5);
    expect(size.y).toBeLessThan(2.5);
  });
});
