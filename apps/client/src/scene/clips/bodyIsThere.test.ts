/**
 * Every body in the cast is somewhere and solid, near and far.
 *
 * Bodies went missing from pictures on 22 December. A far level made while
 * its raccoon was fading in copied a see-through material and kept it; and a
 * bone weight that came out zero or NaN would do as much, since the bounds go
 * with the vertex and the renderer culls the whole raccoon.
 */

import { describe, expect, it } from 'vitest';
import { AnimationMixer, Box3, Material, Scene, SkinnedMesh, Vector3 } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CHARACTERS } from '@roomate/content';
import { attachLods, characterLodUrls } from '../../perf/characterLod.ts';
import { drawWith, seeThrough } from '../arriveSwap.ts';
import { ownMaterials } from '../nearFade.ts';
import { loadFile } from './posedBody.testkit.ts';

const BODIES = CHARACTERS.flatMap((c) => (c.model === null ? [] : [{ id: c.id, url: c.model }]));

describe('a loaded body', () => {
  it.each(BODIES)('$id is solid and takes up room, near and far', async ({ url }) => {
    const gltf = await loadFile(url);
    const far = await Promise.all(characterLodUrls(url).map(loadFile));
    const scene = new Scene();
    const body = cloneSkeleton(gltf.scene);
    scene.add(body);
    ownMaterials(body);
    /* A clip already playing, the far files already here, and he is still fading in. */
    const walk = gltf.animations.find(({ name }) => name === 'walk');
    if (walk === undefined) throw new Error(`${url} has no walk`);
    const mixer = new AnimationMixer(body);
    mixer.clipAction(walk).play();
    mixer.setTime(0.2);
    const stop = drawWith(scene, seeThrough(body));
    const levels = attachLods(
      body,
      far.map(({ scene: file }) => file),
    );
    stop();
    mixer.update(1);
    scene.updateMatrixWorld(true);
    expect(levels.map((list) => list.length)).toEqual([1, 1]);
    const skins: SkinnedMesh[] = [];
    body.traverse((o) => {
      if (o instanceof SkinnedMesh) skins.push(o as SkinnedMesh);
    });
    expect(skins).toHaveLength(3);
    for (const skin of skins) {
      const material: unknown = skin.material;
      if (!(material instanceof Material)) throw new Error('One skin, one material.');
      expect([material.opacity, material.transparent, material.visible]).toEqual([1, false, true]);
      const weight = skin.geometry.getAttribute('skinWeight');
      for (let i = 0; i < weight.count; i += 1) {
        const total = [0, 1, 2, 3].reduce((sum, k) => sum + weight.getComponent(i, k), 0);
        if (!(Math.abs(total - 1) < 0.02))
          throw new Error(`vertex ${String(i)} weighs ${String(total)}`);
      }
      skin.computeBoundingBox();
      const size = new Box3()
        .copy(skin.boundingBox ?? new Box3())
        .applyMatrix4(skin.matrixWorld)
        .getSize(new Vector3());
      expect(Math.min(size.x, size.y, size.z)).toBeGreaterThan(0.2);
      expect(Math.max(size.x, size.y, size.z)).toBeLessThan(4);
    }
  });
});
