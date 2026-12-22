/** `levelTiles.ts` in the scene: near tiles as built, the rest plain, one draw call. */

import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Material } from 'three';
import { useReleased } from '../world/landscape/useReleased.ts';
import { LevelBatch, type LevelTile, type NearTile } from './levelTiles.ts';
import { stillCaster } from './stillCasters.ts';

export function LevelTileBatch({
  tiles,
  material,
  castShadow,
  receiveShadow,
  nearM,
  noSnow = false,
}: {
  readonly tiles: readonly (LevelTile | NearTile)[];
  readonly material: Material;
  readonly castShadow: boolean;
  readonly receiveShadow: boolean;
  /** How near the camera comes before a tile is drawn as built, metres. */
  readonly nearM?: number;
  /** Lying snow keeps off it (`world/winter/snowCover.ts`). */
  readonly noSnow?: boolean;
}): React.JSX.Element | null {
  const batch = useMemo(
    () => (tiles.length === 0 ? null : new LevelBatch(tiles, material, nearM)),
    [tiles, material, nearM],
  );
  useReleased(batch, (gone) => void gone?.mesh.dispose());
  useFrame(({ camera }) => {
    batch?.look(camera.position.x, camera.position.z);
  });
  if (batch === null) return null;
  return (
    <primitive
      key={batch.mesh.id}
      ref={stillCaster}
      object={batch.mesh}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      userData-roomateNoSnow={noSnow}
    />
  );
}
