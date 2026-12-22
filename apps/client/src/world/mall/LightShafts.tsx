/**
 * The sun in the atrium's air: a soft shaft under every bay of the skylight,
 * leaning the way the sun does and gone before it reaches the floor. One
 * mesh, a few hundred triangles, added to what is behind it.
 */

import { useMemo } from 'react';
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  MeshBasicMaterial,
  type Vector3,
} from 'three';
import { MALL_LIGHT, MALL_ROOF_Y, MALL_VOID } from '@roomate/content';
import { useReleased } from '../landscape/useReleased.ts';

const S = MALL_LIGHT.shafts;
/** Down the shaft: how far, and how much of the light is left. */
const DOWN = [
  [0, 0.5],
  [0.3, 1],
  [0.75, 0.55],
  [1, 0],
] as const;
/** Across it: nothing at the edges, so it has none. */
const ACROSS = [
  [-1, 0],
  [-0.35, 1],
  [0.35, 1],
  [1, 0],
] as const;

export function shaftGeometry(sun: Vector3): BufferGeometry {
  const at: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  /* A step along the light for every metre down it. */
  const leanX = -sun.x / sun.y;
  const leanZ = -sun.z / sun.y;
  for (let i = 0; i < S.count; i += 1) {
    const x = S.x0 + ((S.x1 - S.x0) * i) / (S.count - 1);
    const z = (MALL_VOID.z0 + MALL_VOID.z1) / 2 + (i % 2 === 0 ? -2.2 : 2.2);
    /* Two sheets crossed, so it has a body from wherever it is seen. */
    for (const [ax, az] of [
      [1, 0],
      [0, 1],
    ] as const) {
      const base = at.length / 3;
      for (const [down, left] of DOWN)
        for (const [side, share] of ACROSS) {
          const half = (S.width / 2) * (1 + (S.spread - 1) * down) * side;
          const drop = MALL_ROOF_Y * down;
          at.push(x + leanX * drop + ax * half, MALL_ROOF_Y - drop, z + leanZ * drop + az * half);
          const value = left * share;
          colour.push(value, value, value);
        }
      for (let row = 0; row < DOWN.length - 1; row += 1)
        for (let col = 0; col < ACROSS.length - 1; col += 1) {
          const a = base + row * ACROSS.length + col;
          const b = a + ACROSS.length;
          index.push(a, b, a + 1, a + 1, b, b + 1);
        }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(at, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colour, 3));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  return geometry;
}

export function LightShafts({
  sun,
  strength,
}: {
  /** The way to the sun. */
  readonly sun: Vector3;
  /** 0 to 1: how much daylight there is. */
  readonly strength: number;
}): React.JSX.Element {
  const geometry = useMemo(() => shaftGeometry(sun), [sun]);
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        side: DoubleSide,
        fog: false,
      }),
    [],
  );
  useReleased(geometry, (gone) => {
    gone.dispose();
  });
  useReleased(material, (gone) => {
    gone.dispose();
  });
  material.color = new Color(MALL_LIGHT.sun.colour).multiplyScalar(S.strength * strength);
  return <mesh geometry={geometry} material={material} renderOrder={3} />;
}
