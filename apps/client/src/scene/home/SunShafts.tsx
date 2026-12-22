/**
 * Daylight standing in the air under a tall window: a few faint sheets along
 * the line the key comes in on, brightest at the glass and gone before the
 * floor's far end. They fade with the evening. One draw for a room.
 */

import { useEffect, useMemo } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  MeshBasicMaterial,
  Vector3,
} from 'three';
import {
  eveningShare,
  homeLightAt,
  type HomeShell,
  type InteriorObjectDef,
} from '@roomate/content';

/** The sky's own glare on the glass: how much at the head of a window, and at its sill. */
const GLARE = { head: 0.55, sill: 0.2, colour: [0.86, 0.94, 1] } as const;
/** Metres between one sheet and the next, how far they reach, and how much light each holds. */
const SHEET = { apart: 0.3, reach: 4.6, light: 0.032, colour: [1, 0.9, 0.72] } as const;

function shaftGeometry(
  windows: readonly InteriorObjectDef[],
  from: readonly [number, number, number],
): BufferGeometry {
  const along = new Vector3(-from[0], -from[1], -from[2]).normalize();
  const positions: number[] = [];
  const colours: number[] = [];
  for (const pane of windows) {
    const sill = pane.elevation ?? 0;
    /* Behind the bars, so the steel stays dark against it. */
    for (const [side, up] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 0],
      [1, 1],
      [-1, 1],
    ] as const) {
      positions.push(pane.x + (side * pane.width) / 2, sill + up * pane.height, pane.z - 0.05);
      const s = up === 1 ? GLARE.head : GLARE.sill;
      colours.push(GLARE.colour[0] * s, GLARE.colour[1] * s, GLARE.colour[2] * s);
    }
    const count = Math.max(2, Math.round(pane.width / SHEET.apart));
    for (let i = 0; i < count; i += 1) {
      const x = pane.x - pane.width / 2 + ((i + 0.5) * pane.width) / count;
      const reach = Math.min(SHEET.reach, (sill + pane.height) / Math.max(0.05, -along.y));
      const corner = (k: number, y: number): readonly [number, number, number] => [
        x + along.x * k,
        y + along.y * k,
        pane.z + 0.18 + along.z * k,
      ];
      /* Three rows, so the light is held in the middle of the sheet and lost at both edges. */
      const rows = [sill, sill + pane.height * 0.5, sill + pane.height] as const;
      const lit = [0, 1, 0] as const;
      for (let r = 0; r < 2; r += 1) {
        const low = rows[r] ?? 0;
        const high = rows[r + 1] ?? 0;
        const a = lit[r] ?? 0;
        const b = lit[r + 1] ?? 0;
        const quad = [
          [corner(0, low), a],
          [corner(reach, low), 0],
          [corner(reach, high), 0],
          [corner(0, low), a],
          [corner(reach, high), 0],
          [corner(0, high), b],
        ] as const;
        for (const [p, strength] of quad) {
          positions.push(...p);
          const s = strength * SHEET.light;
          colours.push(SHEET.colour[0] * s, SHEET.colour[1] * s, SHEET.colour[2] * s);
        }
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
  return geometry;
}

export function SunShafts({
  objects,
  shell,
  hour,
}: {
  readonly objects: readonly InteriorObjectDef[];
  readonly shell: HomeShell;
  readonly hour: number;
}): React.JSX.Element | null {
  /* The key comes from the north: only a window in a north wall lets it in. */
  const windows = useMemo(
    () => objects.filter((o) => o.kind === 'glazing' && o.rotation === 0),
    [objects],
  );
  const { from } = homeLightAt(shell, hour).key;
  const geometry = useMemo(() => shaftGeometry(windows, from), [windows, from]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  const day = 1 - eveningShare(hour);
  material.opacity = day;
  if (windows.length === 0 || day <= 0.01) return null;
  return <mesh name="sun-shafts" geometry={geometry} material={material} renderOrder={4} />;
}
