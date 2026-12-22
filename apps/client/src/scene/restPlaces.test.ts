/**
 * Whoever rests is drawn on the thing he rests on.
 *
 * On 22 December a raccoon sprawled on the sofa could not be found on screen
 * and nobody could say whether the body or the camera had gone wrong. This
 * says it for the body: for every way to sit or lie, at home and everywhere
 * else, he ends over the anchor, off the floor, and in the pose he chose.
 */

import { describe, expect, it } from 'vitest';
import { CAMERA_READABILITY, INTERACTIONS, INTERIORS, REST } from '@roomate/content';
import { restAnchorsFor, restFrameFor, restPoseFor } from '@roomate/sim';
import { bedMoment, bedPlan, createBedMoment } from './bedStage.ts';
import { seatOrigin } from './restFit.ts';

const TALL = CAMERA_READABILITY.characterHeight;
/** A middling sitter's hips, off his own origin: `seatSweep.test.ts` has the real ones. */
const HIP = { over: 0.5, ahead: 0, aside: 0, thigh: 0.2, back: 0.25 };
const NEAR_M = 0.3;

const RESTS = Object.entries(INTERIORS).flatMap(([place, interior]) =>
  interior.objects.flatMap((object) =>
    INTERACTIONS.filter((def) => def.kinds.some((kind) => kind === object.kind)).flatMap((def) => {
      const pose = restPoseFor(def.anim);
      if (pose === undefined) return [];
      return restAnchorsFor(object, pose).map((anchor, seat) => ({
        name: `${place}/${object.id} ${def.id} ${String(seat)}`,
        interior,
        object,
        def,
        pose,
        anchor,
        seat,
      }));
    }),
  ),
);

describe('resting', () => {
  it('has somewhere to sprawl at home', () => {
    expect(RESTS.some(({ name }) => name.endsWith('/sofa sofa-sprawl 0'))).toBe(true);
  });

  it('puts him on the anchor, off the floor and in the pose he chose', () => {
    const wrong: string[] = [];
    for (const { name, object, def, pose, anchor, seat } of RESTS) {
      const frame = restFrameFor(object, def.anim, seat);
      if (frame?.pose !== pose) {
        wrong.push(`${name}: not in the ${pose} pose`);
        continue;
      }
      if (pose === 'sit') {
        const at = seatOrigin(frame, HIP);
        const off = Math.hypot(at.x - anchor.x, at.z - anchor.z);
        const over = at.y + HIP.over - anchor.surfaceY;
        if (off > NEAR_M) wrong.push(`${name}: hips ${off.toFixed(2)} m off`);
        if (Math.abs(over - (frame.hipOver ?? REST.sitHipOverSeatM)) > 0.01)
          wrong.push(`${name}: hips ${over.toFixed(2)} over`);
        continue;
      }
      const from = { ...(object.interactAt ?? object), facing: 0 };
      /* The end of the staged way in (`bedStage.ts`): held by his head, laid out, on what he lies on. */
      const plan = bedPlan(frame, from, TALL);
      const at = bedMoment(plan, from, 1, createBedMoment());
      const off = Math.hypot(at.x - anchor.x, at.z - anchor.z);
      if (at.pin < 0.99) wrong.push(`${name}: not held by his head`);
      if (off > NEAR_M) wrong.push(`${name}: head ${off.toFixed(2)} m off`);
      if (at.lying < 0.99 || at.legsUp < 0.99) wrong.push(`${name}: not lying`);
      if (at.lift < 0.99) wrong.push(`${name}: still on the floor`);
      if (plan.mattressY < anchor.surfaceY - 0.01) wrong.push(`${name}: in the mattress`);
    }
    expect(wrong).toEqual([]);
  });

  it('keeps him inside a room', () => {
    const out: string[] = [];
    for (const { name, interior, object, def, seat } of RESTS) {
      const frame = restFrameFor(object, def.anim, seat);
      if (frame === undefined) continue;
      for (const p of [frame.head, frame.origin]) {
        const inside = interior.rooms.some(
          ({ x, z }) => p.x > x[0] && p.x < x[1] && p.z > z[0] && p.z < z[1],
        );
        if (!inside) out.push(`${name}: ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`);
      }
    }
    expect([...new Set(out)]).toEqual([]);
  });
});
