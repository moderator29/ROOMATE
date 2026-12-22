/** `levelTiles.ts` in the scene: near tiles as built, the rest plain, one draw call. */

import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Material } from 'three';
import { useReleased } from '../world/landscape/useReleased.ts';
import { LevelBatch, type LevelTile } from './levelTiles.ts';
import { stillCaster } from './stillCasters.ts';

export function LevelTileBatch({
  tiles,
  material,
  castShadow,
  receiveShadow,
}: {
  readonly tiles: readonly LevelTile[];
  readonly material: Material;
  readonly castShadow: boolean;
  readonly receiveShadow: boolean;
}): React.JSX.Element | null {
  const batch = useMemo(
    () => (tiles.length === 0 ? null : new LevelBatch(tiles, material)),
    [tiles, material],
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
    />
  );
}
