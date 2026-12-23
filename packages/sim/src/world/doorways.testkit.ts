/** What the furniture leaves of every door in an interior. For the tests and `tools/rooms/measure-ways.ts`. */

import { INTERIOR_KIT, type InteriorDef, type InteriorObjectDef } from '@roomate/content';
import type { Bounds } from './collision.js';
import { buildObstacles } from './obstacles.js';

/** A piece this far from the leaf still narrows the door, in metres. */
const BESIDE_M = 0.6;
const STEP_M = 0.02;

export interface Doorway {
  readonly wall: string;
  readonly x: number;
  readonly z: number;
  /** The hole in the wall, and the widest run through it that no piece stands in, in metres. */
  readonly width: number;
  readonly clear: number;
  readonly head: number;
  /** What stands in it. */
  readonly by: readonly string[];
}

/** The piece a solid is, or undefined for a stretch of wall. */
export function pieceOf(home: InteriorDef, b: Bounds): InteriorObjectDef | undefined {
  const [x, z] = [(b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2];
  const [w, d] = [b.maxX - b.minX, b.maxZ - b.minZ];
  return home.objects.find(
    (o) =>
      Math.hypot(o.x - x, o.z - z) < 0.03 &&
      Math.min(
        Math.abs(o.width - w) + Math.abs(o.depth - d),
        Math.abs(o.width - d) + Math.abs(o.depth - w),
      ) < 0.05,
  );
}

export function doorwaysOf(home: InteriorDef): readonly Doorway[] {
  /* A leaf stands in its own door and opens; what is not a piece is the wall. */
  const pieces = buildObstacles(home).boxes.flatMap((box) => {
    const piece = pieceOf(home, box);
    return piece === undefined || piece.kind.includes('door') ? [] : [{ id: piece.id, box }];
  });
  return home.walls.flatMap((wall) => {
    const alongX = Math.abs(wall.to[0] - wall.from[0]) > Math.abs(wall.to[1] - wall.from[1]);
    const [along, across] = alongX ? ([0, 1] as const) : ([1, 0] as const);
    const low = Math.min(wall.from[along], wall.to[along]);
    const line = wall.from[across];
    return (wall.openings ?? []).map(({ at, width, head }) => {
      const by = new Set<string>();
      let clear = width;
      for (let off = -BESIDE_M; off <= BESIDE_M + 1e-6; off += 0.1) {
        let run = 0;
        let widest = 0;
        const steps = Math.round(width / STEP_M);
        for (let i = 0; i < steps; i += 1) {
          const t = low + at - width / 2 + (i + 0.5) * STEP_M;
          const [x, z] = alongX ? [t, line + off] : [line + off, t];
          const inIt = pieces.find(
            ({ box: b }) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ,
          );
          if (inIt !== undefined) by.add(inIt.id);
          run = inIt === undefined ? run + STEP_M : 0;
          widest = Math.max(widest, run);
        }
        clear = Math.min(clear, widest);
      }
      return {
        wall: wall.id,
        x: alongX ? low + at : line,
        z: alongX ? line : low + at,
        width,
        clear: by.size === 0 ? width : clear,
        head: head ?? INTERIOR_KIT.doorHead,
        by: [...by],
      };
    });
  });
}
