/**
 * The automatic sliding doors at both entrances: the west front's outer and
 * inner pairs either side of the draught lobby, and the south pair. A pair
 * opens when anyone it can sense is within `MALL_DOORS.senseRadius` of it,
 * and slides shut again after; it never snaps.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Mesh } from 'three';
import { MALL_DOORS, MALL_FOOTPRINT } from '@roomate/content';
import { mallMaterials } from './mallMaterials.ts';

interface DoorPair {
  /** Centre of the opening. */
  readonly x: number;
  readonly z: number;
  /** The axis the leaves slide along. */
  readonly along: 'x' | 'z';
  readonly width: number;
}

const HEAD = 2.8;
const WEST = MALL_FOOTPRINT.x0;

const PAIRS: readonly DoorPair[] = [
  { x: WEST, z: -3, along: 'z', width: 3.2 },
  { x: WEST, z: 3, along: 'z', width: 3.2 },
  { x: WEST + 3, z: -3, along: 'z', width: 3.2 },
  { x: WEST + 3, z: 3, along: 'z', width: 3.2 },
  { x: 0, z: MALL_FOOTPRINT.z0, along: 'x', width: 3 },
];

export interface Sensed {
  readonly x: number;
  readonly z: number;
}

interface EntranceDoorsProps {
  /** Everyone the doors can sense this frame. */
  readonly sensed: () => readonly Sensed[];
}

export function EntranceDoors({ sensed }: EntranceDoorsProps): React.JSX.Element {
  const materials = mallMaterials();
  const open = useRef<number[]>(PAIRS.map(() => 0));
  const leaves = useRef<(Mesh | null)[]>([]);

  useFrame((_, delta) => {
    const people = sensed();
    const step = Math.min(0.1, delta) / MALL_DOORS.slideSeconds;
    PAIRS.forEach((pair, index) => {
      const near = people.some(
        (p) => Math.hypot(p.x - pair.x, p.z - pair.z) < MALL_DOORS.senseRadius,
      );
      const current = open.current[index] ?? 0;
      const next = near ? Math.min(1, current + step) : Math.max(0, current - step);
      open.current[index] = next;
      /* Ease in and out: the leaf starts and stops gently. */
      const eased = next * next * (3 - 2 * next);
      const quarter = pair.width / 4;
      for (const side of [0, 1]) {
        const leaf = leaves.current[index * 2 + side];
        if (leaf === undefined || leaf === null) continue;
        const sign = side === 0 ? -1 : 1;
        const offset = sign * (quarter + eased * (pair.width / 2 - 0.05));
        if (pair.along === 'z') leaf.position.z = pair.z + offset;
        else leaf.position.x = pair.x + offset;
      }
    });
  });

  return (
    <>
      {PAIRS.flatMap((pair, index) =>
        [0, 1].map((side) => (
          <group key={`${index}-${side}`}>
            <mesh
              ref={(mesh) => {
                leaves.current[index * 2 + side] = mesh;
              }}
              position={[
                pair.x + (pair.along === 'z' ? 0.06 : 0),
                HEAD / 2,
                pair.z + (pair.along === 'x' ? 0.06 : 0),
              ]}
              material={materials.byKey.glass}
            >
              <boxGeometry
                args={
                  pair.along === 'z'
                    ? [0.03, HEAD - 0.04, pair.width / 2]
                    : [pair.width / 2, HEAD - 0.04, 0.03]
                }
              />
              <mesh
                material={materials.byKey.darkMetal}
                position={
                  pair.along === 'z'
                    ? [0, 0, (side === 0 ? 1 : -1) * (pair.width / 4 - 0.03)]
                    : [(side === 0 ? 1 : -1) * (pair.width / 4 - 0.03), 0, 0]
                }
              >
                <boxGeometry
                  args={pair.along === 'z' ? [0.05, HEAD - 0.04, 0.06] : [0.06, HEAD - 0.04, 0.05]}
                />
              </mesh>
            </mesh>
          </group>
        )),
      )}
    </>
  );
}
