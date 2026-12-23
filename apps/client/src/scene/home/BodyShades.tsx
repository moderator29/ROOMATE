/**
 * The soft shade under everybody's feet in a lamplit home, and under those
 * in a public room whom the sun's map does not reach.
 *
 * Lamps cast no shadows here (each one would draw the room again), so by
 * evening a raccoon would stand on the boards with nothing holding him to
 * them. A feathered dark patch under each body does, by day as well. One
 * draw however many are in.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { type Camera, type InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry } from 'three';
import { type BodyHere, bodiesHere } from '../bodiesHere.ts';
import { shadeMap } from './featherMap.ts';

const MOST = 64;
/** Metres across, how far off the floor (over a rug's pile), and how dark. */
const SHADE = { across: 0.92, y: 0.024, dark: 0.7, colour: '#1a100a' } as const;

const place = new Matrix4();

export function BodyShades({
  dark = SHADE.dark,
  sizeFor,
}: {
  readonly dark?: number;
  /** How much of a shade somebody has, 0 to 1. Everybody has a whole one unless this says so. */
  readonly sizeFor?: (body: BodyHere, camera: Camera) => number;
}): React.JSX.Element {
  const mesh = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(SHADE.across, SHADE.across);
    plane.rotateX(-Math.PI / 2);
    return plane;
  }, []);
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        color: SHADE.colour,
        alphaMap: shadeMap(),
        transparent: true,
        opacity: dark,
        depthWrite: false,
      }),
    [dark],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useFrame(({ camera }) => {
    const drawn = mesh.current;
    if (drawn === null) return;
    let count = 0;
    for (const body of bodiesHere()) {
      if (count >= MOST) break;
      if (body.resting) continue;
      const size = sizeFor?.(body, camera) ?? 1;
      if (size <= 0) continue;
      /* Where he is drawn, a step aside included, not where his walk has him. */
      place.makeScale(size, 1, size);
      place.setPosition(body.x + body.aside.x, SHADE.y, body.z + body.aside.z);
      drawn.setMatrixAt(count, place);
      count += 1;
    }
    drawn.count = count;
    drawn.visible = count > 0;
    drawn.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={mesh}
      name="body-shades"
      args={[geometry, material, MOST]}
      frustumCulled={false}
      renderOrder={2}
    />
  );
}
