/**
 * Stocked bays for a place that is not a room of objects: a mall unit, a
 * shop front on the street. Give it every bay of one shop at once and they
 * are drawn together, one call a surface.
 */

import { useEffect, useMemo } from 'react';
import { paintedMaterialFor } from '../materials.ts';
import { ShelfLife } from './ShelfLife.tsx';
import { joinedBays, type PlacedBay } from './shelf.ts';

interface GoodsBaysProps {
  /** Kept in a constant or a memo: a new list builds the meshes again. */
  readonly bays: readonly PlacedBay[];
  /** The front row in full for a shop he is standing in; light for one he is passing. */
  readonly near: boolean;
}

export function GoodsBays({ bays, near }: GoodsBaysProps): React.JSX.Element {
  const meshes = useMemo(() => joinedBays(bays, near ? 'front' : 'none'), [bays, near]);
  useEffect(
    () => () => {
      for (const { geometry } of meshes) geometry.dispose();
    },
    [meshes],
  );
  return (
    <>
      {meshes.map(({ geometry, surface, opacity }) => (
        <mesh
          key={`${surface} ${String(opacity)}`}
          geometry={geometry}
          material={paintedMaterialFor(surface, opacity)}
          castShadow={near && surface !== 'glass' && surface !== 'glow'}
          receiveShadow
        />
      ))}
      {near &&
        bays.map(({ name, at, turn }) => (
          <ShelfLife key={`${name} ${at.join(' ')}`} name={name} at={at} turn={turn} />
        ))}
    </>
  );
}
