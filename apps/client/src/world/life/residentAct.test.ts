/**
 * Where the paws go, on every resident's own raccoon, measured on the posed
 * skeleton: a wave is up by the ears and out to the side, not at the chin.
 */

import { AnimationMixer, Group, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { RESIDENTS, residentName } from '@roomate/content';
import type { ResidentShown } from '@roomate/sim';
import { loadFile } from '../../scene/clips/posedBody.testkit.ts';
import { resolveLifeRig } from '../../scene/motionLife.ts';
import { findBone } from '../../scene/studio/idlePose.ts';
import { nearUrl } from './crowdCasting.ts';
import { applyResident, gestureShare } from './residentAct.ts';

const QUIET: ResidentShown = {
  id: 'x',
  doing: 'browse',
  gesture: null,
  gestureS: 0,
  gestureLasts: 0,
  lookAt: null,
  say: null,
  sayKey: '',
  pile: null,
};

/** Both paws, the shoulders and the head, in the body's frame, as shares of the height to the head. */
async function pawsOf(
  model: (typeof RESIDENTS)[number]['id'],
  shown: ResidentShown,
): Promise<{ left: Vector3; right: Vector3; shoulder: Vector3; head: Vector3 }> {
  const gltf = await loadFile(nearUrl(model));
  const root = new Group();
  root.add(gltf.scene);
  const mixer = new AnimationMixer(gltf.scene);
  const idle = gltf.animations.find((clip) => clip.name === 'idle');
  const rig = resolveLifeRig(root, gltf.scene);
  if (idle !== undefined) mixer.clipAction(idle).play();
  mixer.update(0.4);
  applyResident(rig, shown, 0.1);
  root.updateMatrixWorld(true);
  const at = (name: string): Vector3 =>
    findBone(gltf.scene, `mixamorig:${name}`)?.getWorldPosition(new Vector3()) ?? new Vector3();
  const head = at('Head');
  const feet = at('LeftFoot').y;
  const tall = head.y - feet;
  const scaled = (v: Vector3): Vector3 => v.setY(v.y - feet).divideScalar(tall);
  return {
    left: scaled(at('LeftHand')),
    right: scaled(at('RightHand')),
    shoulder: scaled(at('RightArm')),
    head: scaled(head),
  };
}

describe('a resident’s arms', () => {
  it.each(RESIDENTS.map((one) => [residentName(one), one.id] as const))(
    '%s waves beside the ears, holds a broom in front, and objects with both paws',
    async (_, model) => {
      const wave = await pawsOf(model, {
        ...QUIET,
        gesture: 'wave',
        gestureS: 1,
        gestureLasts: 2.6,
      });
      /* His right is towards -x. Well out from the head, and higher than the shoulder. */
      expect(wave.head.x - wave.right.x).toBeGreaterThan(0.25);
      expect(wave.right.y - wave.shoulder.y).toBeGreaterThan(0.12);

      const sweep = await pawsOf(model, { ...QUIET, doing: 'sweep' });
      for (const paw of [sweep.left, sweep.right]) {
        expect(paw.z).toBeGreaterThan(0.12);
        expect(paw.y).toBeLessThan(sweep.shoulder.y);
      }

      const object = await pawsOf(model, {
        ...QUIET,
        gesture: 'object',
        gestureS: 1.18,
        gestureLasts: 3.4,
      });
      expect(object.left.x - object.right.x).toBeGreaterThan(0.45);
      expect(Math.min(object.left.z, object.right.z)).toBeGreaterThan(0.05);

      /* Over his pile: one paw still has the broom, the other is pointing at what you did. */
      const blame = await pawsOf(model, {
        ...QUIET,
        doing: 'sweep',
        gesture: 'object',
        gestureS: 1.18,
        gestureLasts: 3.4,
      });
      expect(blame.left.distanceTo(sweep.left)).toBeLessThan(0.15);
      expect(blame.right.z).toBeGreaterThan(sweep.right.z);

      const sigh = await pawsOf(model, {
        ...QUIET,
        doing: 'sweep',
        gesture: 'sigh',
        gestureS: 1.3,
        gestureLasts: 2.6,
      });
      expect(sigh.head.z).toBeGreaterThan(sweep.head.z);
    },
    60_000,
  );
});

describe('a gesture in time', () => {
  it('eases in, holds and eases out', () => {
    expect(gestureShare(0, 2.6, 0.3, 0.4)).toBe(0);
    expect(gestureShare(1.3, 2.6, 0.3, 0.4)).toBe(1);
    expect(gestureShare(2.6, 2.6, 0.3, 0.4)).toBe(0);
  });
});
