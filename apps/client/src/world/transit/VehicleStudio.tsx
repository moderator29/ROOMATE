/**
 * One vehicle on a turntable, for looking at it properly.
 *
 * A developer tool, not a screen in the game. The founder's note is that a
 * vehicle must hold up "from multiple angles, not just from one carefully
 * selected camera angle", and the only way to know that is to stand in
 * front of one, behind it, beside it and down at a wheel. Those are the
 * five views here, and `tests/e2e/vehicle-shots.spec.ts` photographs all
 * of them so the next change to the fleet can be compared rather than
 * argued about.
 *
 * `?show=vehicle&kind=runabout&angle=front&colour=%23c86f52`
 */

import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { NeutralToneMapping } from 'three';
import { LIGHTING, VEHICLE_SHAPE, vehicleKind, type VehicleKindId } from '@roomate/content';
import { VehicleFleetMesh, useFleetHandle } from '../vehicle/VehicleFleet.tsx';

export type StudioAngle = 'front' | 'side' | 'rear' | 'quarter' | 'wheel';

export const STUDIO_ANGLES: readonly StudioAngle[] = ['front', 'side', 'rear', 'quarter', 'wheel'];

export function isStudioAngle(value: string | null): value is StudioAngle {
  return STUDIO_ANGLES.some((angle) => angle === value);
}

/**
 * Where to stand for each view, in body lengths and body widths, so a
 * coach and a runabout are framed the same way.
 */
const VIEWS: Readonly<
  Record<StudioAngle, { readonly along: number; readonly across: number; readonly up: number }>
> = {
  front: { along: 1.35, across: 0.05, up: 0.45 },
  side: { along: 0.02, across: 1.9, up: 0.5 },
  rear: { along: -1.35, across: -0.05, up: 0.45 },
  quarter: { along: 0.95, across: 1.15, up: 0.75 },
  /* Down at the front wheel, close enough that a tyre has to be a tyre. */
  wheel: { along: 0.3, across: 0.42, up: 0.1 },
};

function Showpiece({
  kindId,
  colour,
  turning,
}: {
  readonly kindId: VehicleKindId;
  readonly colour: string;
  readonly turning: boolean;
}): React.JSX.Element {
  const handle = useFleetHandle();
  const spin = useRef(0);
  useFrame((_, delta) => {
    if (turning) spin.current = (spin.current + delta * 2) % (Math.PI * 2);
    handle.current?.write(
      [
        {
          x: 0,
          z: 0,
          facing: 0,
          kindId,
          colour,
          spin: spin.current,
          /* Over on the lock, so the steer is a fact in the picture. */
          steer: VEHICLE_SHAPE.steerMax * 0.8,
          lamps: { head: 0.3, tail: 0.25, indicator: 'none', reverse: false },
        },
      ],
      0,
      1,
    );
  });
  return <VehicleFleetMesh capacity={1} handle={handle} prepare={[kindId]} sky="day" />;
}

export interface VehicleStudioProps {
  readonly kindId: VehicleKindId;
  readonly colour: string;
  readonly angle: StudioAngle;
  /** Off for a screenshot, so two runs of the same spec match. */
  readonly turning?: boolean;
}

export function VehicleStudio({
  kindId,
  colour,
  angle,
  turning = false,
}: VehicleStudioProps): React.JSX.Element {
  const kind = vehicleKind(kindId);
  const view = VIEWS[angle];
  /* A bicycle is half a metre wide, so framing off the width alone puts
     the lens inside it. The span is the biggest the vehicle gets. */
  const span = Math.max(kind.length, kind.width * 2.4, (kind.height + kind.cabinHeight) * 2.6);
  const position: [number, number, number] = [
    view.across * span * 0.68,
    Math.max(0.22, view.up * span),
    view.along * span,
  ];
  const lookAt: [number, number, number] =
    angle === 'wheel'
      ? [kind.width * 0.44, kind.wheelRadius, kind.length * kind.axleAlong]
      : [0, kind.wheelRadius + kind.height * 0.6, 0];

  return (
    <Canvas
      dpr={[1, 2]}
      shadows={false}
      gl={{
        antialias: true,
        toneMapping: NeutralToneMapping,
        toneMappingExposure: LIGHTING.exposure,
      }}
      camera={{ fov: angle === 'wheel' ? 34 : 40, near: 0.1, far: 60, position }}
      onCreated={({ camera }) => camera.lookAt(...lookAt)}
      data-testid="vehicle-studio"
    >
      <ambientLight intensity={1.35} />
      <directionalLight position={[5, 8, 6]} intensity={1.7} />
      <directionalLight position={[-6, 4, -5]} intensity={0.55} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#8b8c8e" roughness={0.55} metalness={0} />
      </mesh>
      <Showpiece kindId={kindId} colour={colour} turning={turning} />
    </Canvas>
  );
}
