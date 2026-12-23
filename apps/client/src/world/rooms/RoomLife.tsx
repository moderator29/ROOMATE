/** The people of a public room and the boards over it (`ROOM_LIFE`), for whichever room it is. */

import { useEffect, useMemo } from 'react';
import { MeshStandardMaterial } from 'three';
import { ROOM_LIFE, type HangingBoard } from '@roomate/content';
import { PlacePeople } from '../people/PlacePeople.tsx';
import { boardsGeometry, boardsTexture } from './boards.ts';

function Boards({
  boards,
  ceiling,
}: {
  readonly boards: readonly HangingBoard[];
  readonly ceiling: number;
}): React.JSX.Element {
  const { geometry, material } = useMemo(
    () => ({
      geometry: boardsGeometry(boards, ceiling),
      material: new MeshStandardMaterial({ map: boardsTexture(boards), roughness: 0.75 }),
    }),
    [boards, ceiling],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.map?.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return <mesh name="room-boards" geometry={geometry} material={material} castShadow />;
}

export function RoomLife({
  interiorId,
}: {
  readonly interiorId: string;
}): React.JSX.Element | null {
  const life = ROOM_LIFE[interiorId];
  if (life === undefined) return null;
  return (
    <>
      <PlacePeople crowd={life.crowd} />
      <Boards boards={life.boards} ceiling={life.ceiling} />
    </>
  );
}
