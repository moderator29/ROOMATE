/**
 * A head is one hard thing. The rigging tool gave its skin to the neck and
 * the shoulders too, and faces sheared: glasses that are part of the art slid
 * down the cheek as he sat (22 December, the case shot).
 */

import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '@roomate/content';
import { loadBody, type PosedBody } from './posedBody.testkit.ts';

/** The skin from this far over the head joint, metres: eyes, muzzle, ears. */
const FACE_OVER_M = 0.09;
/** As much as a jaw may give. */
const SLIP_M = 0.03;

const BODIES = CHARACTERS.flatMap((c) => (c.model === null ? [] : [{ id: c.id, url: c.model }]));

describe('heads', () => {
  it('keep their shape in every pose: nothing on a face slides over it', async () => {
    const wrong: string[] = [];
    for (const { id, url } of BODIES) {
      const body = await loadBody(url);
      const still = body.pose('idle', 0);
      const joint = still.joint('mixamorigHead');
      if (joint === undefined) throw new Error(`${id} has no head`);
      const from = (joint.elements[13] ?? 0) + FACE_OVER_M;
      const face = still.points.flatMap((p, i) => (p.y > from ? [i] : []));
      const inHead = (posed: PosedBody): ((i: number) => number[]) => {
        const back = posed.joint('mixamorigHead')?.clone().invert();
        return (i) => {
          const p = posed.points[i];
          return p === undefined || back === undefined
            ? []
            : p.clone().applyMatrix4(back).toArray();
        };
      };
      const size = joint.getMaxScaleOnAxis();
      const was = inHead(still);
      for (const [clip, seconds] of [
        ['walk', 0.3],
        ['seated', 0],
        ['argue-point', 0.4],
      ] as const) {
        const now = inHead(body.pose(clip, seconds));
        const slid = face.reduce((most, i) => {
          const [a, b] = [was(i), now(i)];
          return Math.max(most, Math.hypot(...a.map((v, k) => v - (b[k] ?? 0))) * size);
        }, 0);
        if (slid > SLIP_M) wrong.push(`${id} ${clip}: ${slid.toFixed(3)} m`);
      }
    }
    expect(wrong).toEqual([]);
  }, 200_000);
});
