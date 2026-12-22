/** What every room of Loft 3B is written with: the raccoon cut, and a piece on one line. */

import type { InteriorObjectDef } from '../apartment/types.js';

/**
 * The raccoon cut, in metres. The figures are lane bodies' (`REST.seat.cut`
 * and `REST.cutFor` on `d21-bodies`, measured on all twenty models); when
 * that branch lands this record is replaced by an import of it.
 */
export const LOFT_CUT = {
  seat: 0.3,
  seatDepth: 0.35,
  perSitter: 0.75,
  /* `armrestM` in lane bodies' table; its import replaces this whole record. */
  armrest: 0.48,
  sofaBack: 0.68,
  coffeeTable: 0.27,
  sideTable: 0.42,
  pouf: 0.28,
  /* The kitchen: every top a paw works at, and a stool that puts his elbows on it. */
  worktop: 0.6,
  islandStool: 0.45,
} as const;

/** A room's pieces, each on one line: what, where, how big (across, deep, tall), which way it faces. */
export const pieceIn =
  (room: string) =>
  (
    id: string,
    kind: InteriorObjectDef['kind'],
    at: readonly [number, number],
    size: readonly [number, number, number],
    rotation = 0,
    more: Partial<InteriorObjectDef> = {},
  ): InteriorObjectDef => ({
    id: `loft-${id}`,
    kind,
    room,
    x: at[0],
    z: at[1],
    width: size[0],
    depth: size[1],
    height: size[2],
    rotation,
    solid: false,
    ...more,
  });
