/**
 * A knock is knuckles on wood: on every rap the fist is the part of him
 * furthest forward, at the reach the door mark is worked out from, and he
 * faces the door while he does it.
 */

import { describe, expect, it } from 'vitest';
import { CHARACTERS, DOOR_KNOCK_RAPS, KNOCK_REACH_M } from '@roomate/content';
import { loadBody } from './posedBody.testkit.ts';

/** Fur this close to the hand bone, across the door, is the paw. */
const PAW_M = 0.13;
/** Clear of the paw altogether: his face, his other arm. */
const REST_M = 0.16;

const CAST = CHARACTERS.flatMap((c) => (c.model === null ? [] : [{ id: c.id, model: c.model }]));

describe.each(CAST)('$id knocking', ({ id, model }) => {
  it('meets the door with his knuckles, not his nose', async () => {
    const body = await loadBody(model);
    for (let i = 0; i < DOOR_KNOCK_RAPS.count; i += 1) {
      const pose = body.pose('door-knock', DOOR_KNOCK_RAPS.soundAt + i * DOOR_KNOCK_RAPS.every);
      const hand = pose.joint('mixamorigRightHand')?.elements;
      if (hand === undefined) throw new Error('no hand');
      const off = (v: { x: number; y: number }): number =>
        Math.hypot(v.x - hand[12], v.y - hand[13]);
      const paw = Math.max(...pose.points.filter((v) => off(v) < PAW_M).map((v) => v.z));
      const rest = Math.max(...pose.points.filter((v) => off(v) > REST_M).map((v) => v.z));
      expect(paw - rest, `rap ${String(i + 1)}: knuckles ahead of the rest of him`).toBeGreaterThan(
        0.045,
      );
      expect(Math.abs(paw - (KNOCK_REACH_M[id] ?? 0)), 'reach').toBeLessThan(0.05);
    }
  });
});
