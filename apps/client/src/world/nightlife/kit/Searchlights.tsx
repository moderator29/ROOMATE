/**
 * Searchlight beams sweeping the sky on a headline night: additive cones,
 * no light object, two draws. They hold still for a player who asked for
 * less motion.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  DoubleSide,
  MeshBasicMaterial,
  type Group,
} from 'three';
import { useReducedMotion } from '../../../ui/useReducedMotion.ts';

interface SearchlightsProps {
  readonly at: readonly (readonly [number, number, number])[];
  readonly colour?: string;
}

export function Searchlights({ at, colour = '#bcd4ff' }: SearchlightsProps): React.JSX.Element {
  const beams = useRef<(Group | null)[]>([]);
  const reduced = useReducedMotion();
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        color: new Color(colour).multiplyScalar(0.16),
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
        toneMapped: false,
      }),
    [colour],
  );
  const geometry = useMemo(() => {
    const cone = new CylinderGeometry(4.5, 0.4, 170, 20, 1, true);
    cone.translate(0, 85, 0);
    return cone;
  }, []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useFrame(({ clock }) => {
    const t = reduced ? 0 : clock.getElapsedTime();
    beams.current.forEach((beam, i) => {
      if (beam === null) return;
      beam.rotation.z = Math.sin(t * 0.35 + i * 2.1) * 0.42 + (i === 0 ? 0.25 : -0.25);
      beam.rotation.x = Math.cos(t * 0.27 + i) * 0.18 - 0.12;
    });
  });
  return (
    <group>
      {at.map((p, i) => (
        <group
          key={i}
          position={[p[0], p[1], p[2]]}
          ref={(group): void => {
            beams.current[i] = group;
          }}
        >
          <mesh geometry={geometry} material={material} />
        </group>
      ))}
    </group>
  );
}
