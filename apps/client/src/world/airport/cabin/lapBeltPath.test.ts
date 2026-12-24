/**
 * The lap belt on every body that sits in the cabin, done up: round his
 * front it never runs through his fur, it lies close on him, it is at his lap
 * and not his chest, and the buckle sits at his middle. Measured
 * off the posed model as the game draws it.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import { type Vector3 } from 'three';
import { BELT_OVER_HIP_M, CHARACTERS } from '@roomate/content';
import { loadBody, type PosedBody } from '../../../scene/clips/posedBody.testkit.ts';
import { trunkOf } from '../../../scene/clips/seatMeasure.testkit.ts';
import { cabinSeatFrame } from './cabinSeat.ts';
import { lapBeltPath } from './lapBeltPath.ts';

/**
 * How far the strap may press into fur (fur gives under a strap pulled
 * tight, between the angles its outline is measured at), and the most it
 * may stand off where it rests.
 */
const INTO_FUR_M = 0.025;
const RESTS_WITHIN_M = 0.04;

/** Points every half centimetre along the strap round his front (the anchor's rise left out). */
function along(half: readonly Vector3[]): Vector3[] {
  const out: Vector3[] = [];
  for (let i = 2; i < half.length; i += 1) {
    const a = half[i - 1];
    const b = half[i];
    if (a === undefined || b === undefined) continue;
    const n = Math.max(1, Math.ceil(a.distanceTo(b) / 0.005));
    for (let k = 0; k <= n; k += 1) out.push(a.clone().lerp(b, k / n));
  }
  return out;
}

const CAST = CHARACTERS.flatMap(({ id, model }) => (model === null ? [] : [{ id, model }]));

describe.each(CAST)('$id belted in', ({ id, model }) => {
  let body: PosedBody;
  let band: Vector3[];
  beforeAll(async () => {
    const loaded = await loadBody(model);
    body = loaded.sit(cabinSeatFrame(0, 0));
    band = trunkOf(loaded, body).filter(
      (v) => Math.abs(v.y - body.hip.y - BELT_OVER_HIP_M) < 0.04 && v.z > body.hip.z - 0.02,
    );
  });

  /** Strap radius from his hip bone, less the furthest fur in a thin slice at its angle. */
  const standOff = (p: Vector3): number => {
    const angle = Math.atan2(p.z, p.x);
    let fur = 0;
    for (const v of band) {
      const a = Math.atan2(v.z - body.hip.z, v.x - body.hip.x);
      if (Math.abs(a - angle) > 0.05) continue;
      fur = Math.max(fur, Math.hypot(v.x - body.hip.x, v.z - body.hip.z));
    }
    return Math.hypot(p.x, p.z) - fur;
  };

  it('never runs through his fur', () => {
    for (const half of lapBeltPath(id).halves) {
      for (const p of along(half)) {
        expect(standOff(p), `strap at ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`).toBeGreaterThan(
          -INTO_FUR_M,
        );
      }
    }
  });

  it('lies close on him', () => {
    for (const half of lapBeltPath(id).halves) {
      const beside = along(half).filter((p) => {
        const a = Math.atan2(p.z, Math.abs(p.x));
        return a > 0.25 && a < 1.05;
      });
      expect(beside.length).toBeGreaterThan(0);
      expect(Math.min(...beside.map(standOff)), 'closest it comes to him').toBeLessThan(
        RESTS_WITHIN_M,
      );
    }
  });

  it('is at his lap, and buckles at his middle in front of him', () => {
    const { halves, buckle } = lapBeltPath(id);
    for (const half of halves) {
      for (const p of half.slice(1)) {
        expect(p.y).toBeGreaterThan(0);
        expect(p.y).toBeLessThan(0.2);
      }
    }
    expect(Math.abs(buckle.x)).toBeLessThan(0.02);
    expect(buckle.z).toBeGreaterThan(0);
  });
});
