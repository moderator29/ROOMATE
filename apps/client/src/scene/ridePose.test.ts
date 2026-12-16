/**
 * The two-bone reach puts a foot on a pedal: checked on a plain chain, a
 * hip, a knee and an ankle, the shape of a raccoon's leg.
 */

import { describe, expect, it } from 'vitest';
import { Bone, Vector3 } from 'three';
import { reachWith } from './ridePose.ts';

function leg(): { hip: Bone; knee: Bone; ankle: Bone } {
  const hip = new Bone();
  const knee = new Bone();
  const ankle = new Bone();
  hip.position.set(0, 0.45, 0);
  knee.position.set(0, -0.16, 0);
  ankle.position.set(0, -0.15, 0);
  hip.add(knee);
  knee.add(ankle);
  hip.updateMatrixWorld(true);
  return { hip, knee, ankle };
}

const side = new Vector3(1, 0, 0);

describe('reaching a pedal', () => {
  it('lands the ankle on any point the leg can reach, all round the crank', () => {
    for (let k = 0; k < 8; k += 1) {
      const { hip, knee, ankle } = leg();
      const angle = (k / 8) * Math.PI * 2;
      const length = 0.31;
      const target = new Vector3(
        0,
        0.45 + (-0.74 + Math.cos(angle) * 0.2) * length,
        (0.3 + Math.sin(angle) * 0.2) * length,
      );
      reachWith(hip, knee, ankle, target, side);
      const at = ankle.getWorldPosition(new Vector3());
      expect(at.distanceTo(target), `crank ${k}`).toBeLessThan(1e-3);
      /* The knee bends forward of the hip-to-ankle line, as a knee does. */
      const kneeAt = knee.getWorldPosition(new Vector3());
      const hipAt = hip.getWorldPosition(new Vector3());
      const line = target.clone().sub(hipAt);
      const out = kneeAt.clone().sub(hipAt);
      const cross = line.z * out.y - line.y * out.z;
      expect(cross, `crank ${k}`).toBeGreaterThan(0);
    }
  });

  it('keeps the bones their own length, and stretches out straight for a point too far', () => {
    const { hip, knee, ankle } = leg();
    reachWith(hip, knee, ankle, new Vector3(0, -1, 0.2), side);
    const h = hip.getWorldPosition(new Vector3());
    const k = knee.getWorldPosition(new Vector3());
    const a = ankle.getWorldPosition(new Vector3());
    expect(h.distanceTo(k)).toBeCloseTo(0.16, 5);
    expect(k.distanceTo(a)).toBeCloseTo(0.15, 5);
    expect(h.distanceTo(a)).toBeGreaterThan(0.309);
  });
});
