/**
 * What a seat gives whoever sits on it: how high its cushion is and how far
 * its backrest and its front lip are from the anchor, the way they face. One
 * answer for whoever poses a body, places a prop beside it or cuts a new seat.
 *
 * The founder, 22 December, of a raccoon perched on a sofa with his feet in
 * the air: seats were cut for people, and a raccoon's leg is far shorter
 * (`REST.seat.cut` is the size that fits). `seatMeasure.test.ts` in the
 * client holds these numbers against the furniture as drawn.
 */

import { REST, SEAT_BACK_LEAN, type RestAnchor } from '@roomate/content';
import type { RestObject } from './rest.js';

const DEG = Math.PI / 180;

export interface SeatMeasure {
  /** The cushion's top over the room's floor, metres. */
  readonly cushionM: number;
  /** From the anchor back to whatever his back rests on; null where there is nothing. */
  readonly backM: number | null;
  /** How far that slopes away from him, metres back per metre up. */
  readonly backSlope: number;
  /** The top of it over the cushion, metres. */
  readonly backTopM: number;
  /** From the anchor forward to the front lip; null on a thing his legs lie out along. */
  readonly lipM: number | null;
}

/** How far it is from an anchor to the edge of its object, `aside` degrees round from the way it faces. */
export function toEdge(object: RestObject, anchor: RestAnchor, aside = 0): number | undefined {
  if (object.width === undefined || object.depth === undefined) return undefined;
  const turn = object.rotation * DEG;
  const dx = anchor.x - object.x;
  const dz = anchor.z - object.z;
  /* The anchor and the way it faces, in the object's own axes. */
  const u = dx * Math.cos(turn) - dz * Math.sin(turn);
  const v = dx * Math.sin(turn) + dz * Math.cos(turn);
  const local = (anchor.facing + aside) * DEG - turn;
  const au = Math.sin(local);
  const av = Math.cos(local);
  const alongU = Math.abs(au) < 1e-3 ? Infinity : (Math.sign(au) * object.width * 0.5 - u) / au;
  const alongV = Math.abs(av) < 1e-3 ? Infinity : (Math.sign(av) * object.depth * 0.5 - v) / av;
  return Math.max(0, Math.min(alongU, alongV));
}

/** The seat's size at one of its anchors. */
export function seatAt(object: RestObject, anchor: RestAnchor): SeatMeasure {
  const of = REST.seat.frontOf[object.kind] ?? toEdge(object, anchor);
  const named = (table: Readonly<Record<string, number>>): number | undefined =>
    table[object.kit ?? ''] ?? table[`${object.kind}/${object.look ?? ''}`] ?? table[object.kind];
  const share = named(REST.seat.backShareOf);
  const behind = toEdge(object, anchor, 180);
  return {
    cushionM: anchor.surfaceY,
    backM:
      share === undefined || behind === undefined || object.depth === undefined
        ? null
        : behind - share * object.depth,
    backSlope: named(REST.seat.backSlopeOf) ?? SEAT_BACK_LEAN,
    backTopM:
      REST.seat.backTopOf[object.kind] ?? (object.elevation ?? 0) + object.height - anchor.surfaceY,
    lipM: of === 'along' ? null : (of ?? REST.seat.frontM),
  };
}
