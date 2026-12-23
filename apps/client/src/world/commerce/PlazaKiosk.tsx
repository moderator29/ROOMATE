/**
 * The coffee kiosk on Glasswharf Plaza, round the solid pieces its data
 * stands on the ground (`PLAZA_KIOSK`): panelled cheeks and back, a counter
 * with a worktop, a shelf of cups, and a striped awning over whoever is
 * served. Its name hangs on the awning's front with the plaza's boards.
 */

import { useMemo } from 'react';
import { CylinderGeometry, SphereGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PLAZA_KIOSK as K } from '@roomate/content';
import { Indoors } from './Indoors.tsx';
import { mergedStripes } from './stripes.ts';
import { mergeTinted, type Tinted } from './tinted.ts';

const ROSE = '#a3465c';
const ROSE_DARK = '#7d3346';
const CREAM = '#f3e9d6';
const OAK = '#b58a5c';
const DARK = '#3a3f42';
const LIT = '#ffd9a0';

/** Cups on the shelf, some stacked: x along the shelf, and how many high. */
const CUPS: readonly (readonly [number, number])[] = [
  [-1.0, 3],
  [-0.78, 2],
  [-0.56, 3],
  [-0.1, 1],
  [0.12, 2],
  [0.75, 3],
  [0.97, 1],
];

/** The bulbs along the awning's front edge. */
const BULBS = [-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2];

const AWNING_TILT = 0.2;

export function PlazaKiosk({ night }: { readonly night: boolean }): React.JSX.Element {
  const half = K.depth / 2;
  const reach = K.awning + K.depth * 0.42;
  const cups = useMemo(
    () =>
      mergeTinted(
        CUPS.flatMap(([x, high]) =>
          Array.from({ length: high }, (_, i): Tinted => [
            new CylinderGeometry(0.05, 0.038, 0.1, 10).translate(x, 1.49 + i * 0.075, 0.26 - half),
            i % 2 === 0 ? CREAM : '#ffffff',
          ]),
        ),
      ),
    [half],
  );
  const bulbs = useMemo(
    () =>
      mergeGeometries(
        BULBS.map((x) =>
          new SphereGeometry(0.045, 8, 6).translate(x, 2.36, half + K.awning - 0.06),
        ),
      ),
    [half],
  );
  const stripes = useMemo(() => mergedStripes(K.width + 0.3, reach, 9, ROSE, CREAM), [reach]);
  return (
    /* Turned so its own +z is the counter's side: east. */
    <group position={[K.x, 0, K.z]} rotation={[0, Math.PI / 2, 0]}>
      {/* A stone plinth a hand high in front, so it stands on the slabs. */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[K.width + 0.1, 0.06, K.depth + 0.1]} />
        <meshStandardMaterial color="#b9b2a5" roughness={0.9} />
      </mesh>
      <mesh position={[0, K.height / 2, -half + K.wall / 2]} castShadow receiveShadow>
        <boxGeometry args={[K.width, K.height, K.wall]} />
        <meshStandardMaterial color={ROSE_DARK} roughness={0.7} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (K.width / 2 - K.wall / 2), 0, 0]}>
          <mesh position={[0, K.height / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[K.wall, K.height, K.depth]} />
            <meshStandardMaterial color={ROSE} roughness={0.65} />
          </mesh>
          {/* A raised panel on the outside, and a cream band at the counter's height. */}
          <mesh position={[side * (K.wall / 2 + 0.012), 1.5, 0]}>
            <boxGeometry args={[0.03, 1.15, K.depth - 0.4]} />
            <meshStandardMaterial color={ROSE_DARK} roughness={0.7} />
          </mesh>
          <mesh position={[side * (K.wall / 2 + 0.012), K.counter.height, 0]}>
            <boxGeometry args={[0.035, 0.07, K.depth]} />
            <meshStandardMaterial color={CREAM} roughness={0.6} />
          </mesh>
        </group>
      ))}
      {/* The flat roof, and the lamp under it. */}
      <mesh position={[0, K.height + 0.04, 0]} castShadow>
        <boxGeometry args={[K.width + 0.12, 0.1, K.depth + 0.12]} />
        <meshStandardMaterial color={DARK} roughness={0.6} />
      </mesh>
      <mesh position={[0, K.height - 0.03, 0.1]} userData-roomateNoSnow>
        <boxGeometry args={[K.width - 0.7, 0.035, 0.1]} />
        {night ? (
          <meshBasicMaterial color={LIT} toneMapped={false} />
        ) : (
          <meshStandardMaterial color="#fff3dc" emissive={LIT} emissiveIntensity={0.35} />
        )}
      </mesh>
      {/* What the lamp does to the inside after dark: a warm back wall and sides, and bulbs along the awning. */}
      {night ? (
        <>
          <mesh position={[0, 1.6, -half + K.wall + 0.012]}>
            <planeGeometry args={[K.width - K.wall * 2, 1.8]} />
            <meshBasicMaterial color="#c9824a" />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position={[side * (K.width / 2 - K.wall - 0.012), 1.65, -0.1]}
              rotation={[0, -side * (Math.PI / 2), 0]}
            >
              <planeGeometry args={[K.depth - 0.4, 1.7]} />
              <meshBasicMaterial color="#b3603f" />
            </mesh>
          ))}
        </>
      ) : null}
      <mesh geometry={bulbs} userData-roomateNoSnow>
        {night ? (
          <meshBasicMaterial color="#ffe2ad" toneMapped={false} />
        ) : (
          <meshStandardMaterial color="#f7ead2" roughness={0.3} />
        )}
      </mesh>
      <Indoors>
        {/* The counter: panelled front, an oak top proud of it. */}
        <mesh
          position={[0, K.counter.height / 2, half - K.counter.depth / 2]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[K.width - 0.24, K.counter.height, K.counter.depth]} />
          <meshStandardMaterial color={CREAM} roughness={0.7} />
        </mesh>
        {[-0.84, 0, 0.84].map((x) => (
          <mesh key={x} position={[x, K.counter.height / 2, half + 0.012]}>
            <boxGeometry args={[0.72, K.counter.height - 0.24, 0.025]} />
            <meshStandardMaterial color={ROSE} roughness={0.65} />
          </mesh>
        ))}
        <mesh position={[0, K.counter.height, half - K.counter.depth / 2 + 0.03]} castShadow>
          <boxGeometry args={[K.width - 0.2, 0.05, K.counter.depth + 0.12]} />
          <meshStandardMaterial color={OAK} roughness={0.5} />
        </mesh>
        {/* The shelf on the back wall, with its cups. */}
        <mesh position={[0, 1.42, -half + 0.26]}>
          <boxGeometry args={[K.width - 0.5, 0.04, 0.26]} />
          <meshStandardMaterial color={OAK} roughness={0.5} />
        </mesh>
        <mesh geometry={cups}>
          <meshStandardMaterial vertexColors roughness={0.5} />
        </mesh>
      </Indoors>
      {/* The striped awning, from the roof's middle out over the counter, and its hanging front. */}
      <group position={[0, K.height + 0.12, half - K.depth * 0.42]} rotation={[AWNING_TILT, 0, 0]}>
        <mesh geometry={stripes} castShadow>
          <meshStandardMaterial vertexColors roughness={0.85} />
        </mesh>
      </group>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * (K.width / 2 - 0.02), 2.12, half + K.awning / 2]}
          rotation={[0.75, 0, 0]}
        >
          <cylinderGeometry args={[0.018, 0.018, 1.05, 8]} />
          <meshStandardMaterial color={DARK} metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}
