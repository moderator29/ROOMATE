/**
 * What a feeling does to a body that has something at its lips: `smug`
 * throws the chest and chin back, and that carried the mouth off the
 * bottle the clip had just put to it.
 */

import { describe, expect, it } from 'vitest';
import { Euler, Object3D, Quaternion } from 'three';
import { EXPRESSION_POSTURE } from '@roomate/content';
import { applyLife, createLifeState, resolveLifeRig } from '../motionLife.ts';

/** Degrees the head has tipped after a spine, chest, neck and head took the feeling. */
function headTurn(expression: string, sipping: number): number {
  const root = new Object3D();
  let top = root;
  for (const name of ['Hips', 'Spine', 'Spine2', 'Neck', 'Head']) {
    const bone = new Object3D();
    bone.name = `mixamorig:${name}`;
    bone.position.y = 0.1;
    top.add(bone);
    top = bone;
  }
  root.updateMatrixWorld(true);
  applyLife(resolveLifeRig(root), createLifeState(1), {
    delta: 0,
    speed: 0,
    moving: 0,
    sipping,
    posture: EXPRESSION_POSTURE[expression] ?? null,
  });
  root.updateMatrixWorld(true);
  const pitch = new Euler().setFromQuaternion(top.getWorldQuaternion(new Quaternion())).x;
  return Math.abs((pitch * 180) / Math.PI);
}

describe('a feeling, with something at his lips', () => {
  it.each(['smug', 'proud', 'sleepy'])('%s barely moves his head off it', (expression) => {
    const free = headTurn(expression, 0);
    expect(free).toBeGreaterThan(15);
    /* Degrees, not a share of the free turn: that one is held to where his neck stops (`LOOK_AT.mostUp`). */
    expect(headTurn(expression, 1)).toBeLessThan(9);
  });
});
