import { describe, expect, it } from 'vitest';
import { AnimationMixer, Group } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CHARACTERS, FACE_RIGS } from '@roomate/content';
import { authoredClips } from './clips/authorClips.ts';
import { onTheMark } from './clips/onTheMark.ts';
import { loadBody, loadFile } from './clips/posedBody.testkit.ts';
import { standingOf } from './firstPlaced.ts';

describe('putting a raccoon where he stands', () => {
  it('is the body every seat and worktop is fitted to, read once for each model', async () => {
    for (const { id } of CHARACTERS) {
      const url = `/assets/raccoon/${id}.glb`;
      const { scene, animations } = await loadFile(url);
      const stood = standingOf(scene, onTheMark(animations), false);
      expect(standingOf(scene, animations, false), id).toBe(stood);

      const body = (await loadBody(url)).pose('idle', 0);
      const { scale, offset } = stood.normalisation;
      const hips = scene.getObjectByName('mixamorigHips');
      expect(hips, id).toBeDefined();
      const lowest = Math.min(...body.points.map((p) => p.y));
      expect(lowest, id).toBeCloseTo(0, 2);
      const ankle = body.joint('mixamorigLeftFoot')?.elements[13];
      expect(stood.ankleOver, id).toBeCloseTo(ankle ?? 0, 3);
      expect(Math.hypot(offset.x, offset.z) * scale, id).toBeLessThan(0.35);
    }
  }, 60_000);

  it('is the same place whatever he is doing when he loads', async () => {
    for (const { id } of CHARACTERS) {
      const url = `/assets/raccoon/${id}.glb`;
      const { scene, animations } = await loadFile(url);
      const { normalisation, ankleOver } = standingOf(scene, animations, false);
      const clips = [
        ...onTheMark(animations),
        ...authoredClips(scene, animations, FACE_RIGS[id] ?? null),
      ];
      for (const [name, moments] of [
        ['idle', 10],
        ['seated', 2],
        ['walk', 2],
      ] as const) {
        const clip = clips.find((one) => one.name === name);
        if (clip === undefined) throw new Error(`${id} has no ${name}`);
        for (let i = 0; i < moments; i += 1) {
          /* Another copy of him, caught there, and already across town. */
          const busy = cloneSkeleton(scene);
          const mixer = new AnimationMixer(busy);
          mixer.clipAction(clip).play();
          mixer.setTime((clip.duration * i) / moments);
          const place = new Group();
          place.position.set(5.2, 0, 8.3);
          place.add(busy);
          place.updateMatrixWorld(true);
          const stood = standingOf(busy, animations, false);
          const from = `${id} at ${name} ${String(i)}`;
          expect(stood.normalisation.offset.distanceTo(normalisation.offset), from).toBeLessThan(
            1e-3,
          );
          expect(stood.normalisation.scale, from).toBeCloseTo(normalisation.scale, 4);
          expect(stood.ankleOver, from).toBeCloseTo(ankleOver ?? 0, 3);
        }
      }
    }
  }, 120_000);

  it('measures a young one as he is drawn', async () => {
    const { scene, animations } = await loadFile('/assets/raccoon/techbro.glb');
    const [grown, young] = [false, true].map((one) => standingOf(scene, animations, one));
    expect(young?.normalisation.scale).not.toBeCloseTo(grown?.normalisation.scale ?? 0, 2);
  });
});
