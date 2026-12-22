/** What every room of Loft 3B is written with: the raccoon cut, and a piece on one line. */

import type { InteriorObjectDef } from '../apartment/types.js';
import { REST } from '../interactions.js';

const { cut } = REST.seat;
const { cutFor } = REST;

/**
 * The raccoon cut by the names this home uses, in metres: every figure is
 * the shared table's (`REST`), but the two a body only leans or lands on.
 */
export const LOFT_CUT = {
  seat: cut.cushionM,
  seatDepth: cut.depthM,
  perSitter: cut.widthM,
  armrest: cut.armrestM,
  sofaBack: 0.68,
  pouf: 0.28,
  coffeeTable: cutFor.coffeeTableM,
  sideTable: cutFor.sideTableM,
  table: cutFor.tableM,
  worktop: cutFor.worktopM,
  islandStool: cutFor.stoolM,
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
