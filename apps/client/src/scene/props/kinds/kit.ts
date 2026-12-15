/**
 * The interior kit's fittings: `packages/content/src/interior/kit.ts`.
 *
 * The big black-framed window of the ROOMATE architecture, a ceiling fan, a
 * wall-hung air conditioner and a flush ceiling light. Each is built in the
 * object's own space like every other prop, so moving one in the data moves
 * the art and the collision together.
 *
 * The fan's blades are not here. They turn, so `KitLife` draws them over
 * the housing; everything that stands still is merged with the room.
 */

import { INTERIOR_KIT, KIT_COLOURS, type InteriorObjectDef } from '@roomate/content';
import { box, cylinder, disc, lightPool, type Part } from '../shapes.tsx';

const K = INTERIOR_KIT;
const C = KIT_COLOURS;

/**
 * The big window: a slim black frame round an opening cut right through
 * the wall, mullions no further apart than the kit allows, one sheet of
 * glass, a stone sill inside, and a roller blind's cassette at the head.
 * `width` runs along the wall, `height` is sill to head, `depth` is the
 * wall's thickness.
 */
export function glazing(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const f = K.glazing.frame;
  const panes = Math.max(1, Math.ceil(w / K.glazing.mullionEvery));
  const parts: Part[] = [
    // The outer frame, set in the middle of the wall's depth.
    ...[-1, 1].map((side) => box(C.frame, [(side * (w - f)) / 2, h / 2, 0], [f, h, d * 0.55])),
    ...[-1, 1].map((side) => box(C.frame, [0, h / 2 + (side * (h - f)) / 2, 0], [w, f, d * 0.55])),
    // One sheet of glass, tinted a breath so it reads as glass and not air.
    // Lit glass, not a painted veil: an unlit pane stayed pale at 3am.
    box(C.glass, [0, h / 2, 0], [w - f, h - f, 0.012], {
      surface: 'glass',
      opacity: K.glazing.glass,
    }),
    // A stone sill on the inside face, and the blind's cassette at the head.
    box(C.sill, [0, -0.02, d / 2 + 0.03], [w + 0.08, 0.04, 0.1]),
    box(C.frame, [0, h + 0.05, d / 2 + 0.035], [w, 0.09, 0.07]),
    // Daylight on the floor in front of it.
    ...lightPool(C.bulb, [0, -(o.elevation ?? 0) + 0.013, d / 2 + 0.9], Math.min(1.6, w * 0.6)),
  ];
  for (let i = 1; i < panes; i += 1) {
    const x = -w / 2 + (i * w) / panes;
    parts.push(box(C.frame, [x, h / 2, 0], [f * 0.8, h - f, d * 0.45]));
  }
  return parts;
}

/**
 * The fan's still parts: the canopy at the ceiling, the drop rod and the
 * motor. The object's `elevation` is the underside of the motor; its
 * `height` runs up to the ceiling.
 */
export function ceilingFan(o: InteriorObjectDef): Part[] {
  const h = o.height;
  return [
    cylinder(C.appliance, [0, h - 0.02, 0], [0.09, 0.09, 0.04]),
    cylinder(C.applianceShade, [0, h / 2, 0], [0.014, 0.014, h]),
    cylinder(C.appliance, [0, 0.06, 0], [0.13, 0.11, 0.12]),
    // A small light under the motor, lit when the fan is on.
    disc(o.powered === true ? C.bulb : C.applianceShade, [0, -0.002, 0], 0.08, {
      surface: o.powered === true ? 'glow' : 'solid',
      turn: [Math.PI, 0, 0],
    }),
  ];
}

/**
 * The split unit high on a wall: a long rounded body, the louvre slot along
 * its underside and a status light, green while it runs. `width` runs along
 * the wall, `depth` out from it.
 */
export function airCon(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const on = o.powered === true;
  return [
    box(C.appliance, [0, h / 2, 0], [w, h, d]),
    box(C.applianceShade, [0, 0.03, d * 0.18], [w * 0.86, 0.035, d * 0.6]),
    box(C.applianceShade, [0, h - 0.04, d / 2 + 0.002], [w * 0.92, 0.012, 0.004]),
    box(on ? C.led : C.ledOff, [w * 0.38, h * 0.32, d / 2 + 0.004], [0.03, 0.012, 0.006], {
      surface: on ? 'glow' : 'solid',
    }),
  ];
}

/** A flush ceiling light: a shallow disc, lit underneath, and its pool on the floor. */
export function ceilingLight(o: InteriorObjectDef): Part[] {
  const r = K.ceilingLight.radius;
  const h = o.height;
  return [
    cylinder(C.appliance, [0, h / 2 + 0.01, 0], [r, r * 0.92, h]),
    disc(C.bulb, [0, 0.008, 0], r * 0.82, { surface: 'glow', turn: [Math.PI, 0, 0] }),
    ...lightPool(C.bulb, [0, -(o.elevation ?? 0) + 0.013, 0], 1.5),
  ];
}
