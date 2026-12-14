/**
 * How far a piece of work kit is stretched to the body it is worn on.
 *
 * Kit is drawn round a standard trunk, waist and foot (`GARMENT_FIT`), and
 * each raccoon is measured off the skin (`kitFit` in `wearSockets.ts`). The
 * ratio of the two is the stretch, within limits per part, so a measurement
 * that comes back odd never turns a belt into an oval or a boot into a slab.
 */

import { GARMENT_FIT } from '@roomate/content';
import type { Vector3 } from 'three';
import type { KitFit, KitPart } from './wearSockets.ts';

const B = GARMENT_FIT.body;
const K = GARMENT_FIT.kit;

/**
 * The body part each piece was drawn round at scale 1, in metres: across,
 * up, front to back. A raccoon's own measurement over this is the stretch.
 * The waist has no height of its own, so a belt keeps its proportions by
 * taking the stretch across.
 */
const DRAWN_FOR: Readonly<Record<KitPart, readonly [number, number | null, number]>> = {
  trunk: [B.halfWidth * 2, B.halfHeight * 2, B.halfDepth * 2],
  waist: [K.waist.width, null, K.waist.depth],
  'foot-left': [K.foot.width, K.foot.height, K.foot.length],
  'foot-right': [K.foot.width, K.foot.height, K.foot.length],
};

/** No stretch past these, so a measurement taken mid-load cannot blow a coat up. */
const STRETCH_MIN = 0.45;
const STRETCH_MAX = 2.6;

/**
 * A boot is a boot whatever foot is in it: it may grow to cover a big shoe
 * or shrink round a small paw, but never into the slab the open range made
 * of it, two and a quarter times wider than it is long.
 */
const FOOT_MIN = 0.85;
const FOOT_MAX = 1.3;

function stretch(measured: number, drawn: number, min = STRETCH_MIN, max = STRETCH_MAX): number {
  const ratio = measured / drawn;
  if (!Number.isFinite(ratio) || ratio <= 0) return 1;
  return Math.min(max, Math.max(min, ratio));
}

/** The stretch for one measured part, written into `into`. */
export function kitStretch(part: KitPart, size: KitFit['size'], into: Vector3): Vector3 {
  const [w, h, d] = DRAWN_FOR[part];
  if (part === 'waist') {
    /*
     * A belt goes round the hips it finds, and the hips' skin is measured
     * through the thighs, which makes the across narrow and the depth
     * deep: stretched that way a belt became a long brown oval sticking out
     * fore and aft. Round, at the larger of the two, it sits on the hips.
     */
    const round = Math.max(stretch(size[0], w), stretch(size[2], d));
    return into.set(round, round, round);
  }
  if (part === 'foot-left' || part === 'foot-right') {
    /* One stretch for the whole boot, from its length: shoes on the
       approved models vary in width far more than a boot should. */
    const even = stretch(size[2], d, FOOT_MIN, FOOT_MAX);
    return into.set(even, even, even);
  }
  const across = stretch(size[0], w);
  return into.set(across, h === null ? across : stretch(size[1], h), stretch(size[2], d));
}
