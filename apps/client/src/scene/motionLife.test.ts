/** The mood in the arms: which way it moves them, and which arms it may move. */

import { describe, expect, it } from 'vitest';
import { Bone, Group, Vector3 } from 'three';
import { EXPRESSION_POSTURE } from '@roomate/content';
import { applyLife, armFree, createLifeState, resolveLifeRig, type LifeRig } from './motionLife.ts';

/** A body facing +z with both arms hanging; `lift` turns the right forearm up, radians. */
function body(lift = 0): { rig: LifeRig; at: (name: string) => Vector3 } {
  const root = new Group();
  const bones = new Map<string, Bone>();
  const add = (name: string, parent: Group | Bone, x: number, y: number): Bone => {
    const bone = new Bone();
    bone.name = `mixamorig:${name}`;
    bone.position.set(x, y, 0);
    parent.add(bone);
    bones.set(name, bone);
    return bone;
  };
  const hips = add('Hips', root, 0, 0.4);
  const chest = add('Spine2', add('Spine', hips, 0, 0.1), 0, 0.15);
  add('Head', add('Neck', chest, 0, 0.1), 0, 0.05);
  for (const [side, x] of [
    ['Left', 0.15],
    ['Right', -0.15],
  ] as const) {
    const fore = add(`${side}ForeArm`, add(`${side}Arm`, chest, x, 0.05), 0, -0.15);
    add(`${side}Hand`, fore, 0, -0.15);
    if (side === 'Right') fore.rotation.x = -lift;
    add(`${side}Foot`, add(`${side}Leg`, add(`${side}UpLeg`, hips, x / 2, 0), 0, -0.2), 0, -0.2);
  }
  root.updateMatrixWorld(true);
  return {
    rig: resolveLifeRig(root),
    at: (name) => bones.get(name)?.getWorldPosition(new Vector3()) ?? new Vector3(),
  };
}

const feel = (rig: LifeRig, mood: string): void => {
  applyLife(rig, createLifeState(1), {
    delta: 0,
    speed: 0,
    moving: 0,
    lookAt: { yaw: 0, pitch: 0 },
    posture: EXPRESSION_POSTURE[mood] ?? null,
  });
};

describe('a mood in the arms', () => {
  it('has a cross raccoon and a proud one hold their elbows out, not in their ribs', () => {
    for (const mood of ['angry', 'proud', 'yawn']) {
      const { rig, at } = body();
      feel(rig, mood);
      expect(at('LeftForeArm').x, mood).toBeGreaterThan(0.16);
      expect(at('RightForeArm').x, mood).toBeLessThan(-0.16);
    }
  });

  it('never moves a hanging arm further in than his side', () => {
    for (const mood of Object.keys(EXPRESSION_POSTURE)) {
      const { rig, at } = body();
      feel(rig, mood);
      const across = at('LeftForeArm').distanceTo(at('RightForeArm'));
      expect(across, mood).toBeGreaterThan(0.29);
    }
  });

  it('leaves an arm the clip has raised to the clip', () => {
    const { rig, at } = body(2.2);
    expect(armFree(rig, 0)).toBe(1);
    expect(armFree(rig, 1)).toBe(0);
    const bend = (): number =>
      at('RightArm')
        .sub(at('RightForeArm'))
        .angleTo(at('RightHand').sub(at('RightForeArm')));
    const before = bend();
    feel(rig, 'angry');
    expect(bend()).toBeCloseTo(before, 5);
  });
});
