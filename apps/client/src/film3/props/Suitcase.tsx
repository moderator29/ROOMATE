/**
 * The overstuffed suitcase (comedy library 109): a hard-shell case on its
 * back, its lid hinged at the rear edge, the clothes heaped higher than the
 * lid can close over, and the toaster on top. `lidRef` sets the lid's
 * opening (1 wide open, 0 shut) and `squashRef` how far the heap is pressed
 * down, both read each frame, so a set drives them from its clock.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import type { Group } from 'three';

const W = 0.78;
const D = 0.52;
const H = 0.2;
const SHELL = '#2f6f8f';
const SHELL_DEEP = '#245a75';
const TRIM = '#1d2023';

/** Clothes in the heap: position, size, colour, all fixed. */
const HEAP: readonly {
  readonly p: readonly [number, number, number];
  readonly s: readonly [number, number, number];
  readonly c: string;
  readonly r: number;
}[] = [
  { p: [-0.2, 0.05, -0.08], s: [0.32, 0.1, 0.36], c: '#d9cfc0', r: 0.2 },
  { p: [0.16, 0.06, 0.06], s: [0.36, 0.12, 0.3], c: '#cf5a44', r: -0.3 },
  { p: [0.02, 0.14, -0.04], s: [0.3, 0.1, 0.28], c: '#4f7a9a', r: 0.6 },
  { p: [-0.24, 0.16, 0.12], s: [0.22, 0.08, 0.2], c: '#e8b54a', r: 1.1 },
  { p: [0.24, 0.17, -0.1], s: [0.2, 0.09, 0.22], c: '#7ba169', r: -0.8 },
  { p: [-0.05, 0.22, 0.12], s: [0.26, 0.08, 0.18], c: '#f2f0eb', r: 0.3 },
  /* A sleeve hanging over the front edge. */
  { p: [0.1, 0.08, 0.27], s: [0.1, 0.05, 0.16], c: '#cf5a44', r: 0.1 },
  /* A sock over the side. */
  { p: [-0.4, 0.06, 0.05], s: [0.1, 0.04, 0.08], c: '#f2f0eb', r: 0.4 },
];

function Toaster(): React.JSX.Element {
  return (
    <group position={[0.06, 0.32, -0.02]} rotation={[0.18, 0.5, -0.12]}>
      <RoundedBox args={[0.27, 0.18, 0.15]} radius={0.04} smoothness={3} castShadow>
        <meshStandardMaterial color="#d8dcdf" metalness={0.75} roughness={0.28} />
      </RoundedBox>
      <mesh position={[-0.05, 0.091, 0]}>
        <boxGeometry args={[0.1, 0.004, 0.03]} />
        <meshStandardMaterial color="#1d2023" />
      </mesh>
      <mesh position={[0.06, 0.091, 0]}>
        <boxGeometry args={[0.1, 0.004, 0.03]} />
        <meshStandardMaterial color="#1d2023" />
      </mesh>
      <mesh position={[0.14, 0.02, 0]}>
        <boxGeometry args={[0.012, 0.02, 0.04]} />
        <meshStandardMaterial color="#1d2023" />
      </mesh>
    </group>
  );
}

interface SuitcaseProps {
  readonly position: readonly [number, number, number];
  readonly rotation?: number;
  readonly lidRef: { readonly current: number };
  readonly squashRef: { readonly current: number };
  /** Whether the toaster is in yet. */
  readonly toasterRef?: { readonly current: boolean };
}

export function Suitcase({
  position,
  rotation = 0,
  lidRef,
  squashRef,
  toasterRef,
}: SuitcaseProps): React.JSX.Element {
  const lid = useRef<Group>(null);
  const heap = useRef<Group>(null);
  const toaster = useRef<Group>(null);
  const heapItems = useMemo(() => HEAP, []);
  useFrame(() => {
    if (lid.current) lid.current.rotation.x = -lidRef.current * 1.95;
    if (heap.current) heap.current.scale.y = 1 - squashRef.current * 0.72;
    if (toaster.current) toaster.current.visible = toasterRef?.current ?? true;
  });
  return (
    <group position={[...position]} rotation-y={rotation}>
      {/* The bottom shell, its rim and wheels. */}
      <RoundedBox
        args={[W, H, D]}
        radius={0.04}
        smoothness={4}
        position={[0, H / 2 + 0.03, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={SHELL} roughness={0.42} metalness={0.05} />
      </RoundedBox>
      <mesh position={[0, H + 0.03, 0]}>
        <boxGeometry args={[W - 0.02, 0.012, D - 0.02]} />
        <meshStandardMaterial color={TRIM} roughness={0.6} />
      </mesh>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`${String(sx)}${String(sz)}`}
            position={[sx * (W / 2 - 0.06), 0.02, sz * (D / 2 - 0.06)]}
          >
            <sphereGeometry args={[0.025, 10, 8]} />
            <meshStandardMaterial color={TRIM} roughness={0.5} />
          </mesh>
        )),
      )}
      {/* The heap, pressed down from above when somebody sits on it. */}
      <group ref={heap} position={[0, H + 0.02, 0]}>
        {heapItems.map((item, i) => (
          <mesh key={i} position={[...item.p]} rotation-y={item.r} scale={[...item.s]} castShadow>
            <sphereGeometry args={[0.5, 14, 10]} />
            <meshStandardMaterial color={item.c} roughness={0.95} />
          </mesh>
        ))}
        <group ref={toaster}>
          <Toaster />
        </group>
      </group>
      {/* The lid, hinged along the back edge. */}
      <group ref={lid} position={[0, H + 0.03, -D / 2]}>
        <RoundedBox
          args={[W, 0.16, D]}
          radius={0.04}
          smoothness={4}
          position={[0, 0.08, D / 2]}
          castShadow
        >
          <meshStandardMaterial color={SHELL_DEEP} roughness={0.42} metalness={0.05} />
        </RoundedBox>
        {[-0.2, 0, 0.2].map((x) => (
          <mesh key={x} position={[x, 0.162, D / 2]}>
            <boxGeometry args={[0.012, 0.004, D - 0.08]} />
            <meshStandardMaterial color={SHELL} roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[0, 0.08, D + 0.004]}>
          <boxGeometry args={[0.2, 0.03, 0.02]} />
          <meshStandardMaterial color={TRIM} roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}
