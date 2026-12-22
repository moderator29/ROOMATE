/**
 * Cloth off one raccoon's back sits on another's shoulders: none of it nods
 * with the head, whatever its rigger thought, and none of its weight is lost.
 */

import { expect, it } from 'vitest';
import { SkinnedMesh, Vector3 } from 'three';
import { getCharacter } from '@roomate/content';
import { loadFile } from './clips/posedBody.testkit.ts';
import { mendSkin } from './tailWeights.ts';

it('holds a collar still while the head turns', async () => {
  const model = getCharacter('banker').model;
  if (model === null) throw new Error('The Banker has a model.');
  const { scene } = await loadFile(model);
  const suit = scene.getObjectByProperty('isSkinnedMesh', true);
  if (!(suit instanceof SkinnedMesh)) throw new Error('The Banker has a skin.');
  const skin = suit as SkinnedMesh;
  const bones = skin.skeleton.bones;
  const at = (name: string): number => bones.findIndex((bone) => bone.name.endsWith(name));
  const weights = skin.geometry.getAttribute('skinWeight');
  const joints = skin.geometry.getAttribute('skinIndex');
  const held = (i: number, bone: number): number =>
    [0, 1, 2, 3].reduce(
      (sum, s) => sum + (joints.getComponent(i, s) === bone ? weights.getComponent(i, s) : 0),
      0,
    );
  const collar = Array.from({ length: weights.count }, (_, i) => i).filter(
    (i) => held(i, at('Head')) > 0 && held(i, at('Head')) < 0.4,
  );
  expect(collar.length).toBeGreaterThan(50);

  mendSkin(skin, 'cloth', 2);
  scene.updateMatrixWorld(true);
  const place = (i: number): Vector3 => skin.getVertexPosition(i, new Vector3());
  const before = collar.map(place);
  const head = bones[at('Head')];
  if (head === undefined) throw new Error('No head joint.');
  head.rotation.y += 0.6;
  scene.updateMatrixWorld(true);
  collar.forEach((i, n) => {
    expect(place(i).distanceTo(before[n] ?? new Vector3())).toBeLessThan(1e-6);
    const total = [0, 1, 2, 3].reduce((sum, s) => sum + weights.getComponent(i, s), 0);
    expect(total).toBeCloseTo(1, 1);
  });
});
