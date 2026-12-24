/**
 * A place on the carriage's bench, measured the way the furniture at home is.
 *
 * The ride used to stand everybody under the middle of the cushion and let the
 * `seated` clip put him on it. That clip is keyed for one length of leg, and
 * the Boss's went down through the cushion with his toes out of its front.
 * With the seat's own sizes the rig brings each body forward until his knees
 * are over the edge, and stands his feet on the floor.
 */

import { RAIL_SEAT, REST } from '@roomate/content';
import type { RestFrame } from '@roomate/sim';

/** `x` and `z` are the middle of the cushion, `facing` radians, 0 is +z. */
export function railSeatFrame(x: number, z: number, facing: number): RestFrame {
  return {
    origin: { x, y: RAIL_SEAT.heightM - REST.sitSink, z },
    head: { x, z },
    facing,
    pose: 'sit',
    front: RAIL_SEAT.depthM / 2,
    back: RAIL_SEAT.backM,
    backSlope: RAIL_SEAT.backSlope,
    backTop: RAIL_SEAT.backTopM,
  };
}
