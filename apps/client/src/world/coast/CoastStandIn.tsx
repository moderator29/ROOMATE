/**
 * The sea, the sky and the sun at Gull Point, until Lane 38's module lands.
 *
 * The seam, agreed through the Cloud D coordinator (14 December): Lane 38
 * ships `apps/client/src/world/sea/SeaSky.tsx` exporting `SeaSky` with
 * `SeaSkyProps` below. It draws the sky, the sun and its light, the
 * environment, the fog, the sea, the beach and the island. This place finds
 * it with `import.meta.glob`, so neither lane edits the other's files: while
 * the file is missing, this simple stand-in draws a plain sky, a flat sea
 * and the same sun.
 */

import type { ComponentType } from 'react';
import { Environment, Lightformer, Sky } from '@react-three/drei';
import { Vector3 } from 'three';

export interface SeaSkyProps {
  readonly minuteOfDay: number;
  /** The seawall's face: the sea begins at `z` and runs away from the land. */
  readonly shore: { readonly z: number; readonly fromX: number; readonly toX: number };
  /** Which way the sea lies along z from the shore line. */
  readonly seaFacing: -1 | 1;
}

const found = import.meta.glob<{ SeaSky?: ComponentType<SeaSkyProps> }>('../sea/SeaSky.tsx', {
  eager: true,
});

/** Lane 38's sea and sky, when its module is in the tree. */
export const LANE38_SEA_SKY: ComponentType<SeaSkyProps> | null =
  Object.values(found)[0]?.SeaSky ?? null;

/** Day runs 06:00 to 19:30 here; the sun rises over the land and sets over the sea, a touch to +x. */
export function sunDirection(minuteOfDay: number): Vector3 {
  const t = Math.min(1, Math.max(0, (minuteOfDay - 360) / 810));
  const elevation = Math.sin(Math.PI * t) * 1.05 - 0.04;
  const azimuth = Math.PI + t * (Math.PI - 1.32);
  const flat = Math.cos(elevation);
  return new Vector3(Math.cos(azimuth) * flat, Math.sin(elevation), Math.sin(azimuth) * flat);
}

export function isNight(minuteOfDay: number): boolean {
  return minuteOfDay >= 19 * 60 + 40 || minuteOfDay < 5 * 60 + 40;
}

/** Golden hour: the sun within about 12 degrees of the horizon. */
function warmth(minuteOfDay: number): number {
  const up = sunDirection(minuteOfDay).y;
  return Math.max(0, Math.min(1, 1 - up / 0.22));
}

export function CoastStandIn({ minuteOfDay, shore }: SeaSkyProps): React.JSX.Element {
  const night = isNight(minuteOfDay);
  const sun = sunDirection(minuteOfDay);
  const warm = warmth(minuteOfDay);
  const sunAt = sun.clone().multiplyScalar(400);
  const sunColour = night ? '#9fb4e0' : warm > 0.5 ? '#ffc58a' : '#fff1dc';
  return (
    <>
      <color attach="background" args={[night ? '#0b1322' : '#a9c6de']} />
      <fog attach="fog" args={[night ? '#0e1626' : warm > 0.5 ? '#e7cfb4' : '#cfdce6', 120, 900]} />
      {!night && (
        <Sky
          distance={4500}
          sunPosition={[sunAt.x, sunAt.y, sunAt.z]}
          turbidity={warm > 0.5 ? 7 : 5}
          rayleigh={warm > 0.5 ? 2.2 : 1.2}
          mieCoefficient={0.005}
          mieDirectionalG={0.86}
        />
      )}
      <hemisphereLight
        args={[night ? '#2a3a5a' : '#d6e6f2', night ? '#16140f' : '#b5a48e', night ? 0.3 : 0.8]}
      />
      <directionalLight
        position={night ? [60, 90, -80] : [sunAt.x, Math.max(sunAt.y, 18), sunAt.z]}
        intensity={night ? 0.22 : 2.4 - warm * 0.6}
        color={sunColour}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
        shadow-camera-near={10}
        shadow-camera-far={900}
      />
      <Environment resolution={128} frames={1}>
        <Lightformer
          intensity={night ? 0.2 : 1.6}
          position={[0, 40, 0]}
          rotation-x={Math.PI / 2}
          scale={[90, 90, 1]}
          color={night ? '#33476b' : '#ffffff'}
        />
        <Lightformer
          intensity={night ? 0.1 : 2.2}
          position={[sun.x * 60, 6, sun.z * 60]}
          scale={[60, 10, 1]}
          color={night ? '#4a5a80' : sunColour}
        />
      </Environment>
      {/* The flat stand-in sea, a metre and a half below the promenade. */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[(shore.fromX + shore.toX) / 2, -1.5, shore.z - 1500]}
        receiveShadow
      >
        <planeGeometry args={[6000, 3000]} />
        <meshStandardMaterial
          color={night ? '#0b1a2c' : '#2f5d7c'}
          roughness={0.12}
          metalness={0.3}
        />
      </mesh>
    </>
  );
}
