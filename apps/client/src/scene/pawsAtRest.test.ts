/**
 * Sat listening, his paws rest on him as they do when he just sits: one hung
 * in the air outside his knee for as long as he listened (23 December).
 */

import { beforeAll, describe, expect, it, vi } from 'vitest';
import type * as Drei from '@react-three/drei';
import type * as Fiber from '@react-three/fiber';
import { Line3, Vector3, type Object3D } from 'three';
import { CHARACTERS, FLAT_3B, REST } from '@roomate/content';
import { restFrameFor } from '@roomate/sim';
import { bodyReady } from './bodyReady.ts';
import { loadFile } from './clips/posedBody.testkit.ts';
import type { Motion } from './motion.ts';
import { played, standIn } from './wholeRig.testkit.ts';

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

const { CharacterRig } = await import('./CharacterRig.tsx');

const CAST = CHARACTERS.flatMap(({ id, model }) => (model === null ? [] : [{ id, model }]));
/** His left wrist from the line of his left thigh, metres: laid on it, over fur and cloth. */
const ON_THIGH_M = REST.sitPawOverThighM + 0.065;

describe('sat listening', () => {
  beforeAll(() => {
    standIn();
  });

  it.each(CAST)('$id has a paw on his thigh', async ({ id, model }) => {
    const file = await loadFile(model);
    await bodyReady(file.scene);
    files.set(model, file);
    const sofa = FLAT_3B.objects.find((object) => object.id === 'sofa');
    const rest = sofa === undefined ? undefined : restFrameFor(sofa, 'sit', 0);
    if (rest === undefined) throw new Error('no sofa');
    const motion: Motion = {
      x: rest.origin.x,
      z: rest.origin.z,
      facing: rest.facing,
      speed: 0,
      action: null,
      rest,
      clip: 'seated-listen',
    };
    let furthest = 0;
    await played(CharacterRig, id, motion, 8, ({ scene }, t) => {
      if (t < 4) return;
      scene.updateMatrixWorld(true);
      const at = (name: string): Vector3 => {
        const bone: Object3D | undefined = scene.getObjectByName(`mixamorig${name}`);
        if (bone === undefined) throw new Error(`no ${name}`);
        return bone.getWorldPosition(new Vector3());
      };
      const wrist = at('LeftHand');
      const thigh = new Line3(at('LeftUpLeg'), at('LeftLeg'));
      const near = thigh.closestPointToPoint(wrist, true, new Vector3());
      furthest = Math.max(furthest, near.distanceTo(wrist));
    });
    expect(furthest).toBeLessThan(ON_THIGH_M);
  });
});
