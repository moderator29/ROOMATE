import { describe, expect, it } from 'vitest';
import { Object3D, type Quaternion, Vector3 } from 'three';
import { restLegOn } from './bedLegs.ts';

/** A leg from a hip at `hipY`: thigh and shin 0.2 m each, hanging forward and down. */
function leg(hipY: number): { thigh: Object3D; knee: Object3D; ankle: Object3D; root: Object3D } {
  const root = new Object3D();
  const thigh = new Object3D();
  const knee = new Object3D();
  const ankle = new Object3D();
  root.add(thigh);
  thigh.add(knee);
  knee.add(ankle);
  thigh.position.set(0, hipY, 0);
  /* Forward and down from the hip, and down again from the knee. */
  knee.position.set(0, -0.12, 0.16);
  ankle.position.set(0, -0.14, 0.14);
  root.updateMatrixWorld(true);
  return { thigh, knee, ankle, root };
}

const y = (bone: Object3D): number => bone.getWorldPosition(new Vector3()).y;

describe('legs in bed', () => {
  it('rest on the mattress when the clip has them in it, and keep their length', () => {
    const { thigh, knee, ankle } = leg(0.65);
    /* Hip 9 cm over a mattress at 0.56: as posed the knee is 3 cm in it, the ankle 17. */
    expect(y(knee)).toBeLessThan(0.56);
    expect(y(ankle)).toBeLessThan(0.56);
    const were: { bone: Object3D; turn: Quaternion }[] = [];
    restLegOn(thigh, knee, ankle, 0.56, 0.06, 0.045, 1, were);
    expect(y(knee)).toBeGreaterThanOrEqual(0.56 + 0.06 - 0.005);
    expect(y(ankle)).toBeGreaterThanOrEqual(0.56 + 0.045 - 0.005);
    const hip = thigh.getWorldPosition(new Vector3());
    expect(knee.getWorldPosition(new Vector3()).distanceTo(hip)).toBeCloseTo(0.2, 3);
    /* What it turned can be put back as it was. */
    expect(were.map((entry) => entry.bone)).toEqual([thigh, knee]);
  });

  it('leave alone a leg that already lies on it', () => {
    const { thigh, knee, ankle } = leg(1);
    const before = [thigh.quaternion.clone(), knee.quaternion.clone()];
    restLegOn(thigh, knee, ankle, 0.56, 0.06, 0.045, 1, []);
    expect(thigh.quaternion.angleTo(before[0] ?? thigh.quaternion)).toBeLessThan(1e-6);
    expect(knee.quaternion.angleTo(before[1] ?? knee.quaternion)).toBeLessThan(1e-6);
  });
});
