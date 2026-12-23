/**
 * The soft shade each piece of furniture stands in: a feathered patch under
 * it, a little wider than it is, so nothing floats and nothing shows an
 * edge. One draw for a room. (`Scenery`'s own patch is a plain rectangle,
 * which a lamplit rug gives away.)
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, MeshBasicMaterial } from 'three';
import type { InteriorObjectDef } from '@roomate/content';
import { shownOf } from '../camera/foregroundFade.ts';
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
  const { geometry, ids } = useMemo(() => {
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
    /* White, and as solid as the piece: nothing until it has arrived. */
    const solid = new Float32Array(standing.length * 24).fill(1);
    for (let at = 3; at < solid.length; at += 4) solid[at] = 0;
    built.setAttribute('color', new BufferAttribute(solid, 4));
    return { geometry: built, ids: standing.map((o) => o.id) };
  }, [objects]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        color: SHADE.colour,
        alphaMap: shadeMap(),
        transparent: true,
        vertexColors: true,
        opacity: dark,
        depthWrite: false,
      }),
    [dark],
  );
  useEffect(() => () => material.dispose(), [material]);
  /*
   * A shade is its piece's own. It comes when the piece does, and goes with it
   * when the camera has it out of the way: a round patch with nothing over it
   * is a stain.
   */
  useFrame(() => {
    const solid = geometry.getAttribute('color');
    let changed = false;
    ids.forEach((id, i) => {
      const wanted = shownOf(id) ?? 0;
      if (Math.abs(solid.getW(i * 6) - wanted) < 0.01) return;
      for (let c = 0; c < 6; c += 1) solid.setW(i * 6 + c, wanted);
      changed = true;
    });
    if (changed) solid.needsUpdate = true;
  });
  if (ids.length === 0) return null;
  return <mesh name="object-shades" geometry={geometry} material={material} renderOrder={2} />;
}
