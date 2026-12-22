/**
 * The soft light a small lamp leaves on what is near it: a strip under a
 * shelf, a fire on its hearth, a bulb inside its shade.
 *
 * Each is a feathered patch laid on the surface, added to what is there and
 * worked out again when the hour moves, so a room can have a dozen lights for the
 * price of its few real ones. All of a room's patches are one draw call.
 */

import { useEffect, useMemo } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, MeshBasicMaterial } from 'three';
import { eveningShare, type GlowPatch } from '@roomate/content';
import { featherMap } from './featherMap.ts';

/** How far a patch stands off its surface, in metres. */
const OFF = 0.012;
/** How much of a patch is left at noon, where it does not say. */
const BY_DAY = 0.22;

/** The two ways across each kind of surface, and the way off it. */
const FRAMES: Readonly<
  Record<
    GlowPatch['faces'],
    readonly [
      readonly [number, number, number],
      readonly [number, number, number],
      readonly [number, number, number],
    ]
  >
> = {
  up: [
    [1, 0, 0],
    [0, 0, -1],
    [0, 1, 0],
  ],
  down: [
    [1, 0, 0],
    [0, 0, 1],
    [0, -1, 0],
  ],
  east: [
    [0, 0, -1],
    [0, 1, 0],
    [1, 0, 0],
  ],
  west: [
    [0, 0, 1],
    [0, 1, 0],
    [-1, 0, 0],
  ],
  south: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  north: [
    [-1, 0, 0],
    [0, 1, 0],
    [0, 0, -1],
  ],
};

export function glowGeometry(patches: readonly GlowPatch[], evening: number): BufferGeometry {
  const positions = new Float32Array(patches.length * 18);
  const uvs = new Float32Array(patches.length * 12);
  const colours = new Float32Array(patches.length * 18);
  const colour = new Color();
  patches.forEach((patch, p) => {
    const [right, up, out] = FRAMES[patch.faces];
    const noon = patch.day ?? patch.strength * BY_DAY;
    colour.set(patch.colour).multiplyScalar(noon + (patch.strength - noon) * evening);
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ] as const;
    corners.forEach(([u, v], c) => {
      const at = p * 6 + c;
      const [x, y, z] = [0, 1, 2].map(
        (axis) =>
          (patch.at[axis] ?? 0) +
          (right[axis] ?? 0) * u * patch.size[0] +
          (up[axis] ?? 0) * v * patch.size[1] +
          (out[axis] ?? 0) * OFF,
      );
      positions.set([x ?? 0, y ?? 0, z ?? 0], at * 3);
      uvs.set([(u + 1) / 2, (v + 1) / 2], at * 2);
      colours.set([colour.r, colour.g, colour.b], at * 3);
    });
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
  return geometry;
}

export function HomeGlows({
  patches,
  hour,
}: {
  readonly patches: readonly GlowPatch[];
  readonly hour: number;
}): React.JSX.Element | null {
  const evening = eveningShare(hour);
  const geometry = useMemo(() => glowGeometry(patches, evening), [patches, evening]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        map: featherMap(),
        vertexColors: true,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  if (patches.length === 0) return null;
  return <mesh name="home-glows" geometry={geometry} material={material} renderOrder={3} />;
}
