/**
 * What stands about on the mall's floors, off the walking lanes: something
 * for a raccoon to pass, sit on or want, so no floor is only floor.
 *
 * Mall metres, like everything in `mall/`. `facing` is degrees, 0 to +z.
 * Each is a footprint in its floor's plan (`hallPieceBlocks`).
 */

import type { InteriorObjectDef } from '../apartment/types.js';
import type { MallLevelId } from './types.js';
import { MALL_CUT } from './floor.js';

export type HallPieceKind = 'ride' | 'scrubber' | 'popcorn' | 'claw' | 'seat';

export interface HallPiece {
  readonly id: string;
  readonly kind: HallPieceKind;
  readonly level: MallLevelId;
  readonly x: number;
  readonly z: number;
  readonly facing: 0 | 90 | 180 | 270;
}

/** Across its front, front to back, and tall, metres. */
export const HALL_PIECE_SIZE: Readonly<
  Record<HallPieceKind, { readonly width: number; readonly depth: number; readonly height: number }>
> = {
  /** `The Little Bin Lorry`: forty seconds of purpose. */
  ride: { width: 0.72, depth: 1.25, height: 0.86 },
  /** The cleaner's machine, ridden on, and left where he got off. */
  scrubber: { width: 0.7, depth: 1.2, height: 0.88 },
  popcorn: { width: 0.95, depth: 0.6, height: 1.5 },
  /** The claw: one prize in it, and it is a claw. */
  claw: { width: 0.8, depth: 0.6, height: 1.6 },
  seat: { width: 1.9, depth: 0.6, height: MALL_CUT.seat + 0.4 },
};

export const HALL_PIECES: readonly HallPiece[] = [
  { id: 'ride', kind: 'ride', level: 'g', x: -30.4, z: 3.9, facing: 90 },
  { id: 'scrubber', kind: 'scrubber', level: 'g', x: -28.7, z: -0.2, facing: 0 },
  { id: 'seat-doors', kind: 'seat', level: 'g', x: -28.2, z: 3.7, facing: 180 },

  { id: 'claw-1', kind: 'claw', level: 'l1', x: 13.9, z: 11.58, facing: 180 },
  { id: 'seat-1', kind: 'seat', level: 'l1', x: 18.4, z: 7.75, facing: 0 },
  { id: 'scrubber-1', kind: 'scrubber', level: 'l1', x: 20.6, z: 7.8, facing: 90 },
  { id: 'seat-1b', kind: 'seat', level: 'l1', x: -11.4, z: 7.75, facing: 0 },

  { id: 'popcorn-2', kind: 'popcorn', level: 'l2', x: -18.9, z: 11.58, facing: 180 },
  { id: 'claw-2', kind: 'claw', level: 'l2', x: -20.6, z: 11.58, facing: 180 },
  { id: 'seat-2', kind: 'seat', level: 'l2', x: -16.6, z: 7.75, facing: 0 },
  { id: 'seat-2b', kind: 'seat', level: 'l2', x: 18.6, z: 7.75, facing: 0 },
];

/** A floor's pieces as solid footprints, put down by the plan's own `block`. */
export function hallPieceBlocks(
  level: MallLevelId,
  block: (
    id: string,
    kind: InteriorObjectDef['kind'],
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    height: number,
  ) => InteriorObjectDef,
): InteriorObjectDef[] {
  return HALL_PIECES.filter((piece) => piece.level === level).map((piece) => {
    const { width, depth, height } = HALL_PIECE_SIZE[piece.kind];
    const across = piece.facing === 0 || piece.facing === 180;
    const halfX = (across ? width : depth) / 2;
    const halfZ = (across ? depth : width) / 2;
    return block(
      `piece-${piece.id}`,
      piece.kind === 'seat' ? 'waiting-bench' : 'display-case',
      piece.x - halfX,
      piece.x + halfX,
      piece.z - halfZ,
      piece.z + halfZ,
      height,
    );
  });
}
