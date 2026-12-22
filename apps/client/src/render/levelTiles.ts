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
  readonly far: BufferGeometry;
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

export class LevelBatch {
  readonly mesh: BatchedMesh;
  private readonly boxes: readonly Box3[];
  private readonly full: boolean[];

  constructor(tiles: readonly LevelTile[], material: Material) {
    this.mesh = batchTiles(
      tiles.flatMap(({ near, far }) => [near, far]),
      material,
    );
    this.boxes = tiles.map(({ near }) => {
      near.computeBoundingBox();
      return near.boundingBox?.clone() ?? new Box3(new Vector3(), new Vector3());
    });
    this.full = tiles.map(() => false);
    tiles.forEach((_, i) => {
      this.mesh.setVisibleAt(i * 2, false);
    });
  }

  /** Shows each tile at the level the camera's place asks for. */
  look(x: number, z: number): void {
    this.boxes.forEach((box, i) => {
      const dx = Math.max(box.min.x - x, 0, x - box.max.x);
      const dz = Math.max(box.min.z - z, 0, z - box.max.z);
      const was = this.full[i] === true;
      const near = Math.hypot(dx, dz) < NEAR_M + (was ? SLACK_M : 0);
      if (near === was) return;
      this.full[i] = near;
      this.mesh.setVisibleAt(i * 2, near);
      this.mesh.setVisibleAt(i * 2 + 1, !near);
    });
  }

  /** Triangles in the tiles shown now, wherever the camera looks. */
  shown(tiles: readonly LevelTile[]): number {
    return tiles.reduce((sum, { near, far }, i) => {
      const tile = this.full[i] === true ? near : far;
      return sum + (tile.index?.count ?? 0) / 3;
    }, 0);
  }
}
