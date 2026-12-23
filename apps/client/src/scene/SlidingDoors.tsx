/**
 * Glass doors that slide apart for whoever walks up and close behind him.
 *
 * The frame is the prop's (`slidingDoor`); the two leaves are here, because
 * they move. They run on the same clock as every other door that opens by
 * itself (`advance`), written straight to the leaves each frame.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Matrix4, type Group } from 'three';
import { AUTO_DOOR, STREET_DOOR, STREET_DOORS, type InteriorObjectDef } from '@roomate/content';
import { advance, easeSwing, type Swing } from './autoDoors.ts';
import { bodiesHere } from './bodiesHere.ts';
import { doorCue } from './doorCue.ts';
import { slidingLeaf } from './props/kinds/airport.ts';
import { paintedMaterialFor } from './props/materials.ts';
import { paintParts, placeParts } from './props/shapes.tsx';

/** The two run on tracks this far apart, and this much of each still shows when it is wide open, metres. */
const TRACKS_M = 0.06;
const SHOWS_M = 0.12;

/** The ones that stay shut whoever walks up. */
const SHUT = new Set(STREET_DOORS.filter(({ to }) => to === null).map(({ objectId }) => objectId));

export function SlidingDoors({
  objects,
  focusRef,
}: {
  readonly objects: readonly InteriorObjectDef[];
  readonly focusRef: { readonly current: readonly [number, number, number] };
}): React.JSX.Element | null {
  const doors = useMemo(() => objects.filter(({ kind }) => kind === 'sliding-door'), [objects]);
  const leaves = useRef(new Map<string, Group>());
  const swings = useRef(new Map<string, Swing>());

  useFrame((_, delta) => {
    const [px, , pz] = focusRef.current;
    const others = [...bodiesHere()].filter((body) => !body.resting);
    for (const door of doors) {
      if (SHUT.has(door.id)) continue;
      const swing = swings.current.get(door.id) ?? { open: 0, hold: 0, side: 1 };
      swings.current.set(door.id, swing);
      const wasShut = swing.open <= 0;
      /* It sees him coming. Somebody waiting at the kerb does not hold it open all day. */
      const atIt = others.filter(
        (body) => Math.hypot(body.x - door.x, body.z - door.z) < AUTO_DOOR.reach,
      );
      const people = [{ x: px, z: pz }, ...atIt];
      advance(swing, door.x, door.z, people, Math.min(delta, 0.1), STREET_DOOR);
      doorCue(wasShut, swing, door.x, door.z, px, pz);
      const travel = easeSwing(swing.open) * (door.width / 2 - SHOWS_M);
      for (const end of [-1, 1]) {
        const leaf = leaves.current.get(`${door.id}${String(end)}`);
        if (leaf !== undefined) leaf.position.x = end * (door.width / 4 + travel);
      }
    }
  });

  if (doors.length === 0) return null;
  return (
    <group name="sliding-doors">
      {doors.map((door) => (
        <group
          key={door.id}
          position={[door.x, 0, door.z]}
          rotation={[0, (door.rotation * Math.PI) / 180, 0]}
        >
          {[-1, 1].map((end) => (
            <group
              key={end}
              position={[(end * door.width) / 4, 0, (end * TRACKS_M) / 2]}
              ref={(leaf) => {
                const id = `${door.id}${String(end)}`;
                if (leaf === null) leaves.current.delete(id);
                else leaves.current.set(id, leaf);
              }}
            >
              <Leaf width={door.width / 2} height={door.height} />
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

function Leaf({
  width,
  height,
}: {
  readonly width: number;
  readonly height: number;
}): React.JSX.Element {
  const meshes = useMemo(
    () => paintParts(placeParts(slidingLeaf(width, height), new Matrix4())),
    [width, height],
  );
  useEffect(
    () => () => {
      for (const { geometry } of meshes) geometry.dispose();
    },
    [meshes],
  );
  return (
    <>
      {meshes.map(({ key, surface, opacity, geometry }) => (
        <mesh key={key} geometry={geometry} material={paintedMaterialFor(surface, opacity)} />
      ))}
    </>
  );
}
