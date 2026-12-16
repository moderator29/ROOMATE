/**
 * A big ship's livery, in its own frame: the line's mark on both sides of
 * the funnel and the line's name with the owner's under it along both
 * sides of the hull (`shipLivery.ts`). Four planes, two textures.
 */

import { useEffect, useMemo } from 'react';
import { DoubleSide, MeshStandardMaterial } from 'three';
import { funnelMark, hullLettering, type Line } from './shipLivery.ts';
import type { LiveryPlace } from './shipKit.ts';

export function Livery({
  line,
  place,
  hullInk,
}: {
  readonly line: Line;
  readonly place: LiveryPlace;
  /** The hull lettering's colour, where the line's ink would not read on the hull. */
  readonly hullInk?: string;
}): React.JSX.Element {
  const materials = useMemo(() => {
    const mark = new MeshStandardMaterial({ map: funnelMark(line), roughness: 0.5 });
    const name = new MeshStandardMaterial({
      map: hullLettering(line, hullInk),
      transparent: true,
      alphaTest: 0.08,
      roughness: 0.5,
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      depthWrite: false,
    });
    return { mark, name };
  }, [line, hullInk]);
  useEffect(
    () => () => {
      materials.mark.map?.dispose();
      materials.name.map?.dispose();
      materials.mark.dispose();
      materials.name.dispose();
    },
    [materials],
  );
  const f = place.funnel;
  const h = place.hull;
  return (
    <group>
      {[1, -1].map((side) => (
        <group key={side}>
          <mesh
            position={[f.x, f.y, side * f.z]}
            rotation-y={side === 1 ? 0 : Math.PI}
            material={materials.mark}
          >
            <planeGeometry args={[f.size, f.size]} />
          </mesh>
          <mesh
            position={[h.x, h.y, side * h.z]}
            rotation-y={side === 1 ? 0 : Math.PI}
            material={materials.name}
          >
            <planeGeometry args={[h.length, h.length * (384 / 2048)]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
