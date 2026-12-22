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
import { AnimationMixer, Quaternion, type Object3D, type Vector3 } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  AUTHORED_CLIP_DEFS,
  CHARACTERS,
  EXPRESSION_POSTURE,
  LOOK_AT,
  isAuthoredClip,
} from '@roomate/content';
import { ClipPose } from '../clipPose.ts';
import { applyLife, createLifeState, eyesFor, resolveLifeRig } from '../motionLife.ts';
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
    const own = new ClipPose(root);
    for (const clip of clips) {
      const mixer = new AnimationMixer(root);
      mixer.clipAction(clip).play();
      for (const yaw of LOOKS) {
        for (const at of [0.2, 0.5, 0.8]) {
          mixer.setTime(clip.duration * at);
          own.take();
          /* A long step, so the look has got where it is going. */
          applyLife(rig, createLifeState(1), {
            delta: 10,
            speed: 0,
            moving: 0,
            lookAt: { yaw, pitch: 0 },
            posture: EXPRESSION_POSTURE['guilty'] ?? null,
          });
          own.keep();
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

  it('follows somebody all the way round him: eyes, then the head, then the shoulders', async () => {
    const gltf = await loadFile(model);
    /* The stand he waits about in. */
    const stand = authoredClips(gltf.scene, gltf.animations, faceOf(model)).find(
      ({ name }) => name === 'stand',
    );
    if (stand === undefined) throw new Error('no stand');
    const root = cloneSkeleton(gltf.scene);
    const rig = resolveLifeRig(root);
    const { chest, head, chestAhead, faceAhead } = rig;
    if (chest === undefined || head === undefined || chestAhead === null || faceAhead === null)
      throw new Error('no chest or no head');
    const mixer = new AnimationMixer(root);
    mixer.clipAction(stand).play();
    mixer.setTime(0);
    /* The life goes over the stand afresh each frame, as the rig lays it, and never adds up. */
    const stood = new Map<Object3D, Quaternion>();
    root.traverse((bone) => stood.set(bone, bone.quaternion.clone()));
    const state = createLifeState(1);
    const delta = 1 / 30;
    let most = 0;
    let jump = 0;
    let before: number | null = null;
    const arrived: Record<'eyes' | 'head' | 'shoulders', number | null> = {
      eyes: null,
      head: null,
      shoulders: null,
    };
    const ahead = 2;
    for (let t = 0; t < 14; t += delta) {
      /* In front of him for a moment, then stepping to his side, then all the way round and back. */
      const yaw =
        t < ahead ? 0 : t < ahead + 3 ? 1.9 : Math.PI * Math.sin((t - ahead - 3) * 0.7 + 0.65);
      const look = { yaw, pitch: 0 };
      for (const [bone, turn] of stood) bone.quaternion.copy(turn);
      applyLife(rig, state, {
        delta,
        speed: 0,
        moving: 0,
        lookAt: look,
        standing: true,
      });
      const [body, face] = [heading(chest, chestAhead), heading(head, faceAhead)];
      if (body === null || face === null) throw new Error('he fell over');
      const turned = Math.atan2(Math.sin(face - body), Math.cos(face - body));
      most = Math.max(most, Math.abs(turned));
      if (before !== null) jump = Math.max(jump, Math.abs(turned - before));
      before = turned;
      if (t < ahead) continue;
      if (Math.abs(eyesFor(state, look).x) > 0.5) arrived.eyes ??= t;
      if (state.lookYaw > LOOK_AT.maxYaw / 2) arrived.head ??= t;
      if (state.shoulderYaw > LOOK_AT.shoulders.most / 2) arrived.shoulders ??= t;
    }
    expect((most * 180) / Math.PI, 'degrees from his chest').toBeLessThan(70);
    expect((jump * 180) / Math.PI, 'degrees in one frame').toBeLessThan(13);
    const { eyes, head: neck, shoulders } = arrived;
    if (eyes === null || neck === null || shoulders === null)
      throw new Error(`something never came round: ${JSON.stringify(arrived)}`);
    expect(eyes).toBeLessThan(neck);
    expect(neck).toBeLessThan(shoulders);
  }, 60_000);

  it('keeps his eyes on somebody while the clip goes on, and his chin down', async () => {
    const gltf = await loadFile(model);
    const root = cloneSkeleton(gltf.scene);
    const rig = resolveLifeRig(root);
    const { head, faceAhead } = rig;
    if (head === undefined || faceAhead === null) throw new Error('no head');
    const clips = [
      ...gltf.animations,
      ...authoredClips(gltf.scene, gltf.animations, faceOf(model)),
    ].filter(({ name }) => ['stand', 'talk', 'listen', 'hands-hips', 'seated'].includes(name));
    expect(clips).toHaveLength(5);
    const yaw = 0.6;
    const wrong: string[] = [];
    /* The clip's own pose under each look, as the rig keeps it. */
    const own = new ClipPose(root);
    for (const clip of clips) {
      const mixer = new AnimationMixer(root);
      mixer.clipAction(clip).play();
      for (const [at, mood, pitch] of [
        [0.1, 'proud', 0],
        [0.35, 'proud', 0],
        [0.6, 'guilty', LOOK_AT.maxPitch],
        [0.85, 'guilty', LOOK_AT.maxPitch],
      ] as const) {
        mixer.setTime(clip.duration * at);
        own.take();
        applyLife(rig, createLifeState(1), {
          delta: 10,
          speed: 0,
          moving: 0,
          lookAt: { yaw, pitch },
          posture: EXPRESSION_POSTURE[mood] ?? null,
        });
        own.keep();
        const way = faceAhead.clone().applyQuaternion(head.getWorldQuaternion(new Quaternion()));
        const off = Math.atan2(way.x, way.z) - yaw * (LOOK_AT.neck + LOOK_AT.head);
        const when = `${clip.name} at ${String(at)}`;
        if (Math.abs(off) > 0.3) wrong.push(`${when}: ${off.toFixed(2)} off`);
        if (way.y > Math.sin(LOOK_AT.mostUp) + 0.02) wrong.push(`${when}: chin up`);
        if (way.y < -Math.sin(LOOK_AT.mostDown) - 0.02) wrong.push(`${when}: chin on his chest`);
      }
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    }
    expect(wrong).toEqual([]);
  }, 60_000);
});
