/** `playFabric.ts` on screen, showing each shop in full or plainly by how near the player is. */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { MallLevelId } from '@roomate/content';
import { batchTiles } from '../../render/TileBatch.tsx';
import { stillCaster } from '../../render/stillCasters.ts';
import { useReleased } from '../landscape/useReleased.ts';
import { mallMaterials } from './mallMaterials.ts';
import { NO_SHADOW, ORDER } from './drawOrder.ts';
import { awayFrom, buildPlayFabric, disposeFabric, shownInFull } from './playFabric.ts';

interface PlayShellProps {
  readonly hour: number;
  readonly floor: MallLevelId;
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
}

export function PlayShell({ hour, floor, viewerRef }: PlayShellProps): React.JSX.Element {
  const materials = mallMaterials();
  const built = useMemo(() => {
    const fabric = buildPlayFabric(floor, Math.floor(hour));
    const batches = [...fabric.pieces].map(([key, pieces]) => {
      const batch = batchTiles(
        pieces.map((piece) => piece.geometry),
        materials.byKey[key],
      );
      batch.receiveShadow = !NO_SHADOW.has(key);
      batch.renderOrder = ORDER[key] ?? 0;
      return { batch, pieces };
    });
    return { fabric, batches };
  }, [hour, floor, materials]);
  useReleased(built, ({ fabric, batches }) => {
    for (const { batch } of batches) batch.dispose();
    disposeFabric(fabric);
  });

  /* Which shops are in full now; empty until the first frame has asked. */
  const full = useRef<boolean[]>([]);
  useEffect(() => {
    full.current = [];
  }, [built]);
  useFrame(() => {
    const { x, z } = viewerRef.current;
    built.fabric.shops.forEach((shop, index) => {
      const was = full.current[index];
      const now = shownInFull(was === true, awayFrom(shop, x, z));
      if (now === was) return;
      full.current[index] = now;
      for (const { batch, pieces } of built.batches)
        pieces.forEach((piece, id) => {
          if (piece.shop === index) batch.setVisibleAt(id, piece.full === now);
        });
    });
  });

  return (
    <group>
      {[...built.fabric.casters].map(([name, { key, geometry }]) => (
        <mesh
          key={name}
          geometry={geometry}
          material={materials.byKey[key]}
          castShadow
          receiveShadow
        />
      ))}
      {built.batches.map(({ batch }) => (
        <primitive key={batch.uuid} ref={stillCaster} object={batch} />
      ))}
      {[...built.fabric.rails].map(([key, geometry]) => (
        <mesh
          key={key}
          geometry={geometry}
          material={key === 'handrailUp' ? materials.handrailUp : materials.handrailDown}
          receiveShadow
        />
      ))}
    </group>
  );
}
