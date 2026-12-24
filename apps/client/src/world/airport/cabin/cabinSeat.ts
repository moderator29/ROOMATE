/**
 * A place in the cabin, measured the way the furniture at home is.
 *
 * Everybody aboard used to be put down by one clip, keyed for one length of
 * leg: on 24 December all twenty had their shins inside the cushion, some with
 * their soles off the floor. With the seat's own sizes the rig puts each back
 * on the backrest, his knees over the front edge and his feet on the floor.
 */

import {
  AIRLINER_CABIN as C,
  REST,
  SEAT_BACK_LEAN,
  SEAT_HIP_M,
  cabinRowZ,
  cabinSeatX,
} from '@roomate/content';
import type { RestFrame } from '@roomate/sim';

/** From the middle of the cushion to its front edge. */
const FRONT_M = (C.cushionFrontAhead - C.cushionBackAhead) / 2;
/** The middle of the cushion, ahead of the row's seat back. */
const MIDDLE_M = C.cushionBackAhead + FRONT_M;
/** The backrest's face, ahead of the seat back, at the height a seat's back is read at. */
const FACE_M = C.backFaceAhead - (C.cushionY + REST.seat.backReadAtM - SEAT_HIP_M) * SEAT_BACK_LEAN;

/** Row from the front (0 first), seat 0 to 5 across; he faces the nose. */
export function cabinSeatFrame(row: number, seat: number): RestFrame {
  const x = cabinSeatX(seat);
  const z = cabinRowZ(row) + MIDDLE_M;
  return {
    origin: { x, y: C.cushionY - REST.sitSink, z },
    head: { x, z },
    facing: 0,
    pose: 'sit',
    hemmed: true,
    front: FRONT_M,
    back: MIDDLE_M - FACE_M,
    backSlope: SEAT_BACK_LEAN,
    backTop: C.backTopY - C.cushionY,
  };
}
