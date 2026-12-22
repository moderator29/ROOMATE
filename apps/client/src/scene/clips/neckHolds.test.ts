/**
 * Nobody's head goes further round than a neck does.
 *
 * In a film draft of 22 December the Freeloader stood facing us and showed
 * us the back of his head. The clip had turned it some of the way and the
 * look had turned it the rest: each was within its own limit, and nothing
 * held the sum. Every acting clip is played on the shipped models here with
 * the hardest look there is to either side.
 */

import { describe, expect, it } from 'vitest';
import { AnimationMixer, Quaternion, Vector3, type Object3D } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  AUTHORED_CLIP_DEFS,
  CHARACTERS,
  EXPRESSION_POSTURE,
  LOOK_AT,
  isAuthoredClip,
} from '@roomate/content';
import { applyLife, createLifeState, resolveLifeRig } from '../motionLife.ts';
import { authoredClips } from './authorClips.ts';
import { faceOf, loadFile } from './posedBody.testkit.ts';

const CAST = CHARACTERS.flatMap((c) => (c.model === null ? [] : [{ id: c.id, model: c.model }]));
const LOOKS = [-LOOK_AT.maxYaw, LOOK_AT.maxYaw];
/** A chest or a face this near to upright says which way it is turned; lying down, neither does. */
const UPRIGHT = 0.8;

/** Which way a bone faces across the floor, radians; null when it is not upright enough to say. */
function heading(bone: Object3D, ahead: Vector3): number | null {
  const v = ahead.clone().applyQuaternion(bone.getWorldQuaternion(new Quaternion()));
  return Math.hypot(v.x, v.z) < UPRIGHT ? null : Math.atan2(v.x, v.z);
}

describe.each(CAST)('$id', ({ model }) => {
  it('never turns his face past his own shoulder, whatever he is doing or looking at', async () => {
    const gltf = await loadFile(model);
    const clips = [
      ...gltf.animations,
      ...authoredClips(gltf.scene, gltf.animations, faceOf(model)),
    ].filter(({ name }) => !isAuthoredClip(name) || AUTHORED_CLIP_DEFS[name].seat !== true);
    const root = cloneSkeleton(gltf.scene);
    const rig = resolveLifeRig(root);
    const { chest, head, chestAhead, faceAhead } = rig;
    if (chest === undefined || head === undefined || chestAhead === null || faceAhead === null)
      throw new Error('no chest or no head');
    const wrong = new Set<string>();
    for (const clip of clips) {
      const mixer = new AnimationMixer(root);
      mixer.clipAction(clip).play();
      for (const yaw of LOOKS) {
        for (const at of [0.2, 0.5, 0.8]) {
          mixer.setTime(clip.duration * at);
          /* A long step, so the look has got where it is going. */
          applyLife(rig, createLifeState(1), {
            delta: 10,
            speed: 0,
            moving: 0,
            lookAt: { yaw, pitch: 0 },
            posture: EXPRESSION_POSTURE['guilty'] ?? null,
          });
          const [body, face] = [heading(chest, chestAhead), heading(head, faceAhead)];
          if (body === null || face === null) continue;
          const turned = Math.abs(Math.atan2(Math.sin(face - body), Math.cos(face - body)));
          if (turned > LOOK_AT.mostYaw + 0.12)
            wrong.add(`${clip.name}: ${((turned * 180) / Math.PI).toFixed(0)} degrees`);
        }
      }
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    }
    expect([...wrong]).toEqual([]);
  }, 60_000);
});
