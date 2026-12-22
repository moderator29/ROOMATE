import { describe, expect, it } from 'vitest';
import { Bone, Group, Vector3 } from 'three';
import { bendLegs, findLegs } from './seatedLegs.ts';

/** A body facing +z, standing, with two straight legs under its hips. */
function body(turnY = 0): { root: Group; bones: Map<string, Bone> } {
  const root = new Group();
  root.rotation.y = turnY;
  const bones = new Map<string, Bone>();
  const hips = new Bone();
  hips.position.y = 0.6;
  root.add(hips);
  for (const [side, x] of [
    ['Left', 0.1],
    ['Right', -0.1],
  ] as const) {
    const thigh = new Bone();
    thigh.position.set(x, 0, 0);
    const shin = new Bone();
    shin.position.y = -0.3;
    const foot = new Bone();
    foot.position.y = -0.28;
    hips.add(thigh);
    thigh.add(shin);
    shin.add(foot);
    bones.set(`mixamorig:${side}UpLeg`, thigh);
    bones.set(`mixamorig:${side}Leg`, shin);
    bones.set(`mixamorig:${side}Foot`, foot);
  }
  root.updateMatrixWorld(true);
  return { root, bones };
}

const at = (bone: Bone): Vector3 => bone.getWorldPosition(new Vector3());

describe('knees bent on a seat', () => {
  it('swings each thigh forward and hangs each shin down, whichever way he faces', () => {
    for (const turn of [0, Math.PI / 2, Math.PI]) {
      const { root, bones } = body(turn);
      const legs = findLegs((name) => bones.get(name));
      expect(legs).toHaveLength(2);
      const forward = new Vector3(0, 0, 1).applyAxisAngle(new Vector3(0, 1, 0), turn);
      bendLegs(legs, forward, 1);
      root.updateMatrixWorld(true);
      for (const leg of legs) {
        const thigh = at(leg.shin as Bone)
          .sub(at(leg.thigh as Bone))
          .normalize();
        const shin = at(leg.foot as Bone)
          .sub(at(leg.shin as Bone))
          .normalize();
        expect(thigh.dot(forward)).toBeGreaterThan(0.95);
        expect(shin.y).toBeLessThan(-0.97);
      }
    }
  });

  it('leaves the clip alone at no weight', () => {
    const { bones } = body();
    const legs = findLegs((name) => bones.get(name));
    bendLegs(legs, new Vector3(0, 0, 1), 0);
    for (const leg of legs) expect(leg.thigh.quaternion.w).toBe(1);
  });
});
