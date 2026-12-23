/**
 * A body whose model comes after the room it is in is drawn as one that was
 * there from the start, whatever it is doing.
 *
 * On a slow page he was not (23 December). His standing idle was started by an
 * effect that came long after he had begun on something else, and played on
 * over it; and his own frame ran after that of the seat he was on, and undid
 * it. Films showed it first: a sleeper's head rolled round, a pose never came.
 */

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createElement, useLayoutEffect } from 'react';
import { advance, useFrame, useStore } from '@react-three/fiber';
import type * as Drei from '@react-three/drei';
import type * as Fiber from '@react-three/fiber';
import { Box3, Vector3 } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CHARACTERS, FLAT_3B, MOVEMENT, type CharacterId } from '@roomate/content';
import { restFrameFor } from '@roomate/sim';
import { bodyReady } from './bodyReady.ts';
import { loadFile } from './clips/posedBody.testkit.ts';
import type { Motion } from './motion.ts';
import { FRAME_S, played, standIn, type Rig } from './wholeRig.testkit.ts';

const { files, page } = vi.hoisted(() => ({
  files: new Map<string, unknown>(),
  page: { slow: false },
}));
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
/* On a slow page the first frames come as he lands, ahead of his effects. */
vi.mock('./HeldTool.tsx', () => ({
  HeldTools: () => {
    const store = useStore();
    useLayoutEffect(() => {
      if (!page.slow) return;
      queueMicrotask(() => {
        for (let frame = 0; frame < 6; frame += 1) advance(frame * FRAME_S, true, store.getState());
      });
    }, [store]);
    return null;
  },
}));
vi.mock('../perf/characterLod.ts', () => ({ useCharacterLods: () => undefined }));

const { CharacterRig } = await import('./CharacterRig.tsx');

const CAST = CHARACTERS.flatMap(({ id, model }) => (model === null ? [] : [{ id, model }]));
const JOINTS = ['Head', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'Hips'] as const;
/** The furthest a joint may be from where it is on him who was there in time, metres. */
const APART_M = 0.04;
/** Seconds in, when the two are held against each other. */
const LOOKS = [2, 2.7, 3.5];
/** And for one who walks: two strides, looked at 30 times a second. */
const STRIDES = Array.from({ length: 66 }, (_, i) => 1.8 + i * FRAME_S);

interface Act {
  readonly name: string;
  readonly motion: Motion;
  readonly carrying?: readonly string[];
}

const stood: Motion = { x: 2, z: 2, facing: 0, speed: 0, action: null };
const on = (id: string): Motion => {
  const piece = FLAT_3B.objects.find((object) => object.id === id);
  const rest = piece === undefined ? undefined : restFrameFor(piece, 'sit', 0);
  if (rest === undefined) throw new Error(`nobody sits on ${id}`);
  return { ...stood, x: rest.origin.x, z: rest.origin.z, rest };
};
const chair = FLAT_3B.objects.find(({ kind }) => kind === 'chair')?.id ?? '';

const ACTS: readonly Act[] = [
  { name: 'walking', motion: { ...stood, speed: MOVEMENT.walkSpeed } },
  { name: 'sat on a sofa', motion: on('sofa') },
  { name: 'sat on a chair', motion: on(chair) },
  { name: 'carrying a box', motion: stood, carrying: ['breakfast-cereal'] },
  { name: 'in a pose', motion: { ...stood, clip: 'pose-flex' } },
  { name: 'on his phone', motion: { ...stood, clip: 'phone' } },
];

const looksAt = ({ speed }: Motion): readonly number[] => (speed > 0 ? STRIDES : LOOKS);

/**
 * How far each joint goes, both ends of it each way. Two who set off a moment
 * apart are never on the same step, but they walk the same walk. Their feet
 * are left out: which floor each finds under it depends on the step
 * (`walk/walkRig.ts`), late or not.
 */
function reachOf(seen: readonly Vector3[]): Vector3[] {
  return JOINTS.flatMap((name, joint) => {
    if (name.endsWith('Foot')) return [];
    const its = seen.filter((__, i) => i % JOINTS.length === joint);
    const ends = new Box3().setFromPoints(its);
    return [ends.min, ends.max];
  });
}

/** Where his joints are at each look, metres from his own spot. */
async function joints(
  id: CharacterId,
  { motion, carrying }: Act,
  slow: boolean,
): Promise<Vector3[]> {
  page.slow = slow;
  const now = { ...motion };
  const Him: Rig = (props) => {
    /* He sets off as everybody does, gathering pace. */
    useFrame(({ clock }) => {
      const t = clock.elapsedTime;
      const gathering = motion.speed / MOVEMENT.acceleration;
      now.speed = Math.min(motion.speed, MOVEMENT.acceleration * t);
      now.z = motion.z + (t < gathering ? (now.speed * t) / 2 : motion.speed * (t - gathering / 2));
    }, -2);
    return createElement(CharacterRig, {
      ...props,
      ...(carrying === undefined ? {} : { carrying }),
    });
  };
  const looks = looksAt(motion);
  const seen: Vector3[] = [];
  await played(
    Him,
    id,
    now,
    Math.max(...looks) + 0.05,
    ({ scene }, t) => {
      const look = looks[seen.length / JOINTS.length];
      if (look === undefined || t < look) return;
      scene.updateMatrixWorld(true);
      for (const name of JOINTS) {
        const joint = scene.getObjectByName(`mixamorig${name}`);
        if (joint === undefined) throw new Error(`no ${name}`);
        const at = joint.getWorldPosition(new Vector3());
        seen.push(at.sub(new Vector3(now.x, 0, now.z)));
      }
    },
    slow,
  );
  return seen;
}

describe('a body whose model comes late', () => {
  const loaded = new Map<string, Awaited<ReturnType<typeof loadFile>>>();
  beforeAll(async () => {
    standIn();
    for (const { model } of CAST) loaded.set(model, await loadFile(model));
  }, 120_000);

  it.each(CAST.flatMap((one) => ACTS.map((act) => ({ ...one, act, doing: act.name }))))(
    '$id is drawn $doing like one who was there in time',
    async ({ id, model, act }) => {
      const file = loaded.get(model);
      if (file === undefined) throw new Error('no model');
      const fresh = async (): Promise<void> => {
        const scene = clone(file.scene);
        await bodyReady(scene);
        files.set(model, { ...file, scene });
      };
      await fresh();
      const late = await joints(id, act, true);
      /* Mounted a second time on the same file he has nothing to wait for. */
      const inTime = await joints(id, act, false);
      expect(late).toHaveLength(looksAt(act.motion).length * JOINTS.length);
      const walks = act.motion.speed > 0;
      const [his, right] = walks ? [reachOf(late), reachOf(inTime)] : [late, inTime];
      const furthest = Math.max(...his.map((at, i) => at.distanceTo(right[i] ?? new Vector3())));
      expect(furthest, 'metres from where he should be').toBeLessThan(APART_M);
    },
    60_000,
  );
});
