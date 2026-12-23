/**
 * The patch of shade is under his feet while he walks, on a slow phone too.
 *
 * It was laid before he was drawn, where he had been a frame ago, and half a
 * metre to one side on top of that. And where the sun casts his shadow for
 * real there was nothing at his feet at all, for that one starts a hand's
 * breadth away. Either way he looked lifted off the street (23 December).
 */

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import type * as Drei from '@react-three/drei';
import type * as Fiber from '@react-three/fiber';
import { Mesh, Vector3, type Object3D } from 'three';
import { CHARACTERS } from '@roomate/content';
import { bodyReady } from './bodyReady.ts';
import { loadFile } from './clips/posedBody.testkit.ts';
import { played, standIn, type Rig } from './wholeRig.testkit.ts';

const files = vi.hoisted(() => new Map<string, unknown>());
/* With a page to look at, a body's frames are taken up in the commit, as in a browser (`lyingDown.test.ts`). */
vi.mock('@react-three/fiber', async (load) => {
  vi.stubGlobal('window', { document: { createElement: () => undefined } });
  const real = await load<typeof Fiber>();
  vi.unstubAllGlobals();
  return real;
});
vi.mock('@react-three/drei', async (load) => {
  const real = await load<typeof Drei>();
  const useGLTF = Object.assign((url: string) => files.get(url), { preload: () => undefined });
  return { ...real, useGLTF };
});
vi.mock('./HeldTool.tsx', () => ({ HeldTools: () => null }));
vi.mock('../perf/characterLod.ts', () => ({ useCharacterLods: () => undefined }));

const { LocalPlayer } = await import('./LocalPlayer.tsx');
const { shadowGeometry } = await import('../world/life/GroundShadow.tsx');

const AT_REST = { x: 0, z: 0, run: false };
const OPEN = { boxes: [], arena: { minX: -90, maxX: 90, minZ: -90, maxZ: 90 } };
/** From the middle of the patch to midway between his feet, metres: under him, its rim to one side. */
const UNDER_M = 0.31;
/** The same for the small soft shadow at his feet, which goes where he goes. */
const AT_FEET_M = 0.13;

describe('the shade under a walker', () => {
  beforeAll(() => {
    standIn();
  });

  it.each([
    [10, 'standing'],
    [10, 'walking'],
    [10, 'running'],
    [30, 'running'],
  ])('stays under him at %i frames a second, %s', async (fps, how) => {
    const who = CHARACTERS.find(({ model }) => model !== null);
    if (who === undefined || who.model === null) throw new Error('no cast');
    const file = await loadFile(who.model);
    await bodyReady(file.scene);
    files.set(who.model, file);
    const Him: Rig = ({ characterId }) =>
      createElement(LocalPlayer, {
        characterId,
        start: { x: 0, z: 0, facing: 0, speed: 0 },
        obstacles: OPEN,
        input: {
          read: () => (how === 'standing' ? AT_REST : { x: 0.4, z: 0.9, run: how === 'running' }),
          setStick: () => undefined,
        },
        shaded: true,
      });
    let worst = 0;
    let worstAtFeet = 0;
    let walked = 0;
    const still = { x: 0, z: 0, facing: 0, speed: 0, action: null };
    await played(
      Him,
      who.id,
      still,
      4,
      ({ scene }, t) => {
        if (t < 0.5) return;
        scene.updateMatrixWorld(true);
        let patch: Object3D | undefined;
        scene.traverse((node) => {
          if (node instanceof Mesh && node.geometry === shadowGeometry()) patch = node;
        });
        const left = scene.getObjectByName('mixamorigLeftFoot');
        const right = scene.getObjectByName('mixamorigRightFoot');
        if (patch === undefined || left === undefined || right === undefined)
          throw new Error('no patch, or nobody on it');
        const his = left.getWorldPosition(new Vector3());
        his.add(right.getWorldPosition(new Vector3())).divideScalar(2);
        worst = Math.max(worst, Math.hypot(patch.position.x - his.x, patch.position.z - his.z));
        const atFeet = scene.getObjectByName('feet-shadow');
        if (atFeet?.visible !== true) throw new Error('nothing under his feet');
        const soft = atFeet.getWorldPosition(new Vector3());
        worstAtFeet = Math.max(worstAtFeet, Math.hypot(soft.x - his.x, soft.z - his.z));
        walked = Math.hypot(his.x, his.z);
      },
      false,
      1 / fps,
    );
    if (how !== 'standing') expect(walked).toBeGreaterThan(3);
    expect(worstAtFeet).toBeLessThan(AT_FEET_M);
    expect(worst).toBeLessThan(UNDER_M);
  });
});
