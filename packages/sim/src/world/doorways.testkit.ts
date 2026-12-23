/** What the furniture leaves of every door in an interior. For the tests and `tools/rooms/measure-ways.ts`. */

import {
  AUTO_DOOR,
  INTERIOR_KIT,
  type InteriorDef,
  type InteriorObjectDef,
  type WallDef,
} from '@roomate/content';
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
  /** What is left of the hole past both jambs and its own leaf standing open, in metres. */
  readonly walk: number;
  /** What hangs over the hole from the wall beside it. */
  readonly over: readonly string[];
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

/** A spot on the plan as the wall sees it: how far along it, and how far off its line. */
function byWall(wall: WallDef, x: number, z: number): readonly [along: number, off: number] {
  const [dx, dz] = [wall.to[0] - wall.from[0], wall.to[1] - wall.from[1]];
  const length = Math.hypot(dx, dz);
  const [px, pz] = [x - wall.from[0], z - wall.from[1]];
  return [(px * dx + pz * dz) / length, Math.abs(px * dz - pz * dx) / length];
}

/** How much of the hole its leaf takes standing open: its own door's, or the one that opens by itself. */
function leafIn(
  home: InteriorDef,
  wall: WallDef,
  at: number,
  width: number,
  doorless = false,
): number {
  const own = home.objects.find((object) => {
    const [along, off] = byWall(wall, object.x, object.z);
    return object.kind === 'door' && off < 0.45 && Math.abs(along - at) < 0.45;
  });
  if (own !== undefined) return Math.min(own.width, own.depth);
  if (doorless || wall.kind === 'low' || width > AUTO_DOOR.doubleUpTo) return 0;
  return (AUTO_DOOR.thickness + AUTO_DOOR.gap) * (width > AUTO_DOOR.singleUpTo ? 2 : 1);
}

const ON_WALL_M = 0.3;

function overHole(
  home: InteriorDef,
  wall: WallDef,
  at: number,
  width: number,
  head: number,
): readonly string[] {
  return home.objects
    .filter((object) => {
      const { kind, x, z, height, rotation } = object;
      const elevation = object.elevation ?? 0;
      if (kind.includes('door') || height < 0.05 || elevation === 0 || elevation > head)
        return false;
      const [along, off] = byWall(wall, x, z);
      const alongX = Math.abs(wall.to[0] - wall.from[0]) > Math.abs(wall.to[1] - wall.from[1]);
      const flat = Math.round(rotation / 90) % 2 === 0;
      const half = (flat === alongX ? object.width : object.depth) / 2;
      return off < ON_WALL_M && Math.abs(along - at) < half + width / 2 - 0.005;
    })
    .map(({ id }) => id);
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
    return (wall.openings ?? []).map(({ at, width, head, doorless }) => {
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
        walk: width - INTERIOR_KIT.architrave.width * 2 - leafIn(home, wall, at, width, doorless),
        over: overHole(home, wall, at, width, head ?? INTERIOR_KIT.doorHead),
      };
    });
  });
}
