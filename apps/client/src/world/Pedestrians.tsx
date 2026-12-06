/**
 * The far tier of the crowd.
 *
 * The founder's own rule: do not simulate every distant raccoon at full
 * detail. The near tier is `packages/sim/src/ai`, which runs real routines
 * for the household. This is the other end — ambient walkers on the
 * pavements, one instanced mesh for the lot of them, no needs, no decisions,
 * no network. They exist so the street is not empty, and they cost one draw
 * call and a few dozen matrix writes a frame.
 */

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CapsuleGeometry, Color, type InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { MeshLambertMaterial } from 'three';
import type { DistrictLayout } from '@roomate/world';

/** Walking pace, metres a second. A raccoon with somewhere to be. */
const PACE = 1.25;

const BODY = new CapsuleGeometry(0.23, 0.5, 3, 8);
const COAT = new MeshLambertMaterial({ flatShading: true });

interface Walker {
  /** Index of the waypoint being walked towards. */
  step: number;
  /** How far along that leg, 0 to 1. */
  along: number;
  readonly colour: string;
}

interface PedestriansProps {
  readonly layout: DistrictLayout;
  /** How many walk. Capped by the district's own declared crowd. */
  readonly count?: number;
}

export function Pedestrians({ layout, count }: PedestriansProps): React.JSX.Element | null {
  const ref = useRef<InstancedMesh>(null);
  const path = layout.pedestrianPath;
  const total = Math.min(count ?? layout.def.pedestrians, Math.max(0, path.length - 1));

  const walkers = useMemo<Walker[]>(() => {
    const coats = layout.def.palette.awnings;
    return Array.from({ length: total }, (_, index) => ({
      // Spread them evenly round the pavements, deterministically.
      step: Math.floor((index * path.length) / Math.max(1, total)),
      along: 0,
      colour: coats[index % coats.length] ?? layout.def.palette.trim,
    }));
  }, [layout, path.length, total]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    const colour = new Color();
    walkers.forEach((walker, index) => {
      mesh.setColorAt(index, colour.set(walker.colour));
    });
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  }, [walkers]);

  useFrame((_, delta) => {
    const mesh = ref.current;
    if (mesh === null || path.length < 2) return;
    const matrix = new Matrix4();
    const position = new Vector3();
    const scale = new Vector3(1, 1, 1);
    const rotation = new Quaternion();
    const up = new Vector3(0, 1, 0);

    walkers.forEach((walker, index) => {
      const from = path[walker.step % path.length];
      const to = path[(walker.step + 1) % path.length];
      if (from === undefined || to === undefined) return;
      const legLength = Math.max(0.01, Math.hypot(to.x - from.x, to.z - from.z));
      walker.along += (PACE * delta) / legLength;
      while (walker.along >= 1) {
        walker.along -= 1;
        walker.step = (walker.step + 1) % path.length;
      }
      const x = from.x + (to.x - from.x) * walker.along;
      const z = from.z + (to.z - from.z) * walker.along;
      position.set(x, 0.62, z);
      rotation.setFromAxisAngle(up, Math.atan2(to.x - from.x, to.z - from.z));
      matrix.compose(position, rotation, scale);
      mesh.setMatrixAt(index, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (total === 0) return null;

  return <instancedMesh ref={ref} key={total} args={[BODY, COAT, total]} frustumCulled={false} />;
}
