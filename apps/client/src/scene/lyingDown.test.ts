/**
 * Lying on a sofa, with nothing over him to hide it: his head stays on the
 * cushion while he looks about, and his feet and paws are on it, not in it.
 *
 * A look is a turn about the upright, and lying down that rolled his whole
 * head over: on film the Freeloader showed us the back of it in the middle of
 * his line, with one foot sunk in the seat (23 December).
 */

import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { RootState } from '@react-three/fiber';
import type * as Drei from '@react-three/drei';
import { Quaternion, SkinnedMesh, Vector3 } from 'three';
import { CHARACTERS, FLAT_3B, REST } from '@roomate/content';
import { restFrameFor } from '@roomate/sim';
import { bodyReady } from './bodyReady.ts';
import { loadFile } from './clips/posedBody.testkit.ts';
import type { Motion } from './motion.ts';
import { played, standIn } from './wholeRig.testkit.ts';

const files = vi.hoisted(() => new Map<string, unknown>());
vi.mock('@react-three/drei', async (load) => {
  const real = await load<typeof Drei>();
  const useGLTF = Object.assign((url: string) => files.get(url), { preload: () => undefined });
  return { ...real, useGLTF };
});
vi.mock('../perf/characterLod.ts', () => ({ useCharacterLods: () => undefined }));

const { CharacterRig } = await import('./CharacterRig.tsx');

/** The most his head turns on his chest while he lies there, degrees. */
const MOST_TURN = 20;
/** How far a foot may press into the cushion, and a paw, metres. */
const FOOT_IN = 0.07;
const PAW_IN = 0.02;

const sofa = FLAT_3B.objects.find(({ id }) => id === 'sofa');
const frame = sofa === undefined ? undefined : restFrameFor(sofa, 'lie', 0);
const CAST = CHARACTERS.flatMap(({ id, model }) => (model === null ? [] : [{ id, model }]));

/** The lowest skin of each limb's end, metres off the floor, by which bone it moves with most. */
function lowest(state: RootState, ends: RegExp): number {
  let low = Infinity;
  const at = new Vector3();
  state.scene.traverseVisible((node) => {
    if (!(node instanceof SkinnedMesh)) return;
    const body = node as SkinnedMesh;
    const bones = body.geometry.getAttribute('skinIndex');
    const shares = body.geometry.getAttribute('skinWeight');
    const his = body.skeleton.bones.map(({ name }) => ends.test(name));
    for (let i = 0; i < bones.count; i += 1) {
      let most = 0;
      for (let k = 1; k < 4; k += 1)
        if (shares.getComponent(i, k) > shares.getComponent(i, most)) most = k;
      if (his[bones.getComponent(i, most)] !== true) continue;
      body.getVertexPosition(i, at);
      low = Math.min(low, at.applyMatrix4(body.matrixWorld).y);
    }
  });
  return low;
}

function headOnChest(state: RootState): Quaternion {
  const turn = (name: string): Quaternion => {
    const bone = state.scene.getObjectByName(name);
    if (bone === undefined) throw new Error(`no ${name}`);
    return bone.getWorldQuaternion(new Quaternion()).normalize();
  };
  return turn('mixamorigSpine2').invert().multiply(turn('mixamorigHead'));
}

describe('lying on the sofa', () => {
  beforeAll(async () => {
    standIn();
    for (const { model } of CAST) {
      const file = await loadFile(model);
      /* The rig waits for his skin: here it is got ready first. */
      await bodyReady(file.scene);
      files.set(model, file);
    }
  }, 120_000);

  it.each(CAST)(
    '$id keeps his head on it, and himself out of it',
    async ({ id }) => {
      if (frame === undefined) throw new Error('no sofa');
      const cushion = frame.origin.y - REST.lieLift;
      const motion: Motion = { x: 4.2, z: 3.84, facing: 0, speed: 0, action: null, rest: frame };
      const first = new Quaternion();
      let most = 0;
      let frames = 0;
      const state = await played(CharacterRig, id, motion, 12, (now, t) => {
        if (t < 1) return;
        now.scene.updateMatrixWorld(true);
        const turned = headOnChest(now);
        if (frames === 0) first.copy(turned);
        frames += 1;
        most = Math.max(most, (turned.angleTo(first) * 180) / Math.PI);
      });
      expect(most, 'degrees his head turned').toBeLessThan(MOST_TURN);
      expect(lowest(state, /(Foot|ToeBase)$/)).toBeGreaterThan(cushion - FOOT_IN);
      expect(lowest(state, /Hand$/)).toBeGreaterThan(cushion - PAW_IN);
    },
    60_000,
  );
});
