/**
 * The snow day's ploughs: a blade on the nose and an amber beacon on the
 * roof of the pickups `isPlough` picks, read from the traffic's own fleet
 * every frame. Two instanced draws for the whole road.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BoxGeometry,
  CylinderGeometry,
  Euler,
  type InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { SNOW_PLOUGH } from '@roomate/content';
import type { DrawnVehicle } from '../vehicle/drawn.ts';
import { emptyPart, isPlough, placePlough, type PloughPart } from './ploughs.ts';

export interface PloughsProps {
  readonly fleetRef: { readonly current: readonly DrawnVehicle[] };
  readonly capacity: number;
}

export function Ploughs({ fleetRef, capacity }: PloughsProps): React.JSX.Element {
  const blades = useRef<InstancedMesh>(null);
  const beacons = useRef<InstancedMesh>(null);
  const parts = useMemo(
    () => ({
      blade: new BoxGeometry(1, 1, 1),
      bladeMaterial: new MeshStandardMaterial({
        color: SNOW_PLOUGH.blade.colour,
        roughness: 0.55,
        metalness: 0.2,
      }),
      beacon: new CylinderGeometry(1, 1, 1, 10),
      beaconMaterial: new MeshBasicMaterial({ color: SNOW_PLOUGH.beacon.colour }),
    }),
    [],
  );
  useEffect(
    () => () => {
      parts.blade.dispose();
      parts.bladeMaterial.dispose();
      parts.beacon.dispose();
      parts.beaconMaterial.dispose();
    },
    [parts],
  );
  const scratch = useMemo(
    () => ({
      blade: emptyPart(),
      beacon: emptyPart(),
      matrix: new Matrix4(),
      position: new Vector3(),
      rotation: new Quaternion(),
      euler: new Euler(),
      scale: new Vector3(),
    }),
    [],
  );

  useFrame((state) => {
    const bladeMesh = blades.current;
    const beaconMesh = beacons.current;
    if (bladeMesh === null || beaconMesh === null) return;
    const s = scratch;
    /* On for the first part of each beat: a flash, not a glow. */
    const lit = (state.clock.elapsedTime * SNOW_PLOUGH.beacon.hz) % 1 < 0.45;
    let count = 0;
    for (const vehicle of fleetRef.current) {
      if (count >= capacity) break;
      if (vehicle.sound === undefined || !isPlough(vehicle.sound.id, vehicle.kindId)) continue;
      placePlough(vehicle, s.blade, s.beacon);
      write(bladeMesh, count, s.blade, s);
      write(beaconMesh, count, s.beacon, s);
      count += 1;
    }
    bladeMesh.count = count;
    beaconMesh.count = count;
    bladeMesh.instanceMatrix.needsUpdate = true;
    beaconMesh.instanceMatrix.needsUpdate = true;
    beaconMesh.visible = lit;
  });

  return (
    <>
      <instancedMesh
        ref={blades}
        args={[parts.blade, parts.bladeMaterial, capacity]}
        frustumCulled={false}
        castShadow
        onUpdate={(mesh) => {
          mesh.count = 0;
        }}
      />
      <instancedMesh
        ref={beacons}
        args={[parts.beacon, parts.beaconMaterial, capacity]}
        frustumCulled={false}
        onUpdate={(mesh) => {
          mesh.count = 0;
        }}
      />
    </>
  );
}

function write(
  mesh: InstancedMesh,
  index: number,
  part: PloughPart,
  s: {
    matrix: Matrix4;
    position: Vector3;
    rotation: Quaternion;
    euler: Euler;
    scale: Vector3;
  },
): void {
  s.position.set(part.x, part.y, part.z);
  s.rotation.setFromEuler(s.euler.set(0, part.yaw, 0));
  s.scale.set(part.sx, part.sy, part.sz);
  s.matrix.compose(s.position, s.rotation, s.scale);
  mesh.setMatrixAt(index, s.matrix);
}
