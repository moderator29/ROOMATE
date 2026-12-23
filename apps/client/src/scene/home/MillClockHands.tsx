/**
 * A loft clock's hands, telling the game's own time: the mill's big dial,
 * and the kitchen raccoon's stomach. They are one small
 * shape, laid again when the minute changes, in the painted material the
 * rest of the room is drawn with.
 */

import { useEffect, useMemo } from 'react';
import { Matrix4 } from 'three';
import type { InteriorObjectDef } from '@roomate/content';
import { TAIL_CLOCK } from '../props/kinds/loft/kitchen.ts';
import { paintedMaterialFor } from '../props/materials.ts';
import { box, paintParts, placeParts, type Part } from '../props/shapes.tsx';
import { handsAt } from './handsAt.ts';

const IRON = '#1c1917';

/** The dial's radius, its middle off the clock's foot, and how far the hands stand off the wall. */
function dialOf(clock: InteriorObjectDef): readonly [number, number, number] {
  return clock.kit === 'loft/tail-clock'
    ? [TAIL_CLOCK.dial / 2, TAIL_CLOCK.middle, 0.0605]
    : [clock.width / 2, clock.height / 2, 0.064];
}

function handParts(clock: InteriorObjectDef, minute: number): Part[] {
  const [r, mid, stand] = dialOf(clock);
  const size = r / 0.75;
  const { hour, minute: long } = handsAt(minute);
  return (
    [
      [hour, 0.5, 0.055, 0],
      [long, 0.74, 0.04, 0.008],
    ] as const
  ).map(([angle, reach, wide, out]) =>
    box(
      IRON,
      [
        (Math.sin(angle) * reach * r) / 2,
        mid + (Math.cos(angle) * reach * r) / 2,
        stand + out * size,
      ],
      [wide * size, reach * r, 0.01 * size],
      { turn: [0, 0, -angle] },
    ),
  );
}

export function MillClockHands({
  clock,
  hour,
}: {
  readonly clock: InteriorObjectDef;
  readonly hour: number;
}): React.JSX.Element {
  const minute = Math.floor(hour * 60);
  const [mesh] = useMemo(() => {
    const stand = new Matrix4()
      .makeRotationY((clock.rotation * Math.PI) / 180)
      .setPosition(clock.x, clock.elevation ?? 0, clock.z);
    return paintParts(placeParts(handParts(clock, minute), stand));
  }, [clock, minute]);
  useEffect(() => () => mesh?.geometry.dispose(), [mesh]);
  if (mesh === undefined) return <></>;
  return (
    <mesh
      name="mill-clock-hands"
      geometry={mesh.geometry}
      material={paintedMaterialFor(mesh.surface, mesh.opacity)}
      receiveShadow
    />
  );
}
