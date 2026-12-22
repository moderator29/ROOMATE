/**
 * The soft shade each piece of furniture stands in: a feathered patch under
 * it, a little wider than it is, so nothing floats and nothing shows an
 * edge. One draw for a room. (`Scenery`'s own patch is a plain rectangle,
 * which a lamplit rug gives away.)
 */

import { useEffect, useMemo } from 'react';
import { BufferAttribute, BufferGeometry, MeshBasicMaterial } from 'three';
import type { InteriorObjectDef } from '@roomate/content';
import { shadeMap } from './featherMap.ts';

/** How much wider than the piece, how far off the floor, how dark. */
const SHADE = { spread: 1.42, y: 0.0235, dark: 0.6, colour: '#1a100a' } as const;
/** Lower or smaller than this a thing is lying on the floor, not standing on it. Metres. */
const STANDS = { height: 0.06, area: 0.05 } as const;

const casts = (o: InteriorObjectDef): boolean =>
  (o.elevation ?? 0) < 0.01 &&
  o.height > STANDS.height &&
  o.width * o.depth > STANDS.area &&
  o.kind !== 'curtains';

export function ObjectShades({
  objects,
  dark = SHADE.dark,
}: {
  readonly objects: readonly InteriorObjectDef[];
  readonly dark?: number;
}): React.JSX.Element | null {
  const geometry = useMemo(() => {
    const standing = objects.filter(casts);
    const positions = new Float32Array(standing.length * 18);
    const uvs = new Float32Array(standing.length * 12);
    standing.forEach((o, i) => {
      const turn = (o.rotation * Math.PI) / 180;
      const corners = [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ] as const;
      corners.forEach(([u, v], c) => {
        const x = (u * o.width * SHADE.spread) / 2;
        const z = (v * o.depth * SHADE.spread) / 2;
        const at = i * 6 + c;
        positions.set(
          [
            o.x + x * Math.cos(turn) + z * Math.sin(turn),
            SHADE.y,
            o.z - x * Math.sin(turn) + z * Math.cos(turn),
          ],
          at * 3,
        );
        uvs.set([(u + 1) / 2, (v + 1) / 2], at * 2);
      });
    });
    const built = new BufferGeometry();
    built.setAttribute('position', new BufferAttribute(positions, 3));
    built.setAttribute('uv', new BufferAttribute(uvs, 2));
    return built;
  }, [objects]);
  useEffect(() => () => geometry.dispose(), [geometry]);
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
  useEffect(() => () => material.dispose(), [material]);
  if (!objects.some(casts)) return null;
  return <mesh name="object-shades" geometry={geometry} material={material} renderOrder={2} />;
}
