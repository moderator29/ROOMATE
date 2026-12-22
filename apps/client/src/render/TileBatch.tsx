/**
 * The tiles of one material (`perf/tileGeometry.ts`), drawn as one batch.
 *
 * As meshes of their own, each tile on screen was a draw call, with its own
 * pass through three's uniforms and state: 55 for the towers and 23 for the
 * roads in one view of Market Row. A batch is one call that lists the tiles
 * in view, so what is off screen still costs nothing.
 */

import { useMemo } from 'react';
import { BatchedMesh, type BufferGeometry, type Material, Matrix4 } from 'three';
import { useReleased } from '../world/landscape/useReleased.ts';
import { stillCaster } from './stillCasters.ts';

const STAY = new Matrix4();

/** Every tile where it was built. The tiles are copied in; they stay the caller's to dispose. */
export function batchTiles(tiles: readonly BufferGeometry[], material: Material): BatchedMesh {
  const corners = tiles.reduce((sum, tile) => sum + tile.getAttribute('position').count, 0);
  const indices = tiles.reduce((sum, tile) => sum + (tile.index?.count ?? 0), 0);
  const batch = new BatchedMesh(tiles.length, corners, indices, material);
  for (const tile of tiles) batch.setMatrixAt(batch.addInstance(batch.addGeometry(tile)), STAY);
  batch.computeBoundingSphere();
  return batch;
}

export function TileBatch({
  tiles,
  material,
  castShadow,
  receiveShadow,
  noSnow = false,
  renderOrder = 0,
}: {
  readonly tiles: readonly BufferGeometry[];
  readonly material: Material;
  readonly castShadow: boolean;
  readonly receiveShadow: boolean;
  /** Lying snow keeps off it (`world/winter/snowCover.ts`): it has its own, or is a light. */
  readonly noSnow?: boolean;
  readonly renderOrder?: number;
}): React.JSX.Element | null {
  const batch = useMemo(
    () => (tiles.length === 0 ? null : batchTiles(tiles, material)),
    [tiles, material],
  );
  useReleased(batch, (gone) => void gone?.dispose());
  if (batch === null) return null;
  return (
    <primitive
      key={batch.id}
      ref={stillCaster}
      object={batch}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      renderOrder={renderOrder}
      userData-roomateNoSnow={noSnow}
    />
  );
}
