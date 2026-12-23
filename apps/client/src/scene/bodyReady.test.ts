import { expect, it } from 'vitest';
import { SkinnedMesh, type Object3D } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { bodyReady } from './bodyReady.ts';
import { loadFile } from './clips/posedBody.testkit.ts';
import { jointPaws } from './handheld/pawJoints.ts';
import { mendSome, mendWeights } from './tailWeights.ts';
import { authoredClips } from './clips/authorClips.ts';
import { onTheMark } from './clips/onTheMark.ts';
import { standingOf } from './firstPlaced.ts';
import { FACE_RIGS } from '@roomate/content';

/** The Boss, whose feet are parted (which gives him new points), and one whose are not. */
const BODIES = ['/assets/raccoon/boss.glb', '/assets/raccoon/nurse.glb'];

/** Everything about a mounted raccoon's skin that any of this changes. */
function worn(model: Object3D): unknown[] {
  const own = cloneSkeleton(model);
  mendWeights(own);
  jointPaws(own);
  const out: unknown[] = [];
  own.traverse((node) => {
    if (!(node instanceof SkinnedMesh)) return;
    const { geometry, skeleton } = node as SkinnedMesh;
    out.push(
      ...['position', 'skinIndex', 'skinWeight'].map((name) =>
        Array.from(geometry.getAttribute(name).array),
      ),
      Array.from(geometry.getIndex()?.array ?? []),
      skeleton.bones.map((bone) => [bone.name, ...bone.position.toArray()]),
    );
  });
  return out;
}

it.each(BODIES)('gives %s the skin he would have had all at once', async (url) => {
  const [slowly, atOnce] = await Promise.all([loadFile(url), loadFile(url)]);
  await bodyReady(slowly.scene);
  expect(worn(slowly.scene)).toEqual(worn(atOnce.scene));
});

it('is finished on the spot for somebody who cannot wait', async () => {
  const url = BODIES[0] ?? '';
  const [asked, atOnce] = await Promise.all([loadFile(url), loadFile(url)]);
  const ready = bodyReady(asked.scene);
  const early = worn(asked.scene);
  expect(early).toEqual(worn(atOnce.scene));
  await ready;
  expect(worn(asked.scene)).toEqual(early);
});

it('leaves nothing heavy to the frame he is mounted in, and changes nothing about him', async () => {
  const [ready, atOnce] = await Promise.all([loadFile(BODIES[0] ?? ''), loadFile(BODIES[0] ?? '')]);
  const wearer = { characterId: 'boss', animations: ready.animations, young: false } as const;
  await bodyReady(ready.scene, wearer);
  /* What mounting asks for: all of it known by now, the very same answers. */
  const own = cloneSkeleton(ready.scene);
  mendWeights(own);
  jointPaws(own);
  let left = 0;
  own.traverse((node) => {
    if (node instanceof SkinnedMesh && mendSome(node as SkinnedMesh)) left += 1;
  });
  expect(left).toBe(0);
  const clips = authoredClips(ready.scene, ready.animations, null);
  expect(authoredClips(ready.scene, ready.animations, null)).toBe(clips);
  const slowly = standingOf(ready.scene, [...onTheMark(ready.animations), ...clips], false);
  const straight = standingOf(
    atOnce.scene,
    [
      ...onTheMark(atOnce.animations),
      ...authoredClips(atOnce.scene, atOnce.animations, FACE_RIGS['boss'] ?? null),
    ],
    false,
  );
  expect(slowly).toEqual(straight);
  /* Mounting mends him once more with his fingers on, as `installFur` does. */
  const mounted = cloneSkeleton(atOnce.scene);
  mendWeights(mounted);
  jointPaws(mounted);
  mendWeights(mounted);
  expect(worn(ready.scene)).toEqual(worn(atOnce.scene));
});
