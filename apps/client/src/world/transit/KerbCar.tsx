/**
 * The vehicle you are waiting for, pulling in at the kerb.
 *
 * A small scene, not a picture: the same body the street's traffic is drawn
 * from, on a piece of road, coming up the street as the wait counts down and
 * standing at the kerb once it is here. Waiting without seeing anything
 * arrive is dead time, and this is the cheapest honest cure for it — one
 * ground plane, one kerb and eleven boxes.
 */

import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import type { Group, InstancedMesh } from 'three';
import { PALETTE, type VehicleKindId } from '@roomate/content';
import {
  CABIN_GEOMETRY,
  GLASS_MATERIAL,
  HULL_GEOMETRY,
  LAMPS_PER_VEHICLE,
  VEHICLE_GEOMETRY,
  VEHICLE_MATERIAL,
  WHEEL_GEOMETRY,
  WHEELS_PER_VEHICLE,
  WHEEL_MATERIAL,
  writeFleet,
} from './fleet.ts';

export interface KerbCarProps {
  readonly kindId: VehicleKindId;
  readonly colour: string;
  /** 0 when it sets off, 1 when it is at the kerb. Read every frame. */
  readonly progressRef: { readonly current: number };
  /** True once the player is inside: the road runs past instead of the car. */
  readonly travelling?: boolean;
  readonly testId?: string;
}

/** How far up the street it starts, in metres. It comes towards the camera. */
const APPROACH_M = 22;

/** How many road dashes run past, and how far apart they lie, in metres. */
const DASHES = 9;
const DASH_GAP_M = 4.5;
/** How fast the road runs past once the ride is under way, in metres a second. */
const TRAVEL_MPS = 11;

/** The road moving instead of the car: the cheapest honest picture of a ride. */
function Road({ travelling }: { readonly travelling: boolean }): React.JSX.Element {
  const dashes = useRef<Group>(null);
  useFrame((_, delta) => {
    const group = dashes.current;
    if (group === null) return;
    group.position.z = travelling ? (group.position.z + delta * TRAVEL_MPS) % DASH_GAP_M : 0;
  });
  return (
    <group ref={dashes}>
      {Array.from({ length: DASHES }, (_, index) => (
        <mesh
          key={index}
          position={[0.9, 0.04, -DASH_GAP_M * index + DASH_GAP_M]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.18, 2.2]} />
          <meshBasicMaterial color="#cfc9bb" />
        </mesh>
      ))}
    </group>
  );
}

function Arriving({ kindId, colour, progressRef }: KerbCarProps): React.JSX.Element {
  const hull = useRef<InstancedMesh>(null);
  const cabin = useRef<InstancedMesh>(null);
  const glass = useRef<InstancedMesh>(null);
  const wheel = useRef<InstancedMesh>(null);
  const lamp = useRef<InstancedMesh>(null);

  useFrame(() => {
    const t = Math.min(1, Math.max(0, progressRef.current));
    /* Eases to a stop: a vehicle that arrives at full speed has not arrived. */
    const eased = 1 - (1 - t) * (1 - t);
    writeFleet(
      {
        hull: hull.current,
        cabin: cabin.current,
        glass: glass.current,
        wheel: wheel.current,
        lamp: lamp.current,
      },
      /* It pulls in as it slows: out in the lane at first, at the kerb by
         the time it stops, which is what arriving looks like. */
      [{ x: -1.5 * eased, z: -APPROACH_M * (1 - eased), facing: 0, kindId, colour }],
      0,
      1,
    );
  });

  return (
    <group>
      <instancedMesh
        ref={hull}
        args={[HULL_GEOMETRY, VEHICLE_MATERIAL, 1]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={cabin}
        args={[CABIN_GEOMETRY, VEHICLE_MATERIAL, 1]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={glass}
        args={[VEHICLE_GEOMETRY, GLASS_MATERIAL, 1]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={wheel}
        args={[WHEEL_GEOMETRY, WHEEL_MATERIAL, WHEELS_PER_VEHICLE]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={lamp}
        args={[VEHICLE_GEOMETRY, VEHICLE_MATERIAL, LAMPS_PER_VEHICLE]}
        frustumCulled={false}
      />
    </group>
  );
}

export function KerbCar({
  kindId,
  colour,
  progressRef,
  travelling = false,
  testId,
}: KerbCarProps): React.JSX.Element {
  return (
    <Canvas
      dpr={[1, 2]}
      shadows={false}
      gl={{ antialias: true }}
      camera={{ fov: 38, near: 0.5, far: 80, position: [4.6, 2.7, 6.4] }}
      onCreated={({ camera }) => {
        camera.lookAt(0, 0.7, 0.5);
      }}
      data-testid={testId}
    >
      <ambientLight intensity={1.5} />
      <directionalLight position={[6, 9, 4]} intensity={1.6} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[30, 40]} />
        <meshLambertMaterial color="#8d8a81" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3.6, 0.06, 0]}>
        <planeGeometry args={[4.4, 40]} />
        <meshLambertMaterial color={PALETTE.floorPale} />
      </mesh>
      <Road travelling={travelling} />
      <Arriving kindId={kindId} colour={colour} progressRef={progressRef} />
    </Canvas>
  );
}
