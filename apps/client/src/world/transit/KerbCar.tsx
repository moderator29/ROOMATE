/**
 * The vehicle you are waiting for, pulling in at the kerb.
 *
 * A small scene, not a picture: the same body the street's traffic is drawn
 * from, on a piece of road, coming up the street as the wait counts down and
 * standing at the kerb once it is here. Waiting without seeing anything
 * arrive is dead time, and this is the cheapest honest cure for it — one
 * ground plane, one kerb and six boxes.
 */

import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import type { InstancedMesh } from 'three';
import { PALETTE, type VehicleKindId } from '@roomate/content';
import {
  VEHICLE_GEOMETRY,
  VEHICLE_MATERIAL,
  WHEELS_PER_VEHICLE,
  WHEEL_MATERIAL,
  writeFleet,
} from './fleet.ts';

export interface KerbCarProps {
  readonly kindId: VehicleKindId;
  readonly colour: string;
  /** 0 when it sets off, 1 when it is at the kerb. Read every frame. */
  readonly progressRef: { readonly current: number };
  readonly testId?: string;
}

/** How far up the street it starts, in metres. It comes towards the camera. */
const APPROACH_M = 22;

function Arriving({ kindId, colour, progressRef }: KerbCarProps): React.JSX.Element {
  const body = useRef<InstancedMesh>(null);
  const cabin = useRef<InstancedMesh>(null);
  const wheel = useRef<InstancedMesh>(null);

  useFrame(() => {
    const t = Math.min(1, Math.max(0, progressRef.current));
    /* Eases to a stop: a vehicle that arrives at full speed has not arrived. */
    const eased = 1 - (1 - t) * (1 - t);
    writeFleet(
      { body: body.current, cabin: cabin.current, wheel: wheel.current },
      /* It pulls in as it slows: out in the lane at first, at the kerb by
         the time it stops, which is what arriving looks like. */
      [{ x: -1.5 * eased, z: -APPROACH_M * (1 - eased), facing: 0, kindId, colour }],
      1,
    );
  });

  return (
    <group>
      <instancedMesh
        ref={body}
        args={[VEHICLE_GEOMETRY, VEHICLE_MATERIAL, 1]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={cabin}
        args={[VEHICLE_GEOMETRY, VEHICLE_MATERIAL, 1]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={wheel}
        args={[VEHICLE_GEOMETRY, WHEEL_MATERIAL, WHEELS_PER_VEHICLE]}
        frustumCulled={false}
      />
    </group>
  );
}

export function KerbCar({ kindId, colour, progressRef, testId }: KerbCarProps): React.JSX.Element {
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
      <Arriving kindId={kindId} colour={colour} progressRef={progressRef} />
    </Canvas>
  );
}
