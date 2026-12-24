/**
 * The lit green plate over a door he can walk out of (`STREET_DOORS`): a door
 * and an arrow through it. One look for every place, so that he knows the way
 * out from across the room, whatever kind of door it is.
 */

import { useMemo } from 'react';
import {
  EXIT_PLATE,
  STREET_DOORS,
  leadsToTheWalk,
  type DoorHang,
  type DoorSide,
  type InteriorObjectDef,
  type StreetDoorDef,
} from '@roomate/content';
import { LiveParts } from './props/LiveParts.tsx';
import { box, round, type Part } from './props/shapes.tsx';

/** Which way a plate on that side of the room looks: into it. */
const LOOKS: Readonly<Record<DoorSide, readonly [turn: number, x: number, z: number]>> = {
  south: [Math.PI, 0, -1],
  north: [0, 0, 1],
  east: [-Math.PI / 2, -1, 0],
  west: [Math.PI / 2, 1, 0],
};

/** No wall over it to hang one on. */
const OPEN_AIR: readonly DoorHang[] = ['low', 'gate'];

function plate(wide: number): Part[] {
  const { green, ink, tall, thick } = EXIT_PLATE;
  const lit = { surface: 'glow' as const };
  const front = thick / 2 + 0.004;
  const line = tall * 0.09;
  const bar = (x: number, y: number, size: readonly [number, number], turn = 0): Part =>
    box(ink, [x, y, front], [size[0], size[1], 0.006], { ...lit, turn: [0, 0, turn] });
  const door = -wide * 0.22;
  const [half, high] = [tall * 0.2, tall * 0.6];
  const tip = wide * 0.32;
  return [
    round(green, [0, 0, 0], [wide, tall, thick], lit),
    /* The doorway: two posts and a head. */
    bar(door - half, 0, [line, high]),
    bar(door + half, 0, [line, high]),
    bar(door, high / 2 - line / 2, [half * 2, line]),
    /* The arrow, out through it and away. */
    bar((door + tip) / 2, -tall * 0.02, [tip - door, line]),
    bar(tip - tall * 0.1, tall * 0.07, [tall * 0.32, line], -Math.PI / 4),
    bar(tip - tall * 0.1, -tall * 0.11, [tall * 0.32, line], Math.PI / 4),
  ];
}

export function ExitPlates({
  objects,
}: {
  readonly objects: readonly InteriorObjectDef[];
}): React.JSX.Element | null {
  const over = useMemo(
    () =>
      STREET_DOORS.flatMap((way) => {
        const door = objects.find(({ id }) => id === way.objectId);
        return door === undefined || !leadsToTheWalk(way) || OPEN_AIR.includes(way.hangs)
          ? []
          : [{ way, door }];
      }),
    [objects],
  );
  if (over.length === 0) return null;
  return (
    <group name="exit-plates">
      {over.map(({ way, door }) => (
        <Plate key={way.id} way={way} door={door} />
      ))}
    </group>
  );
}

function Plate({
  way,
  door,
}: {
  readonly way: StreetDoorDef;
  readonly door: InteriorObjectDef;
}): React.JSX.Element {
  const [turn, x, z] = LOOKS[way.side];
  const wide = Math.min(EXIT_PLATE.wide, Math.max(door.width, door.depth) * 0.6);
  const parts = useMemo(() => plate(wide), [wide]);
  const { off, over } = EXIT_PLATE;
  return (
    <group
      position={[door.x + x * off, door.height + (way.plateOver ?? over), door.z + z * off]}
      rotation={[0, turn, 0]}
    >
      <LiveParts parts={parts} />
    </group>
  );
}
