/**
 * The soft shade under everybody's feet in a lamplit home.
 *
 * Lamps cast no shadows here (each one would draw the room again), so by
 * evening a raccoon would stand on the boards with nothing holding him to
 * them. A feathered dark patch under each body does, by day as well. One
 * draw however many are in.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { type InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry } from 'three';
import { bodiesHere } from '../bodiesHere.ts';
import { shadeMap } from './featherMap.ts';

const MOST = 12;
/** Metres across, how far off the floor (over a rug's pile), and how dark. */
const SHADE = { across: 0.92, y: 0.024, dark: 0.7, colour: '#1a100a' } as const;

const place = new Matrix4();

export function BodyShades({ dark = SHADE.dark }: { readonly dark?: number }): React.JSX.Element {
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
  useFrame(() => {
    const drawn = mesh.current;
    if (drawn === null) return;
    let count = 0;
    for (const body of bodiesHere()) {
      if (count >= MOST) break;
      if (body.resting) continue;
      /* Where he is drawn, a step aside included, not where his walk has him. */
      place.makeTranslation(body.x + body.aside.x, SHADE.y, body.z + body.aside.z);
      drawn.setMatrixAt(count, place);
      count += 1;
    }
    drawn.count = count;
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
