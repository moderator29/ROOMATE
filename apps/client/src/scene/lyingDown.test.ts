/**
 * Lying on a sofa, with nothing over him to hide it: his head stays on the
 * cushion while he looks about, and his feet and paws are on it, not in it.
 *
 * A look is a turn about the upright, and lying down that rolled his whole
 * head over: on film the Freeloader showed us the back of it in the middle of
 * his line, with one foot sunk in the seat (23 December).
 */

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { useLayoutEffect } from 'react';
import { advance, useStore, type RootState } from '@react-three/fiber';
import type * as Drei from '@react-three/drei';
import type * as Fiber from '@react-three/fiber';
import { Quaternion, SkinnedMesh, Vector3 } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  CHARACTERS,
  FLAT_3B,
  OVERNIGHT_ROOF_INTERIOR,
  PERSON_HEIGHT_M,
  REST,
} from '@roomate/content';
import { restFrameFor } from '@roomate/sim';
import { wearerReady } from './bodyReady.ts';
import { loadFile } from './clips/posedBody.testkit.ts';
import { LOOK_HEIGHT_M, type Motion } from './motion.ts';
import { FRAME_S, played, standIn } from './wholeRig.testkit.ts';

const files = vi.hoisted(() => new Map<string, unknown>());
/*
 * The canvas looks for a page as it is read in. With one it takes a body's
 * frames up in the commit, as it does in a browser, not with his effects.
 */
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
/* What he holds is drawn last of him: from there a slow page's first frames come before his effects do. */
vi.mock('./HeldTool.tsx', () => ({
  HeldTools: () => {
    const store = useStore();
    useLayoutEffect(() => {
      queueMicrotask(() => {
        for (let frame = 0; frame < 6; frame += 1) advance(frame * FRAME_S, true, store.getState());
      });
    }, [store]);
    return null;
  },
}));
vi.mock('../perf/characterLod.ts', () => ({ useCharacterLods: () => undefined }));

const { CharacterRig } = await import('./CharacterRig.tsx');

/** The most his head turns on his chest while he lies there, degrees. */
const MOST_TURN = 20;
/** The most it is ever turned from his chest, lying on whatever it is. */
const FROM_CHEST = 45;
/** And the most from one frame to the next; sat up on a lounger he looks about, which is quicker. */
const MOST_JUMP = 3;
const LOOKING_JUMP = 8;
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
const FOOT_IN = 0.075;
const PAW_IN = 0.02;
/** How far his side goes up and down, at the least: less is a statue. */
const BREATH_M = 0.0075 * PERSON_HEIGHT_M;

const sofa = FLAT_3B.objects.find(({ id }) => id === 'sofa');
const frame = sofa === undefined ? undefined : restFrameFor(sofa, 'lie', 0);
/** A bed he sleeps in, and a lounger by the water, which he sits on with his legs along it. */
const BEDS = [
  ...FLAT_3B.objects.filter(({ kind }) => kind === 'bed').slice(0, 1),
  ...OVERNIGHT_ROOF_INTERIOR.objects.filter(({ kind }) => kind === 'lounger').slice(0, 1),
];
const CAST = CHARACTERS.flatMap(({ id, model }) => (model === null ? [] : [{ id, model }]));

/** The lowest and the highest skin of some of him, metres off the floor, by which bone it moves with most. */
function skinOf(state: RootState, ends: RegExp): { low: number; high: number } {
  let low = Infinity;
  let high = -Infinity;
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
      at.applyMatrix4(body.matrixWorld);
      low = Math.min(low, at.y);
      high = Math.max(high, at.y);
    }
  });
  return { low, high };
}

function headOnChest(state: RootState): Quaternion {
  const turn = (name: string): Quaternion => {
    const bone = state.scene.getObjectByName(name);
    if (bone === undefined) throw new Error(`no ${name}`);
    return bone.getWorldQuaternion(new Quaternion()).normalize();
  };
  return turn('mixamorigSpine2').invert().multiply(turn('mixamorigHead'));
}

describe('lying down', () => {
  const loaded = new Map<string, Awaited<ReturnType<typeof loadFile>>>();
  beforeAll(async () => {
    standIn();
    for (const { model } of CAST) loaded.set(model, await loadFile(model));
  }, 120_000);

  /** His model as it comes the first time: he is waited for, and lands after everything round him. */
  async function arrives(model: string): Promise<void> {
    const file = loaded.get(model);
    if (file === undefined) throw new Error('no model');
    const scene = clone(file.scene);
    await wearerReady(scene, {
      characterId: CHARACTERS.find((one) => one.model === model)?.id ?? 'boss',
      animations: file.animations,
      young: false,
    });
    files.set(model, { ...file, scene });
  }

  it.each(CAST.flatMap((one) => [1, -1].map((side) => ({ ...one, side }))))(
    '$id, on side $side of a sofa, keeps his head on it, and himself out of it',
    async ({ id, model, side }) => {
      await arrives(model);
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
      let breathedOut = Infinity;
      let breathedIn = -Infinity;
      await played(
        CharacterRig,
        id,
        motion,
        12,
        (now, t) => {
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
            foot = Math.min(foot, skinOf(now, /(Foot|ToeBase)$/).low);
            const side = skinOf(now, /Hips$/).high;
            breathedOut = Math.min(breathedOut, side);
            breathedIn = Math.max(breathedIn, side);
            paw = Math.min(paw, skinOf(now, /Hand$/).low);
          }
          frames += 1;
        },
        true,
      );
      expect(most, 'degrees his head turned').toBeLessThan(MOST_TURN);
      expect(jump, 'degrees it turned from one frame to the next').toBeLessThan(MOST_JUMP);
      expect(foot).toBeGreaterThan(cushion - FOOT_IN);
      expect(paw).toBeGreaterThan(cushion - PAW_IN);
      expect(breathedIn - breathedOut, 'metres his side goes up and down').toBeGreaterThan(
        BREATH_M,
      );
    },
    60_000,
  );

  it.each(CAST.flatMap((one) => BEDS.map((on) => ({ ...one, kind: on.kind, on }))))(
    '$id on a $kind holds his head still from one frame to the next',
    async ({ id, model, on }) => {
      await arrives(model);
      const rest = restFrameFor(on, on.kind === 'lounger' ? 'sit' : 'lie', 0);
      if (rest === undefined) throw new Error('nobody rests on it');
      const { x, z } = rest.origin;
      const motion: Motion = { x, z, facing: 0, speed: 0, action: null, rest };
      const last = new Quaternion();
      let most = 0;
      let jump = 0;
      let seen = false;
      await played(
        CharacterRig,
        id,
        motion,
        10,
        (now, t) => {
          if (t < 1) return;
          now.scene.updateMatrixWorld(true);
          const turned = headOnChest(now);
          if (seen) jump = Math.max(jump, (turned.angleTo(last) * 180) / Math.PI);
          seen = true;
          last.copy(turned);
          most = Math.max(most, (2 * Math.acos(Math.min(1, Math.abs(turned.w))) * 180) / Math.PI);
        },
        true,
      );
      expect(jump, 'degrees it turned from one frame to the next').toBeLessThan(
        on.kind === 'lounger' ? LOOKING_JUMP : MOST_JUMP,
      );
      expect(most, 'degrees from his chest').toBeLessThan(FROM_CHEST);
    },
    60_000,
  );
});
