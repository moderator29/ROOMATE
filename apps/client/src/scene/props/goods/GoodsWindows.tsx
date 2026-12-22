/**
 * The windows of a row of shops, drawn together: one call for the painted
 * things, one for their labels and one for the strips of light, however many
 * shops there are. At the one front he is standing at, the few things nearest
 * the glass are in full (`atTheGlass`).
 *
 * A place that merges its own fronts can pour `placedWindow` into that merge
 * instead, and pay for the labels alone.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { type Group, Vector3 } from 'three';
import { paintedMaterialFor } from '../materials.ts';
import { type PaintedMesh, paintParts, type Vec3 } from '../shapes.tsx';
import { placedWindow, type PlacedWindow } from './window.ts';

/** From the lens to a front, in metres, for its things to be drawn in full; and a little more to let go. */
const UP_CLOSE = 3.2;
const LET_GO = 3.8;

/** Metres above or under a front's floor that are another floor. */
const STOREY = 3;

const spot = new Vector3();

/** Which front the lens is at, or -1. */
export function frontAt(windows: readonly PlacedWindow[], lens: Vec3, now: number): number {
  let best = -1;
  let least = UP_CLOSE;
  windows.forEach(({ at, turn, aside }, i) => {
    /* To the front as a line, not to its door: a window is wide. */
    const [dx, dz] = [lens[0] - at[0], lens[2] - at[2]];
    if (Math.abs(lens[1] - at[1]) > STOREY) return;
    const along = dx * Math.cos(turn) - dz * Math.sin(turn);
    const out = dx * Math.sin(turn) + dz * Math.cos(turn);
    const far = Math.hypot(Math.max(0, Math.abs(along) - aside), out);
    const allowed = i === now ? LET_GO : UP_CLOSE;
    if (far < allowed && far < (best === -1 ? allowed : least)) {
      best = i;
      least = far;
    }
  });
  return best;
}

function Meshes({ meshes }: { readonly meshes: readonly PaintedMesh[] }): React.JSX.Element {
  useEffect(
    () => () => {
      for (const { geometry } of meshes) geometry.dispose();
    },
    [meshes],
  );
  return (
    <>
      {meshes.map(({ key, geometry, surface, opacity }) => (
        <mesh
          key={key}
          geometry={geometry}
          material={paintedMaterialFor(surface, opacity)}
          receiveShadow={surface !== 'glass'}
          renderOrder={surface === 'glass' ? 1 : 0}
        />
      ))}
    </>
  );
}

interface GoodsWindowsProps {
  /** Kept in a constant or a memo: a new list builds the meshes again. */
  readonly windows: readonly PlacedWindow[];
}

export function GoodsWindows({ windows }: GoodsWindowsProps): React.JSX.Element {
  const group = useRef<Group>(null);
  const [close, setClose] = useState(-1);
  useFrame(({ camera }) => {
    if (group.current === null) return;
    /* In the place's own metres: some places have been moved. */
    group.current.worldToLocal(camera.getWorldPosition(spot));
    const next = frontAt(windows, [spot.x, spot.y, spot.z], close);
    if (next !== close) setClose(next);
  });
  const placed = useMemo(() => windows.map((one) => placedWindow(one)), [windows]);
  /* One merge with that front's few in it, so they cost the shine and the glass and no more. */
  const meshes = useMemo(
    () =>
      paintParts(
        windows.flatMap((one, i) => (i === close ? placedWindow(one, true) : (placed[i] ?? []))),
      ),
    [windows, placed, close],
  );
  return (
    <group ref={group} name="shop-windows">
      <Meshes meshes={meshes} />
    </group>
  );
}
