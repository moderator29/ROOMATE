/**
 * The lap belt on every body that sits in the cabin, done up: round his
 * front it never runs through his fur, it rests on the tops of his thighs
 * (bridging the dip between them, as a strap pulled tight does), it is at
 * his lap and not his chest, and the buckle sits at his middle. Measured
 * off the posed model as the game draws it.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import { type Vector3 } from 'three';
import {
  AIRLINER_CABIN as C,
  BELT_OVER_HIP_M,
  CHARACTERS,
  SEAT_HIP_M,
  type CharacterId,
} from '@roomate/content';
import { loadBody, type PosedBody } from '../../../scene/clips/posedBody.testkit.ts';
import { lapBeltPath } from './lapBeltPath.ts';

/**
 * How far the strap may press into fur (fur gives under a strap pulled
 * tight, between the angles its outline is measured at), and the most it
 * may stand off where it rests.
 */
const INTO_FUR_M = 0.025;
const RESTS_WITHIN_M = 0.04;

const FLYERS: readonly CharacterId[] = [
  ...new Set<CharacterId>([
    ...C.passengers.map(([, , who]) => who),
    'boss',
    'billpayer',
    'freeloader',
  ]),
];

/** Points every two centimetres along the strap round his front (the anchor's rise left out). */
function along(half: readonly Vector3[]): Vector3[] {
  const out: Vector3[] = [];
  for (let i = 2; i < half.length; i += 1) {
    const a = half[i - 1];
    const b = half[i];
    if (a === undefined || b === undefined) continue;
    const n = Math.max(1, Math.ceil(a.distanceTo(b) / 0.02));
    for (let k = 0; k <= n; k += 1) out.push(a.clone().lerp(b, k / n));
  }
  return out;
}

describe.each(FLYERS.map((id) => ({ id })))('$id belted in', ({ id }) => {
  let body: PosedBody;
  let band: Vector3[];
  beforeAll(async () => {
    const model = CHARACTERS.find((c) => c.id === id)?.model;
    if (model === null || model === undefined) throw new Error(`${id} has no model`);
    body = (await loadBody(model)).pose('seated', 0);
    band = body.points.filter(
      (v) => Math.abs(v.y - (SEAT_HIP_M + BELT_OVER_HIP_M)) < 0.04 && v.z > body.hip.z - 0.02,
    );
  });

  /** Strap radius from his hip bone, less the furthest fur in a thin slice at its angle. */
  const standOff = (p: Vector3): number => {
    const angle = Math.atan2(p.z - body.hip.z, p.x - body.hip.x);
    let fur = 0;
    for (const v of band) {
      const a = Math.atan2(v.z - body.hip.z, v.x - body.hip.x);
      if (Math.abs(a - angle) > 0.05) continue;
      fur = Math.max(fur, Math.hypot(v.x - body.hip.x, v.z - body.hip.z));
    }
    return Math.hypot(p.x - body.hip.x, p.z - body.hip.z) - fur;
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

  it('rests on the tops of his thighs', () => {
    for (const half of lapBeltPath(id).halves) {
      const thighs = along(half).filter((p) => {
        const a = Math.atan2(p.z - body.hip.z, Math.abs(p.x - body.hip.x));
        return a > 0.25 && a < 1.05;
      });
      expect(thighs.length).toBeGreaterThan(0);
      expect(Math.min(...thighs.map(standOff)), 'closest it comes to his thighs').toBeLessThan(
        RESTS_WITHIN_M,
      );
    }
  });

  it('is at his lap, and buckles at his middle in front of him', () => {
    const { halves, buckle } = lapBeltPath(id);
    for (const half of halves) {
      for (const p of half.slice(1)) {
        expect(p.y - SEAT_HIP_M).toBeGreaterThan(0);
        expect(p.y - SEAT_HIP_M).toBeLessThan(0.2);
      }
    }
    expect(Math.abs(buckle.x - body.hip.x)).toBeLessThan(0.02);
    expect(buckle.z).toBeGreaterThan(body.hip.z);
  });
});
