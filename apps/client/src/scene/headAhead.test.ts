/**
 * Untold where to look, whoever stands or sits there faces the way he stands
 * or sits. The clip that listens looked 59 degrees off, past whoever was
 * talking, most of the time (23 December).
 */

import { beforeAll, describe, expect, it, vi } from 'vitest';
import type * as Drei from '@react-three/drei';
import type * as Fiber from '@react-three/fiber';
import { Quaternion, Vector3, type Object3D } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CHARACTERS, FLAT_3B, HEAD_AHEAD, type CharacterClip } from '@roomate/content';
import { restFrameFor } from '@roomate/sim';
import { wearerReady } from './bodyReady.ts';
import { loadFile } from './clips/posedBody.testkit.ts';
import { LOOK_HEIGHT_M, type Motion } from './motion.ts';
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
/** Seconds he is watched for, and from when: he takes up a clip first. */
const WATCHED = 14;
const FROM = 1.5;
/** Degrees over the hold that no eye would see. */
const SLACK = 2;
/** Degrees his head may turn from one frame to the next as he is told where to look, and let go: under 400 a second. */
const MOST_JUMP = 13;

/** The world's degrees his face may be up, and down, and his head over to one shoulder. */
const MOST_UP = 24;
const MOST_DOWN = 38;
const MOST_ROLL = 12;

const stood: Motion = { x: 2, z: 2, facing: 0, speed: 0, action: null };
const chair = FLAT_3B.objects.find(({ kind }) => kind === 'chair');
const rest = chair === undefined ? undefined : restFrameFor(chair, 'sit', 0);
const sat: Motion = {
  ...stood,
  x: rest?.origin.x ?? 0,
  z: rest?.origin.z ?? 0,
  rest: rest ?? null,
};
const DOING: readonly { readonly clip: CharacterClip; readonly motion: Motion }[] = [
  { clip: 'talk', motion: stood },
  { clip: 'seated-talk', motion: sat },
  { clip: 'seated-listen', motion: sat },
];

describe('nobody told him where to look', () => {
  const loaded = new Map<string, Awaited<ReturnType<typeof loadFile>>>();
  beforeAll(async () => {
    standIn();
    for (const { model } of CAST) loaded.set(model, await loadFile(model));
  }, 120_000);

  /** Degrees his face is round from the way his body faces, every frame, to his left and right. */
  async function faces(
    { id, model }: (typeof CAST)[number],
    motion: Motion,
    each: (t: number) => void = () => undefined,
    level: (now: { readonly pitch: number; readonly roll: number }) => void = () => undefined,
  ): Promise<number[]> {
    const file = loaded.get(model);
    if (file === undefined) throw new Error('no model');
    const scene = clone(file.scene);
    await wearerReady(scene, { characterId: id, animations: file.animations, young: false });
    files.set(model, { ...file, scene });
    const bone = (root: Object3D, name: string): Object3D => {
      const found = root.getObjectByName(name);
      if (found === undefined) throw new Error(`no ${name}`);
      return found;
    };
    file.scene.updateMatrixWorld(true);
    const built = bone(file.scene, 'mixamorigHead').getWorldQuaternion(new Quaternion());
    const into = built.invert();
    const ahead = new Vector3(0, 0, 1).applyQuaternion(into);
    const across = new Vector3(1, 0, 0).applyQuaternion(into);
    const facing = motion.rest === undefined || motion.rest === null ? 0 : motion.rest.facing;
    const seen: number[] = [];
    await played(CharacterRig, id, motion, WATCHED, (now, t) => {
      each(t);
      if (t < FROM) return;
      now.scene.updateMatrixWorld(true);
      const turn = bone(now.scene, 'mixamorigHead').getWorldQuaternion(new Quaternion());
      const face = ahead.clone().applyQuaternion(turn);
      level({
        pitch: (Math.asin(face.y) * 180) / Math.PI,
        roll: (Math.asin(across.clone().applyQuaternion(turn).y) * 180) / Math.PI,
      });
      const round = Math.atan2(face.x, face.z) - facing;
      seen.push((Math.atan2(Math.sin(round), Math.cos(round)) * 180) / Math.PI);
    });
    return seen;
  }

  it.each(CAST.flatMap((one) => DOING.map((doing) => ({ ...one, ...doing }))))(
    '$id faces ahead in $clip',
    async ({ clip, motion, ...one }) => {
      const seen = await faces(one, { ...motion, clip });
      expect(Math.max(...seen.map(Math.abs))).toBeLessThan(HEAD_AHEAD.degrees + SLACK);
    },
    60_000,
  );

  /*
   * And level: neither at the ceiling nor lying on his shoulder, whoever he
   * looks at, somebody on the floor, at his own height or up a ladder.
   */
  it.each(CAST)(
    '$id holds his head up, looking down, level and up',
    async ({ ...one }) => {
      const pitches: number[] = [];
      for (const y of [0.35, LOOK_HEIGHT_M, 2.2]) {
        const seen: { pitch: number; roll: number }[] = [];
        const lookAt = { x: stood.x + 1.05, y, z: stood.z + 0.75 };
        await faces(one, { ...stood, lookAt, talk: 0.5 }, undefined, (now) => seen.push(now));
        const pitch = seen.map((now) => now.pitch);
        expect(Math.max(...pitch), `degrees up, looking at ${y} m`).toBeLessThan(MOST_UP);
        expect(Math.min(...pitch), `degrees down, looking at ${y} m`).toBeGreaterThan(-MOST_DOWN);
        expect(
          Math.max(...seen.map(({ roll }) => Math.abs(roll))),
          `degrees over to a shoulder, looking at ${y} m`,
        ).toBeLessThan(MOST_ROLL);
        pitches.push(pitch.reduce((sum, now) => sum + now, 0) / pitch.length);
      }
      const [down, level, up] = pitches as [number, number, number];
      expect(down).toBeLessThan(level - 3);
      expect(up).toBeGreaterThan(level + 3);
    },
    60_000,
  );

  it('turns to a voice and back again without a jerk', async () => {
    const motion: Motion = { ...sat, clip: 'seated-listen' };
    const [one] = CAST;
    if (one === undefined) throw new Error('no cast');
    const seen = await faces(one, motion, (t) => {
      const side = motion.rest?.facing ?? 0;
      motion.lookAt =
        Math.floor(t / 2) % 2 === 0
          ? null
          : {
              x: motion.x + 3 * Math.sin(side + 1.2),
              y: 1.2,
              z: motion.z + 3 * Math.cos(side + 1.2),
            };
    });
    const jump = Math.max(...seen.slice(1).map((now, i) => Math.abs(now - (seen[i] ?? now))));
    expect(Math.max(...seen)).toBeGreaterThan(35);
    expect(jump).toBeLessThan(MOST_JUMP);
  }, 60_000);
});
