/**
 * The street doors that slide aside or lift for whoever walks up, and close
 * behind him.
 *
 * The frame is the prop's, the leaves are here because they move
 * (`props/kinds/slidingDoors.ts`). They run on the same clock as every other
 * door that opens by itself (`advance`), written straight to them each frame.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { AUTO_DOOR, STREET_DOOR, STREET_DOORS, type InteriorObjectDef } from '@roomate/content';
import { advance, easeSwing, type Swing } from './autoDoors.ts';
import { bodiesHere } from './bodiesHere.ts';
import { doorCue } from './doorCue.ts';
import { LiveParts } from './props/LiveParts.tsx';
import { leavesOf } from './props/kinds/slidingDoors.ts';

/** The ones that lead somewhere: any other stays shut whoever walks up. */
const OPENS = new Set(STREET_DOORS.filter(({ to }) => to !== null).map(({ objectId }) => objectId));

export function SlidingDoors({
  objects,
  focusRef,
}: {
  readonly objects: readonly InteriorObjectDef[];
  readonly focusRef: { readonly current: readonly [number, number, number] };
}): React.JSX.Element | null {
  const doors = useMemo(
    () =>
      objects
        .filter(({ kind }) => kind === 'sliding-door')
        .map((door) => ({ door, leaves: leavesOf(door) })),
    [objects],
  );
  const drawn = useRef(new Map<string, Group>());
  const swings = useRef(new Map<string, Swing>());

  useFrame((_, delta) => {
    const [px, , pz] = focusRef.current;
    const others = [...bodiesHere()].filter((body) => !body.resting);
    for (const { door, leaves } of doors) {
      if (!OPENS.has(door.id)) continue;
      const swing = swings.current.get(door.id) ?? { open: 0, hold: 0, side: 1 };
      swings.current.set(door.id, swing);
      const wasShut = swing.open <= 0;
      /* It sees him coming. Somebody waiting at the kerb does not hold it open all day. */
      const atIt = others.filter(
        (body) => Math.hypot(body.x - door.x, body.z - door.z) < AUTO_DOOR.reach,
      );
      const people = [{ x: px, z: pz }, ...atIt];
      /* A gate across a road is walked up to anywhere along it. */
      const wide = Math.max(0, door.width / 2 - 1.5);
      const { reach, openBy } = STREET_DOOR;
      const near = { reach: reach + wide, openBy: openBy + wide };
      advance(swing, door.x, door.z, people, Math.min(delta, 0.1), near);
      doorCue(wasShut, swing, door.x, door.z, px, pz);
      const open = easeSwing(swing.open);
      leaves.forEach(({ at, slides, lifts, swings: round }, index) => {
        const leaf = drawn.current.get(`${door.id}#${String(index)}`);
        if (leaf === undefined) return;
        leaf.position.x = at[0] + slides * open;
        leaf.rotation.z = lifts * open;
        leaf.rotation.y = round * open;
      });
    }
  });

  if (doors.length === 0) return null;
  return (
    <group name="sliding-doors">
      {doors.map(({ door, leaves }) => (
        <group
          key={door.id}
          position={[door.x, 0, door.z]}
          rotation={[0, (door.rotation * Math.PI) / 180, 0]}
        >
          {leaves.map(({ at, parts }, index) => (
            <group
              key={index}
              position={at}
              ref={(leaf) => {
                const id = `${door.id}#${String(index)}`;
                if (leaf === null) drawn.current.delete(id);
                else drawn.current.set(id, leaf);
              }}
            >
              <LiveParts parts={parts} />
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}
