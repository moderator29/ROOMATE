/**
 * His own paws on the wheel, for every raccoon who can sit there: read off
 * the shipped bodies, laid on the rim and turned with it.
 */

import { describe, expect, it } from 'vitest';
import { CHARACTERS, DRIVER_EYE, DRIVER_WHEEL, HERO_CAR, STAND_IN_MODEL } from '@roomate/content';
import { Matrix4, Vector3 } from 'three';
import { loadFile } from '../../../scene/clips/posedBody.testkit.ts';
import { STEERING_MOUNT, STEERING_RIM_M } from './cabin.ts';
import { wheelAngle } from './heroCar.ts';
import { cutPaws, type PawMesh } from './pawMesh.ts';
import { pawOnRim, posePaws, type PawJoints } from './pawPose.ts';

const newJoints = (): PawJoints => ({
  joints: [new Matrix4(), new Matrix4(), new Matrix4(), new Matrix4()],
});

/** Every corner of the paws in the cabin, with how much of it is paw rather than sleeve. */
function skinAt(paws: PawMesh, angle: number): { at: Vector3; paw: number; left: boolean }[] {
  const pose = newJoints();
  const rest = [
    pawOnRim(1, paws.scale, new Matrix4()),
    pawOnRim(-1, paws.scale, new Matrix4()),
  ] as const;
  posePaws(paws, rest, angle, 1, pose);
  const fore = paws.fore.map((m) => m.clone().invert());
  const { position, skinWeight, skinIndex } = paws.geometry.attributes;
  if (!position || !skinWeight || !skinIndex) throw new Error('no skin');
  return Array.from({ length: position.count }, (_, i) => {
    const p = new Vector3().fromBufferAttribute(position, i);
    const s = skinIndex.getX(i) === 0 ? 0 : 1;
    const [paw, arm, back] = [pose.joints[s === 0 ? 0 : 2], pose.joints[s === 0 ? 1 : 3], fore[s]];
    if (back === undefined) throw new Error('no forearm');
    const at = p.clone().applyMatrix4(paw).multiplyScalar(skinWeight.getX(i));
    at.addScaledVector(p.clone().applyMatrix4(back).applyMatrix4(arm), skinWeight.getY(i));
    return { at, paw: skinWeight.getX(i), left: s === 0 };
  });
}

const column = new Matrix4()
  .makeRotationX(STEERING_MOUNT.tilt)
  .setPosition(new Vector3(...STEERING_MOUNT.at));

/** How far a point is from the middle of the rim's padding. */
function offRim(at: Vector3): number {
  const p = at.clone().applyMatrix4(column.clone().invert());
  return Math.hypot(Math.hypot(p.x, p.y) - STEERING_RIM_M, p.z);
}

describe.each(CHARACTERS.map((c) => [c.id, c.model ?? STAND_IN_MODEL] as const))('%s', (_, url) => {
  it('has both paws round the rim, straight ahead and on full lock', async () => {
    const paws = cutPaws((await loadFile(url)).scene);
    if (paws === null) throw new Error('no paws');
    expect((paws.geometry.index?.count ?? 0) / 3).toBeLessThan(18_500);
    for (const steer of [0, HERO_CAR.maxSteer, -HERO_CAR.maxSteer]) {
      const skin = skinAt(paws, wheelAngle(steer));
      for (const left of [true, false]) {
        const paw = skin.filter((v) => v.left === left && v.paw > 0.9);
        const near = paw.filter((v) => offRim(v.at) < 0.045);
        expect(near.length / paw.length).toBeGreaterThan(0.25);
        /* None of it in front of the glass he looks through, or up in his eyes. */
        const eye = new Vector3(...DRIVER_EYE.at);
        for (const { at } of skin.filter((v) => v.left === left)) {
          if (at.z < DRIVER_EYE.at[2]) continue;
          expect(at.distanceTo(eye)).toBeGreaterThan(DRIVER_EYE.nearM / HERO_CAR.fit);
        }
      }
    }
  }, 60_000);
});

describe('the wheel', () => {
  it('goes round the way he steers, by as much, and stops at its lock', () => {
    /* Left is positive; from his seat, looking down +Z, that is a turn about -Z. */
    expect(wheelAngle(0)).toBeCloseTo(0);
    expect(wheelAngle(HERO_CAR.maxSteer / 2)).toBeCloseTo(-DRIVER_WHEEL.lock / 2);
    expect(wheelAngle(HERO_CAR.maxSteer * 3)).toBeCloseTo(-DRIVER_WHEEL.lock);
    const left = new Vector3(0, 1, 0).applyAxisAngle(new Vector3(0, 0, 1), wheelAngle(0.5));
    expect(left.x).toBeGreaterThan(0);
  });
});
