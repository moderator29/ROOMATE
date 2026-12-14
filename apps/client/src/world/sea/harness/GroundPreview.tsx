/**
 * The land above the seawall on the review page only: a promenade slab and
 * the three lamps whose light the sea reflects at night. Lane 37 builds the
 * real place; this is here so a shot has a foreground and the reflections
 * have a source.
 */

import { useMemo } from 'react';
import { seaSkyAt } from '../seaSkyState.ts';

export interface GroundPreviewProps {
  readonly hours: number;
  readonly shoreZ: number;
  readonly lamps: readonly (readonly [number, number, number])[];
}

export function GroundPreview({ hours, shoreZ, lamps }: GroundPreviewProps): React.JSX.Element {
  const night = useMemo(() => seaSkyAt(hours).night, [hours]);
  const lampGlow = Math.max(0, (night - 0.2) / 0.5);
  const depth = 60;
  return (
    <group>
      <mesh position={[0, -0.05, shoreZ + depth / 2]} receiveShadow>
        <boxGeometry args={[600, 0.1, depth]} />
        <meshStandardMaterial color="#a8a196" roughness={0.88} />
      </mesh>
      {lamps.map(([x, y, z]) => (
        <group key={`${x}`} position={[x, 0, z + 0.9]}>
          <mesh position={[0, y / 2, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.09, y, 10]} />
            <meshStandardMaterial color="#3c4046" roughness={0.5} metalness={0.4} />
          </mesh>
          <mesh position={[0, y, -0.45]}>
            <boxGeometry args={[0.22, 0.12, 0.5]} />
            <meshStandardMaterial
              color="#2c3036"
              emissive="#ffc77a"
              emissiveIntensity={lampGlow * 6}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
