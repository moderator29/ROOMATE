/**
 * The mall's own doors on the plaza: a framed glass front with a revolving
 * drum, and the lobby behind it with the escalator that goes up to Forkyard,
 * so the way up is seen from outside before it is read. Its name stands on
 * the canopy with the plaza's boards (`ROOM_LIFE`).
 */

import { useMemo } from 'react';
import { AdditiveBlending } from 'three';
import { GLASSWHARF_DOORS } from '@roomate/content';
import { Indoors } from './Indoors.tsx';
import { Pane } from './Pane.tsx';
import { boxAt, mergeTinted } from './tinted.ts';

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

/** The lobby plant's leaves: which way each leans, how far, and how long it is. */
const LEAVES = [
  [0, 0.1, 1.25],
  [0.9, 0.42, 1.0],
  [2.1, 0.36, 1.1],
  [3.2, 0.46, 0.95],
  [4.3, 0.34, 1.12],
  [5.4, 0.44, 0.98],
] as const;

/** The escalator: from just inside the glass on the left up to the right, along the back. */
const RISE = { fromX: -1.7, toX: 1.9, z: 1.35, width: 1.1, high: 3.4, steps: 13 } as const;
const RUN = RISE.toX - RISE.fromX;
const SLOPE = Math.atan2(RISE.high, RUN);
const LONG = Math.hypot(RUN, RISE.high);

function Escalator(): React.JSX.Element {
  const steps = useMemo(() => {
    const [wide, high] = [RUN / RISE.steps, RISE.high / RISE.steps];
    return mergeTinted(
      Array.from({ length: RISE.steps }, (_, i) => [
        boxAt(
          [wide + 0.02, high, RISE.width - 0.2],
          [RISE.fromX + (i + 0.5) * wide, (i + 0.5) * high, 0],
        ),
        i % 2 === 0 ? '#5a6167' : '#6b7278',
      ]),
    );
  }, []);
  const middle = [(RISE.fromX + RISE.toX) / 2, RISE.high / 2] as const;
  return (
    <group position={[0, 0, RISE.z]}>
      <mesh geometry={steps}>
        <meshStandardMaterial vertexColors metalness={0.4} roughness={0.5} />
      </mesh>
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[middle[0], middle[1], side * (RISE.width / 2 - 0.05)]}
          rotation={[0, 0, SLOPE]}
        >
          {/* The solid side, the lit line along it, the glass, and the rubber rail on its steel. */}
          <mesh position={[0, -0.16, 0]}>
            <boxGeometry args={[LONG, 0.5, 0.1]} />
            <meshStandardMaterial color={STEEL} metalness={0.45} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.075, side * 0.03]}>
            <boxGeometry args={[LONG - 0.1, 0.035, 0.07]} />
            <meshBasicMaterial color="#ffe7bd" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.32, 0]}>
            <boxGeometry args={[LONG, 0.56, 0.02]} />
            <Pane />
          </mesh>
          <mesh position={[0, 0.6, 0]}>
            <boxGeometry args={[LONG + 0.06, 0.05, 0.07]} />
            <meshStandardMaterial color={STEEL} metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.655, 0]}>
            <boxGeometry args={[LONG + 0.16, 0.07, 0.13]} />
            <meshStandardMaterial color="#1b1e20" roughness={0.6} />
          </mesh>
          {/* Where the rail turns down into the side at each end. */}
          {[-1, 1].map((end) => (
            <mesh
              key={end}
              position={[end * (LONG / 2 + 0.06), 0.38, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry
                args={[0.31, 0.31, 0.12, 16, 1, false, end < 0 ? Math.PI : 0, Math.PI]}
              />
              <meshStandardMaterial color="#1b1e20" roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export function MallDoors({ night }: { readonly night: boolean }): React.JSX.Element {
  const x = GLASSWHARF_DOORS.from + GLASSWHARF_DOORS.width / 2;
  const middle = (BACK_Z + FRONT_Z) / 2;
  /** The lobby's own light: brighter against the street after dark. */
  const glow = night ? 1 : 0.3;
  return (
    <group position={[x, 0, 0]}>
      <Indoors>
        {/* The lobby: floor, back, two sides and a ceiling with a line of light. */}
        <mesh position={[0, 0.02, middle]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[W, DEEP]} />
          <meshStandardMaterial
            color="#a99f90"
            roughness={0.45}
            emissive={LIT}
            emissiveIntensity={glow * 0.5}
          />
        </mesh>
        <mesh position={[0, HIGH / 2, BACK_Z]}>
          <planeGeometry args={[W, HIGH]} />
          <meshStandardMaterial
            color="#26332d"
            roughness={0.8}
            emissive={LIT}
            emissiveIntensity={glow * 0.5}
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
        {/* A dark foot round the walls, and a tall plant in a pot either side. */}
        <mesh position={[0, 0.16, BACK_Z + 0.03]}>
          <boxGeometry args={[W, 0.3, 0.04]} />
          <meshStandardMaterial color="#3b443f" roughness={0.6} />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * (W / 2 - 0.5), 0, FRONT_Z - 0.75]}>
            <mesh position={[0, 0.27, 0]}>
              <cylinderGeometry args={[0.25, 0.18, 0.54, 14]} />
              <meshStandardMaterial color="#b46a45" roughness={0.7} />
            </mesh>
            {LEAVES.map(([turn, lean, high]) => (
              <mesh
                key={turn}
                position={[
                  Math.sin(turn) * lean * 0.5,
                  0.5 + high / 2,
                  Math.cos(turn) * lean * 0.5,
                ]}
                rotation={[Math.cos(turn) * lean, 0, -Math.sin(turn) * lean]}
              >
                <coneGeometry args={[0.09, high, 4]} />
                <meshStandardMaterial color="#3f6b45" roughness={0.6} />
              </mesh>
            ))}
          </group>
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
            <meshStandardMaterial
              color={y < 1 ? '#6d7479' : STEEL}
              metalness={0.6}
              roughness={0.3}
            />
          </mesh>
        ))}
        <mesh position={[0, 1.2, 5.2]}>
          <cylinderGeometry args={[0.04, 0.04, 2.4, 10]} />
          <meshStandardMaterial color={METAL} metalness={0.5} roughness={0.4} />
        </mesh>
      </Indoors>
      {/* The canopy over the doors, and the back of the sign that stands on it. */}
      <mesh position={[0, 3.55, 5.6]} castShadow>
        <boxGeometry args={[GLASSWHARF_DOORS.width, 0.16, 1.6]} />
        <meshStandardMaterial color={METAL} metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[0, 4.1, 6.36]}>
        <boxGeometry args={[3.86, 1.14, 0.1]} />
        <meshStandardMaterial color={METAL} metalness={0.4} roughness={0.4} />
      </mesh>
      {/* The frame of light round it, and what it throws on the words after dark. */}
      {[-0.51, 0.51].map((y) => (
        <mesh key={y} position={[0, 4.1 + y, 6.43]} userData-roomateNoSnow>
          <boxGeometry args={[3.8, 0.055, 0.06]} />
          <meshBasicMaterial color={night ? '#ffd58f' : '#e9d3a8'} toneMapped={false} />
        </mesh>
      ))}
      {[-1.875, 1.875].map((at) => (
        <mesh key={at} position={[at, 4.1, 6.43]} userData-roomateNoSnow>
          <boxGeometry args={[0.055, 1.07, 0.06]} />
          <meshBasicMaterial color={night ? '#ffd58f' : '#e9d3a8'} toneMapped={false} />
        </mesh>
      ))}
      {night ? (
        <mesh position={[0, 4.1, 6.475]} renderOrder={3}>
          <planeGeometry args={[3.6, 0.92]} />
          <meshBasicMaterial
            color="#6b4d22"
            blending={AdditiveBlending}
            transparent
            depthWrite={false}
          />
        </mesh>
      ) : null}
    </group>
  );
}
