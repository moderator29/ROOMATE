/**
 * Merged street pieces at two levels of detail, in one draw call.
 *
 * A bevel is worth its triangles while the camera is beside it and worth
 * nothing a street away. Each tile of a merged geometry comes twice, as built
 * and plain, and the batch shows one or the other by how far the camera is
 * from the tile. A batch is one call however many tiles it lists, so the
 * second level costs memory and no draws.
 */

import { type BatchedMesh, Box3, type BufferGeometry, type Material, Vector3 } from 'three';
import { batchTiles } from './TileBatch.tsx';
import { TILE_KEY } from '../perf/tileGeometry.ts';

export interface LevelTile {
  readonly near: BufferGeometry;
  /** The same as `near` for a tile that never changes. */
  readonly far: BufferGeometry;
  /** What is left of it down the street, past `BEYOND_M`: `far` without its smallest parts. Null for nothing. */
  readonly beyond?: BufferGeometry | null;
}

/** Something small that is only there from near to: null from far. */
export interface NearTile {
  readonly near: BufferGeometry;
  readonly far: null;
}

/** How near the camera comes to a tile's edge before it is drawn as built, metres. */
const NEAR_M = 14;
/** And how much further before it goes plain again, so an edge never flickers. */
const SLACK_M = 3;
/** Past this, metres, a hand's breadth is one point across on a phone: a tile is drawn without such parts. */
const BEYOND_M = 50;

/** Two cuts of the same ground, matched by where in the grid each tile was cut. */
export function pairTiles(
  near: readonly BufferGeometry[],
  far: readonly BufferGeometry[],
): readonly LevelTile[] {
  const keyOf = (tile: BufferGeometry): unknown => tile.userData[TILE_KEY];
  const plain = new Map(far.map((tile) => [keyOf(tile), tile]));
  /* A tile with nothing plain in it (a sliver at the grid's edge) stays as built at any distance. */
  return near.map((tile) => ({ near: tile, far: plain.get(keyOf(tile)) ?? tile }));
}

/** One tile in the batch: where it is, and what of it shows, from the nearest level out. */
interface Placed {
  readonly box: Box3;
  readonly levels: readonly (number | null)[];
  level: number;
}

export class LevelBatch {
  readonly mesh: BatchedMesh;
  /** The tiles that change with distance. */
  private readonly placed: readonly Placed[];
  /** How far each level but the last goes, metres. */
  private readonly reach: readonly number[];

  constructor(
    tiles: readonly (LevelTile | NearTile)[],
    material: Material,
    nearM: number = NEAR_M,
  ) {
    this.reach = [nearM, BEYOND_M];
    const pieces: BufferGeometry[] = [];
    const put = (piece: BufferGeometry | null): number | null =>
      piece === null ? null : pieces.push(piece) - 1;
    this.placed = tiles.flatMap((tile): Placed[] => {
      const { near, far } = tile;
      const beyond = 'beyond' in tile ? tile.beyond : undefined;
      const levels = [put(near)];
      if (far !== near || beyond !== undefined)
        levels.push(far === near ? (levels[0] ?? null) : put(far));
      if (beyond !== undefined) levels.push(put(beyond));
      if (levels.length === 1) return [];
      near.computeBoundingBox();
      const box = near.boundingBox?.clone() ?? new Box3(new Vector3(), new Vector3());
      return [{ box, levels, level: levels.length - 1 }];
    });
    this.mesh = batchTiles(pieces, material);
    for (const { levels, level } of this.placed)
      for (const id of levels) if (id !== null) this.mesh.setVisibleAt(id, id === levels[level]);
  }

  /** Shows each tile at the level the camera's place asks for. */
  look(x: number, z: number): void {
    for (const tile of this.placed) {
      const { box, levels } = tile;
      const dx = Math.max(box.min.x - x, 0, x - box.max.x);
      const dz = Math.max(box.min.z - z, 0, z - box.max.z);
      const away = Math.hypot(dx, dz);
      let level = levels.length - 1;
      while (level > 0 && away < (this.reach[level - 1] ?? 0) + (tile.level < level ? SLACK_M : 0))
        level -= 1;
      if (level === tile.level) continue;
      const [was, now] = [levels[tile.level] ?? null, levels[level] ?? null];
      tile.level = level;
      if (was === now) continue;
      if (was !== null) this.mesh.setVisibleAt(was, false);
      if (now !== null) this.mesh.setVisibleAt(now, true);
    }
  }

  /** Triangles in the tiles shown now, wherever the camera looks. */
  shown(): number {
    let sum = 0;
    for (let id = 0; id < this.mesh.instanceCount; id += 1)
      if (this.mesh.getVisibleAt(id))
        sum += (this.mesh.getGeometryRangeAt(this.mesh.getGeometryIdAt(id))?.count ?? 0) / 3;
    return sum;
  }
}
