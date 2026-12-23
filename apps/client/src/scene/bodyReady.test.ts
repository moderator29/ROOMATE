import { expect, it } from 'vitest';
import { SkinnedMesh, type Object3D } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { bodyReady, wearerReady } from './bodyReady.ts';
import { installFur } from './furLife.ts';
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
  installFur(own);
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

it('leaves nothing of his skin to be done as he mounts', async () => {
  const { scene } = await loadFile(BODIES[1] ?? '');
  await bodyReady(scene);
  const own = cloneSkeleton(scene);
  jointPaws(own);
  own.traverse((node) => {
    if (node instanceof SkinnedMesh) expect(mendSome(node as SkinnedMesh)).toBe(false);
  });
});

it('gives a passer-by the skin and the tail they would have had all at once', async () => {
  const url = '/assets/raccoon/nurse.glb';
  const [slowly, atOnce] = await Promise.all([loadFile(url), loadFile(url)]);
  await bodyReady(slowly.scene, 'passerby');
  const [ready, plain] = [slowly, atOnce].map(({ scene }) => {
    const own = cloneSkeleton(scene);
    installFur(own);
    const out: unknown[] = [];
    own.traverse((node) => {
      if (!(node instanceof SkinnedMesh)) return;
      const { attributes } = (node as SkinnedMesh).geometry;
      for (const name of Object.keys(attributes).sort())
        out.push(name, Array.from(attributes[name]?.array ?? []));
    });
    return out;
  });
  expect(ready).toEqual(plain);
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

it('has his clips and his stance worked out too, the same as all at once', async () => {
  const [ready, atOnce] = await Promise.all([loadFile(BODIES[0] ?? ''), loadFile(BODIES[0] ?? '')]);
  const { scene, animations } = ready;
  const asks = { characterId: 'boss', animations, young: false } as const;
  const made = wearerReady(scene, asks);
  expect(wearerReady(scene, asks)).toBe(made);
  await made;
  const of = (file: typeof ready) => {
    const clips = [
      ...onTheMark(file.animations),
      ...authoredClips(file.scene, file.animations, FACE_RIGS['boss'] ?? null),
    ];
    return { clips, stands: standingOf(file.scene, clips, false) };
  };
  const slowly = of(ready);
  /* Known by now: asked with no clips at all, it is the same answer. */
  expect(slowly.stands).toBe(standingOf(scene, [], false));
  const straight = of(atOnce);
  expect(slowly.stands).toEqual(straight.stands);
  expect(slowly.clips.map(({ name }) => name)).toEqual(straight.clips.map(({ name }) => name));
  expect(worn(scene)).toEqual(worn(atOnce.scene));
});
