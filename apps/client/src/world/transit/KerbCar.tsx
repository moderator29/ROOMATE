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
import type { Group } from 'three';
import { PALETTE, vehicleKind, type VehicleKindId } from '@roomate/content';
import { PauseWhenHidden } from '../../perf/PauseWhenHidden.tsx';
import { VehicleFleetMesh, useFleetHandle } from '../vehicle/VehicleFleet.tsx';
import { paintSkyAt } from '../vehicle/paintSky.ts';
import { useGameStore } from '../../game/store.ts';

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
  const fleetMeshes = useFleetHandle();
  /* One render when the lamps come on, and not one a minute. */
  const sky = useGameStore((s) => paintSkyAt(s.clock.minuteOfDay / 60));
  const spin = useRef(0);
  const clock = useRef(0);

  useFrame((_, delta) => {
    clock.current += delta;
    const t = Math.min(1, Math.max(0, progressRef.current));
    /* Eases to a stop: a vehicle that arrives at full speed has not arrived. */
    const eased = 1 - (1 - t) * (1 - t);
    const kind = vehicleKind(kindId);
    /* The wheels turn with the ground it covers, and stop when it stops. */
    const speed = (1 - eased) * 2 * APPROACH_M * delta;
    spin.current = (spin.current + speed / kind.wheelRadius) % (Math.PI * 2);
    fleetMeshes.current?.write(
      /* It pulls in as it slows: out in the lane at first, at the kerb by
         the time it stops, which is what arriving looks like. */
      [
        {
          x: -1.5 * eased,
          z: -APPROACH_M * (1 - eased),
          facing: 0,
          kindId,
          colour,
          spin: spin.current,
          /* Wheels turned into the kerb as it pulls in, straight once parked. */
          steer: -(1 - eased) * 0.3,
          lamps: {
            head: 0.25,
            tail: t < 1 ? 1 : 0.2,
            indicator: t < 1 ? 'right' : 'hazard',
            reverse: false,
          },
        },
      ],
      0,
      1,
      undefined,
      clock.current,
    );
  });

  return <VehicleFleetMesh capacity={1} handle={fleetMeshes} prepare={[kindId]} sky={sky} />;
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
      <PauseWhenHidden />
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
