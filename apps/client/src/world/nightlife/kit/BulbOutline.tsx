/**
 * Bulbs along an outline: a marquee's edge, a string across a lane, a
 * pergola. One instanced draw for the whole outline, lit brighter than
 * white at night so the bloom finds every bulb.
 *
 * `chase` runs the classic marquee chase, one bulb in three dimmed and
 * stepping along. A player who asked for less motion gets the outline
 * steady: no flashing, ever, for someone who said no to it.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, MeshBasicMaterial, OctahedronGeometry, type InstancedMesh } from 'three';
import { useReducedMotion } from '../../../ui/useReducedMotion.ts';
import { writePlacement, type Placement } from '../Instances.tsx';

interface BulbOutlineProps {
  readonly bulbs: readonly Placement[];
  readonly lit: boolean;
  readonly colour?: string;
  readonly chase?: boolean;
  /** Bulb radius, metres. */
  readonly size?: number;
}

/** Bulbs evenly spaced from `a` to `b`, every `spacing` metres. */
export function bulbsAlong(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  spacing: number,
): Placement[] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const steps = Math.max(1, Math.round(Math.hypot(dx, dy, dz) / spacing));
  const out: Placement[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    out.push({ x: a[0] + dx * t, y: a[1] + dy * t, z: a[2] + dz * t });
  }
  return out;
}

export function BulbOutline({
  bulbs,
  lit,
  colour = '#fff1c9',
  chase = false,
  size = 0.07,
}: BulbOutlineProps): React.JSX.Element {
  const ref = useRef<InstancedMesh>(null);
  const reduced = useReducedMotion();
  const geometry = useMemo(() => new OctahedronGeometry(size, 0), [size]);
  const material = useMemo(() => new MeshBasicMaterial({ toneMapped: false }), []);
  const on = useMemo(() => new Color(colour).multiplyScalar(lit ? 3 : 0.7), [colour, lit]);
  const dim = useMemo(() => new Color(colour).multiplyScalar(lit ? 0.45 : 0.7), [colour, lit]);
  useEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    bulbs.forEach((p, i) => {
      writePlacement(mesh, i, p);
      mesh.setColorAt(i, on);
    });
    mesh.count = bulbs.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  }, [bulbs, on]);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (mesh === null || !lit || !chase || reduced) return;
    const step = Math.floor(clock.getElapsedTime() * 6);
    bulbs.forEach((_, i) => mesh.setColorAt(i, (i + step) % 3 === 0 ? dim : on));
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, Math.max(1, bulbs.length)]}
      frustumCulled={false}
    />
  );
}
