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

/** One tile in the batch: where it is, and what of it shows from near and from far. */
interface Placed {
  readonly box: Box3;
  readonly near: number;
  readonly far: number | null;
  full: boolean;
}

export class LevelBatch {
  readonly mesh: BatchedMesh;
  /** The tiles that change with distance. */
  private readonly placed: readonly Placed[];

  constructor(
    tiles: readonly (LevelTile | NearTile)[],
    material: Material,
    private readonly nearM: number = NEAR_M,
  ) {
    const pieces: BufferGeometry[] = [];
    const changing = tiles.flatMap(({ near, far }): Placed[] => {
      const at = pieces.push(near) - 1;
      if (far === near) return [];
      near.computeBoundingBox();
      const box = near.boundingBox?.clone() ?? new Box3(new Vector3(), new Vector3());
      return [{ box, near: at, far: far === null ? null : pieces.push(far) - 1, full: false }];
    });
    this.mesh = batchTiles(pieces, material);
    this.placed = changing;
    for (const { near } of changing) this.mesh.setVisibleAt(near, false);
  }

  /** Shows each tile at the level the camera's place asks for. */
  look(x: number, z: number): void {
    for (const tile of this.placed) {
      const { box } = tile;
      const dx = Math.max(box.min.x - x, 0, x - box.max.x);
      const dz = Math.max(box.min.z - z, 0, z - box.max.z);
      const near = Math.hypot(dx, dz) < this.nearM + (tile.full ? SLACK_M : 0);
      if (near === tile.full) continue;
      tile.full = near;
      this.mesh.setVisibleAt(tile.near, near);
      if (tile.far !== null) this.mesh.setVisibleAt(tile.far, !near);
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
