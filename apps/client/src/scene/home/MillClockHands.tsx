/**
 * The mill clock's hands, telling the game's own time. They are one small
 * shape, laid again when the minute changes, in the painted material the
 * rest of the room is drawn with.
 */

import { useEffect, useMemo } from 'react';
import { Matrix4 } from 'three';
import type { InteriorObjectDef } from '@roomate/content';
import { paintedMaterialFor } from '../props/materials.ts';
import { box, paintParts, placeParts, type Part } from '../props/shapes.tsx';
import { handsAt } from './handsAt.ts';

const IRON = '#1c1917';

function handParts(clock: InteriorObjectDef, minute: number): Part[] {
  const r = clock.width / 2;
  const mid = clock.height / 2;
  const { hour, minute: long } = handsAt(minute);
  return (
    [
      [hour, 0.5, 0.055, 0.064],
      [long, 0.74, 0.04, 0.072],
    ] as const
  ).map(([angle, reach, wide, out]) =>
    box(
      IRON,
      [(Math.sin(angle) * reach * r) / 2, mid + (Math.cos(angle) * reach * r) / 2, out],
      [wide, reach * r, 0.01],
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
