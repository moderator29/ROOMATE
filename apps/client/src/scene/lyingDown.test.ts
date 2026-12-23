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
import { LOOK_HEIGHT_M, type Motion } from './motion.ts';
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
/** And the most from one frame to the next. */
const MOST_JUMP = 3;
/** The seconds he talks for. */
const SAYS = [4, 5.2] as const;
/** How far he turns to the room to say it, radians. */
const TO_THE_ROOM = 1.8;
/** The sofa's middle line, and how far off it he stood to get on: a passer-by moves him over it. */
const MIDDLE = 3.84;
const OFF_M = 0.02;
/** Frames between two looks at his feet and paws. */
const LOOK_EVERY = 10;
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

  it.each(CAST.flatMap((one) => [1, -1].map((side) => ({ ...one, side }))))(
    '$id, on side $side, keeps his head on it, and himself out of it',
    async ({ id, side }) => {
      if (frame === undefined) throw new Error('no sofa');
      const cushion = frame.origin.y - REST.lieLift;
      const lying: Motion = {
        x: 4.2,
        z: MIDDLE + side * OFF_M,
        facing: 0,
        speed: 0,
        action: null,
        rest: frame,
      };
      const motion = { ...lying };
      const first = new Quaternion();
      const last = new Quaternion();
      let most = 0;
      let jump = 0;
      let frames = 0;
      let foot = Infinity;
      let paw = Infinity;
      await played(CharacterRig, id, motion, 12, (now, t) => {
        /* He says a line in the middle of it, as he does on film. */
        const says = t > SAYS[0] && t < SAYS[1];
        motion.talk = says ? 0.3 : 0;
        /* The stage works his place out anew each frame. */
        if (sofa !== undefined) motion.rest = restFrameFor(sofa, 'lie', 0) ?? null;
        /* On his own line he turns to the room, and looks where he faces (`cheatOut`). */
        motion.z = MIDDLE + side * (says ? -OFF_M : OFF_M);
        motion.facing = says ? TO_THE_ROOM : 0;
        motion.lookAt = {
          x: motion.x + Math.sin(motion.facing) * 2.5,
          y: LOOK_HEIGHT_M,
          z: motion.z + Math.cos(motion.facing) * 2.5,
        };
        if (t < 1) return;
        now.scene.updateMatrixWorld(true);
        const turned = headOnChest(now);
        if (frames === 0) first.copy(turned);
        else jump = Math.max(jump, (turned.angleTo(last) * 180) / Math.PI);
        last.copy(turned);
        most = Math.max(most, (turned.angleTo(first) * 180) / Math.PI);
        if (frames % LOOK_EVERY === 0) {
          foot = Math.min(foot, lowest(now, /(Foot|ToeBase)$/));
          paw = Math.min(paw, lowest(now, /Hand$/));
        }
        frames += 1;
      });
      expect(most, 'degrees his head turned').toBeLessThan(MOST_TURN);
      expect(jump, 'degrees it turned from one frame to the next').toBeLessThan(MOST_JUMP);
      expect(foot).toBeGreaterThan(cushion - FOOT_IN);
      expect(paw).toBeGreaterThan(cushion - PAW_IN);
    },
    60_000,
  );
});
