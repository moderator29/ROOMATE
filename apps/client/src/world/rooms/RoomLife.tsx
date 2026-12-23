/** What makes a public room a place (`ROOM_LIFE`): its people, the boards over them and what hangs from its ceiling. */

import { useEffect, useMemo } from 'react';
import { AdditiveBlending, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import {
  ROOM_LIFE,
  type HangingBoard,
  type InteriorDef,
  type RoomDressDef,
} from '@roomate/content';
import { useUnderCeiling } from './useUnderCeiling.ts';
import { PlacePeople } from '../people/PlacePeople.tsx';
import { boardsGeometry, boardsTexture } from './boards.ts';
import { dressGeometry, overheadOf } from './dress.ts';

/** How much of a lamp's light shows on the floor under it. */
const POOL = 0.3;

function Boards({
  boards,
  ceiling,
  overhead,
}: {
  readonly boards: readonly HangingBoard[];
  readonly ceiling: number;
  readonly overhead: string;
}): React.JSX.Element {
  const { geometry, material } = useMemo(
    () => ({
      geometry: boardsGeometry(boards, ceiling),
      material: new MeshStandardMaterial({ map: boardsTexture(boards, overhead), roughness: 0.75 }),
    }),
    [boards, ceiling, overhead],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.map?.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return <mesh name="room-boards" geometry={geometry} material={material} />;
}

function Dress({
  dress,
  width,
  depth,
  overhead,
}: {
  readonly dress: RoomDressDef;
  readonly width: number;
  readonly depth: number;
  readonly overhead: string;
}): React.JSX.Element {
  const built = useMemo(() => {
    const solid = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
    const glow = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    return {
      parts: dressGeometry(dress, { width, depth }, overhead),
      solid,
      glow,
      pool: new MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: POOL,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    };
  }, [dress, width, depth, overhead]);
  useEffect(
    () => () => {
      for (const part of [built.parts.solid, built.parts.glow, built.parts.pools]) part?.dispose();
      built.solid.dispose();
      built.glow.dispose();
      built.pool.dispose();
    },
    [built],
  );
  const { parts, solid, glow, pool } = built;
  return (
    <>
      {parts.solid === null ? null : (
        <mesh name="room-dress" geometry={parts.solid} material={solid} receiveShadow />
      )}
      {parts.glow === null ? null : (
        <mesh name="room-lamps" geometry={parts.glow} material={glow} />
      )}
      {parts.pools === null ? null : (
        <mesh name="room-lamplight" geometry={parts.pools} material={pool} renderOrder={1} />
      )}
    </>
  );
}

export function RoomLife({
  interior,
}: {
  readonly interior: InteriorDef;
}): React.JSX.Element | null {
  const life = ROOM_LIFE[interior.id];
  /* From the map's height the ceiling is off, and what hangs from it with it. */
  const under = useUnderCeiling();
  if (life === undefined) return null;
  return (
    <>
      {life.crowd === undefined ? null : <PlacePeople crowd={life.crowd} />}
      {life.boards.length === 0 || !under ? null : (
        <Boards boards={life.boards} ceiling={life.dress.ceiling} overhead={overheadOf(interior)} />
      )}
      {under ? (
        <Dress
          dress={life.dress}
          width={interior.width}
          depth={interior.depth}
          overhead={overheadOf(interior)}
        />
      ) : null}
    </>
  );
}
