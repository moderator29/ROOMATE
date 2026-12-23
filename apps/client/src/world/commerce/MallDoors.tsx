/**
 * The mall's own doors on the plaza: a framed glass front with a revolving
 * drum, and the lobby behind it with the escalator that goes up to Forkyard,
 * so the way up is seen from outside before it is read. Its name stands on
 * the canopy with the plaza's boards (`ROOM_LIFE`).
 */

import { useMemo } from 'react';
import { GLASSWHARF_DOORS } from '@roomate/content';
import { Pane } from './Pane.tsx';

const W = GLASSWHARF_DOORS.width - 0.2;
/** The lobby: from the podium's back wall to the glass, and up to the gallery slab. */
const BACK_Z = 0.35;
const FRONT_Z = 5.02;
const DEEP = FRONT_Z - BACK_Z;
const HIGH = 4.3;
const METAL = '#2f3438';
const STEEL = '#c3c8cd';
const STONE = '#d8d0c2';
const LIT = '#ffd9a0';

/** The escalator: from just inside the glass on the left up to the right, along the back. */
const RISE = { fromX: -1.7, toX: 1.9, z: 1.35, width: 1.1, high: 3.4, steps: 13 } as const;
const RUN = RISE.toX - RISE.fromX;
const SLOPE = Math.atan2(RISE.high, RUN);
const LONG = Math.hypot(RUN, RISE.high);

function Escalator(): React.JSX.Element {
  const steps = useMemo(
    () =>
      Array.from({ length: RISE.steps }, (_, i) => ({
        x: RISE.fromX + ((i + 0.5) / RISE.steps) * RUN,
        y: ((i + 0.5) / RISE.steps) * RISE.high,
      })),
    [],
  );
  const middle = [(RISE.fromX + RISE.toX) / 2, RISE.high / 2] as const;
  return (
    <group position={[0, 0, RISE.z]}>
      {steps.map(({ x, y }, i) => (
        <mesh key={i} position={[x, y, 0]}>
          <boxGeometry args={[RUN / RISE.steps + 0.02, RISE.high / RISE.steps, RISE.width - 0.2]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#5a6167' : '#6b7278'}
            metalness={0.4}
            roughness={0.5}
          />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[middle[0], middle[1], side * (RISE.width / 2 - 0.05)]}
          rotation={[0, 0, SLOPE]}
        >
          <mesh position={[0, -0.12, 0]}>
            <boxGeometry args={[LONG, 0.34, 0.08]} />
            <meshStandardMaterial color={STEEL} metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.32, 0]}>
            <boxGeometry args={[LONG, 0.56, 0.02]} />
            <Pane />
          </mesh>
          <mesh position={[0, 0.62, 0]}>
            <boxGeometry args={[LONG + 0.1, 0.06, 0.09]} />
            <meshStandardMaterial color="#23272a" roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function MallDoors({ night }: { readonly night: boolean }): React.JSX.Element {
  const x = GLASSWHARF_DOORS.from + GLASSWHARF_DOORS.width / 2;
  const middle = (BACK_Z + FRONT_Z) / 2;
  /** The lobby's own light: brighter against the street after dark. */
  const glow = night ? 0.55 : 0.18;
  return (
    <group position={[x, 0, 0]}>
      {/* The lobby: floor, back, two sides and a ceiling with a line of light. */}
      <mesh position={[0, 0.02, middle]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[W, DEEP]} />
        <meshStandardMaterial
          color="#a99f90"
          roughness={0.45}
          emissive={LIT}
          emissiveIntensity={glow * 0.4}
        />
      </mesh>
      <mesh position={[0, HIGH / 2, BACK_Z]}>
        <planeGeometry args={[W, HIGH]} />
        <meshStandardMaterial
          color="#2c3a33"
          roughness={0.8}
          emissive={LIT}
          emissiveIntensity={glow * 0.25}
        />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (W / 2), HIGH / 2, middle]}>
          <boxGeometry args={[0.12, HIGH, DEEP]} />
          <meshStandardMaterial
            color={STONE}
            roughness={0.8}
            emissive={LIT}
            emissiveIntensity={glow * 0.5}
          />
        </mesh>
      ))}
      <mesh position={[0, HIGH, middle]}>
        <boxGeometry args={[W, 0.1, DEEP]} />
        <meshStandardMaterial
          color={STONE}
          roughness={0.8}
          emissive={LIT}
          emissiveIntensity={glow}
        />
      </mesh>
      {[1.6, 3.2].map((z) => (
        <mesh key={z} position={[0, HIGH - 0.07, z]}>
          <boxGeometry args={[W - 1.2, 0.03, 0.12]} />
          <meshBasicMaterial color="#fff0d4" toneMapped={false} />
        </mesh>
      ))}
      <Escalator />
      {/* The glass front: panes between dark frames, the drum in the middle. */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (W / 4 + 0.6), 1.65, FRONT_Z]}>
          <boxGeometry args={[W / 2 - 1.2, 3.3, 0.03]} />
          <Pane />
        </mesh>
      ))}
      {[-W / 2 + 0.06, -1.2, 1.2, W / 2 - 0.06].map((at) => (
        <mesh key={at} position={[at, 1.7, FRONT_Z]} castShadow>
          <boxGeometry args={[0.1, 3.4, 0.12]} />
          <meshStandardMaterial color={METAL} metalness={0.4} roughness={0.4} />
        </mesh>
      ))}
      {[0.08, 2.5, 3.4].map((y) => (
        <mesh key={y} position={[0, y, FRONT_Z]}>
          <boxGeometry args={[W, 0.1, 0.12]} />
          <meshStandardMaterial color={METAL} metalness={0.4} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 1.2, 5.2]}>
        <cylinderGeometry args={[1.1, 1.1, 2.4, 24, 1, true]} />
        <Pane />
      </mesh>
      {[0, Math.PI / 2].map((turn) => (
        <mesh key={turn} position={[0, 1.2, 5.2]} rotation={[0, turn + 0.5, 0]}>
          <boxGeometry args={[2.1, 2.3, 0.03]} />
          <Pane />
        </mesh>
      ))}
      {[0.03, 2.45].map((y) => (
        <mesh key={y} position={[0, y, 5.2]}>
          <cylinderGeometry args={[1.15, 1.15, y < 1 ? 0.05 : 0.12, 28]} />
          <meshStandardMaterial color={y < 1 ? '#6d7479' : STEEL} metalness={0.6} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0, 1.2, 5.2]}>
        <cylinderGeometry args={[0.04, 0.04, 2.4, 10]} />
        <meshStandardMaterial color={METAL} metalness={0.5} roughness={0.4} />
      </mesh>
      {/* The canopy over the doors, and the back of the sign that stands on it. */}
      <mesh position={[0, 3.55, 5.6]} castShadow>
        <boxGeometry args={[GLASSWHARF_DOORS.width, 0.16, 1.6]} />
        <meshStandardMaterial color={METAL} metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[0, 4.1, 6.36]}>
        <boxGeometry args={[3.72, 1.0, 0.1]} />
        <meshStandardMaterial color={METAL} metalness={0.4} roughness={0.4} />
      </mesh>
    </group>
  );
}
