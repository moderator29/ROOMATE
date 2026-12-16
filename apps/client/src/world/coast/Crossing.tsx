/**
 * The level crossing's equipment, driven by `coastCrossingState`: two warning
 * posts (striped pole, crossbuck, twin red lamps with hoods and a black
 * backboard, a bell, the direction indicator and an emergency button), two
 * barrier machines whose striped arms lower across the road and rise again,
 * and the relay cabinets on their plinth beside the line.
 *
 * The lamps of a pair flash alternately; at night each post also throws a
 * small red light on the road, as the real ones do.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh, MeshStandardMaterial, PointLight, Texture } from 'three';
import { COAST_CROSSING, COAST_LAYOUT } from '@roomate/content';
import type { CrossingState } from '@roomate/sim';
import { tiledBoxGeometry } from './coastParts.tsx';
import { arrowTexture } from './coastSigns.ts';
import type { CoastMaterials } from './coastMaterials.ts';

const C = COAST_LAYOUT.crossing;
const ROAD_W = C.centreX - C.roadWidth / 2;
const ROAD_E = C.centreX + C.roadWidth / 2;

type Lamps = { current: (Mesh | null)[] };

/** One pair of lamps under a hood, on a black backboard, facing +z in the post's frame. */
function LampPair({
  y,
  materials: m,
  lamps,
  first,
}: {
  readonly y: number;
  readonly materials: CoastMaterials;
  readonly lamps: Lamps;
  readonly first: number;
}): React.JSX.Element {
  return (
    <group position={[0, y, 0]}>
      <mesh position={[0, 0, 0.06]} material={m.steelDark} castShadow>
        <boxGeometry args={[1.12, 0.46, 0.04]} />
      </mesh>
      {[-0.32, 0.32].map((x, i) => (
        <group key={x} position={[x, 0, 0.1]}>
          <mesh
            ref={(mesh) => {
              lamps.current[first + i] = mesh;
            }}
            userData={{ live: true }}
            rotation={[Math.PI / 2, 0, 0]}
            material={m.lampOff}
          >
            <cylinderGeometry args={[0.15, 0.15, 0.06, 24]} />
          </mesh>
          {/* The hood over the lens. */}
          <mesh position={[0, 0.1, 0.12]} rotation={[Math.PI / 2, 0, 0]} material={m.steelDark}>
            <cylinderGeometry args={[0.18, 0.18, 0.22, 16, 1, true, -Math.PI / 2, Math.PI]} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.01]} material={m.steelDark}>
            <torusGeometry args={[0.165, 0.025, 6, 20]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** The crossbuck: two striped boards crossed at right angles. */
function Crossbuck({
  y,
  materials: m,
}: {
  readonly y: number;
  readonly materials: CoastMaterials;
}): React.JSX.Element {
  const geometry = useMemo(() => tiledBoxGeometry(1.25, 0.24, 0.03, 0.5), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group position={[0, y, 0.08]}>
      {[Math.PI / 4, -Math.PI / 4].map((turn) => (
        <mesh
          key={turn}
          geometry={geometry}
          rotation={[0, 0, turn]}
          material={m.hazard}
          castShadow
        />
      ))}
    </group>
  );
}

interface PostProps {
  readonly at: readonly [number, number, number];
  /** Turn about y: 0 faces +z (inland traffic), PI faces -z. */
  readonly turn: number;
  readonly materials: CoastMaterials;
  readonly lamps: Lamps;
  readonly first: number;
  readonly arrow: { current: Mesh | null } | null;
  readonly arrowOff: Texture | null;
  readonly light: { current: PointLight | null } | null;
}

function Post({
  at,
  turn,
  materials: m,
  lamps,
  first,
  arrow,
  arrowOff,
  light,
}: PostProps): React.JSX.Element {
  const pole = useMemo(() => tiledBoxGeometry(0.16, 3.9, 0.16, 0.5), []);
  useEffect(() => () => pole.dispose(), [pole]);
  return (
    <group position={[at[0], at[1], at[2]]} rotation={[0, turn, 0]}>
      <mesh position={[0, 0.15, 0]} material={m.concrete} receiveShadow castShadow>
        <boxGeometry args={[0.6, 0.3, 0.6]} />
      </mesh>
      <mesh geometry={pole} position={[0, 0.3 + 1.95, 0]} material={m.hazard} castShadow />
      <Crossbuck y={3.95} materials={m} />
      <LampPair y={3.05} materials={m} lamps={lamps} first={first} />
      {/* The rear pair, for traffic from the other side. */}
      <group rotation={[0, Math.PI, 0]}>
        <LampPair y={3.05} materials={m} lamps={lamps} first={first + 2} />
      </group>
      {/* The bell. */}
      <mesh position={[0, 4.5, 0]} material={m.steelDark} castShadow>
        <sphereGeometry args={[0.13, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {arrow !== null && (
        <group position={[0, 2.35, 0.12]}>
          <mesh material={m.steelDark} castShadow>
            <boxGeometry args={[0.7, 0.38, 0.14]} />
          </mesh>
          <mesh ref={arrow} position={[0, 0, 0.075]} userData={{ live: true }}>
            <planeGeometry args={[0.62, 0.3]} />
            <meshStandardMaterial
              map={arrowOff}
              roughness={0.4}
              emissive="#ffb23a"
              emissiveIntensity={0}
            />
          </mesh>
        </group>
      )}
      {/* The emergency button box, with a red button. */}
      <group position={[0.16, 1.3, 0.1]}>
        <mesh material={m.cabinetYellow} castShadow>
          <boxGeometry args={[0.26, 0.34, 0.12]} />
        </mesh>
        <mesh position={[0, 0.03, 0.07]} rotation={[Math.PI / 2, 0, 0]} material={m.lampRed}>
          <cylinderGeometry args={[0.06, 0.06, 0.04, 16]} />
        </mesh>
      </group>
      {light !== null && (
        <pointLight
          ref={light}
          position={[0, 3.0, 0.6]}
          color="#ff2a1c"
          intensity={0}
          distance={14}
          decay={2}
        />
      )}
    </group>
  );
}

interface BarrierProps {
  readonly at: readonly [number, number, number];
  /** +1 the arm reaches toward +x, -1 toward -x. */
  readonly reach: 1 | -1;
  readonly length: number;
  readonly materials: CoastMaterials;
  readonly pivot: { current: Group | null };
}

function Barrier({ at, reach, length, materials: m, pivot }: BarrierProps): React.JSX.Element {
  const arm = useMemo(() => tiledBoxGeometry(length, 0.09, 0.09, 1, 0.09), [length]);
  useEffect(() => () => arm.dispose(), [arm]);
  return (
    <group position={[at[0], at[1], at[2]]} rotation={[0, reach === 1 ? 0 : Math.PI, 0]}>
      {/* The machine: a yellow housing with a hazard chevron, on a short stand. */}
      <mesh position={[0, 0.3, 0]} material={m.steelDark} castShadow>
        <cylinderGeometry args={[0.08, 0.1, 0.6, 10]} />
      </mesh>
      <mesh position={[0, 0.85, 0]} material={m.cabinetYellow} castShadow>
        <boxGeometry args={[0.62, 0.55, 0.46]} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0, 0.85, side * 0.235]} material={m.hazard}>
          <boxGeometry args={[0.5, 0.36, 0.01]} />
        </mesh>
      ))}
      <mesh position={[0, 1.15, 0]} material={m.cabinetYellow}>
        <boxGeometry args={[0.66, 0.05, 0.5]} />
      </mesh>
      {/* The arm turns about the pivot on the housing's face. */}
      <group ref={pivot} position={[0.32, 0.95, 0]} userData={{ live: true }}>
        <mesh geometry={arm} position={[length / 2, 0, 0]} material={m.arm} castShadow />
        <mesh position={[-0.35, 0, 0]} material={m.steelDark} castShadow>
          <boxGeometry args={[0.5, 0.16, 0.12]} />
        </mesh>
        {/* A small red lamp on the tip. */}
        <mesh position={[length - 0.1, 0.08, 0]} material={m.lampRed}>
          <sphereGeometry args={[0.05, 10, 8]} />
        </mesh>
      </group>
    </group>
  );
}

/** Relay cabinets on a concrete plinth beside the line. */
function Cabinets({ materials: m }: { readonly materials: CoastMaterials }): React.JSX.Element {
  return (
    <group position={[ROAD_E + 2.6, 0, 3.6]}>
      <mesh position={[0.6, 0.1, 0]} material={m.concrete} receiveShadow castShadow>
        <boxGeometry args={[2.6, 0.2, 1.0]} />
      </mesh>
      {[
        [0, 1.5, 0.75],
        [1.1, 1.1, 0.6],
      ].map(([x = 0, h = 1, w = 0.6]) => (
        <group key={x} position={[x, 0.2 + h / 2, 0]}>
          <mesh material={m.cabinet} castShadow receiveShadow>
            <boxGeometry args={[w, h, 0.7]} />
          </mesh>
          <mesh position={[0, h / 2 + 0.03, 0]} material={m.cabinet}>
            <boxGeometry args={[w + 0.08, 0.05, 0.78]} />
          </mesh>
          {/* Door seam and handle. */}
          <mesh position={[0, 0, 0.352]} material={m.steelDark}>
            <boxGeometry args={[0.012, h - 0.12, 0.005]} />
          </mesh>
          <mesh position={[w * 0.3, 0, 0.36]} material={m.steelDark}>
            <boxGeometry args={[0.03, 0.16, 0.03]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Crossing({
  materials: m,
  crossingRef,
  night,
}: {
  readonly materials: CoastMaterials;
  readonly crossingRef: { readonly current: CrossingState };
  readonly night: boolean;
}): React.JSX.Element {
  const lamps = useRef<(Mesh | null)[]>([]);
  const arrow = useRef<Mesh | null>(null);
  const pivotA = useRef<Group | null>(null);
  const pivotB = useRef<Group | null>(null);
  const lightA = useRef<PointLight | null>(null);
  const lightB = useRef<PointLight | null>(null);
  const arrows = useMemo(() => ({ off: arrowTexture(false), on: arrowTexture(true) }), []);
  useEffect(
    () => () => {
      arrows.off?.dispose();
      arrows.on?.dispose();
    },
    [arrows],
  );

  useFrame(() => {
    const s = crossingRef.current;
    const flash = Math.floor(s.warnedFor * COAST_CROSSING.flashHz * 2) % 2;
    lamps.current.forEach((lamp, i) => {
      if (lamp === null) return;
      lamp.material = s.warning && i % 2 === flash ? m.lampRed : m.lampOff;
    });
    const up = (1 - s.arms) * (Math.PI / 2 - 0.04);
    if (pivotA.current) pivotA.current.rotation.z = up;
    if (pivotB.current) pivotB.current.rotation.z = up;
    for (const light of [lightA.current, lightB.current]) {
      if (light) light.intensity = night && s.warning ? 9 : 0;
    }
    const a = arrow.current;
    if (a !== null) {
      const material = a.material as MeshStandardMaterial;
      const lit = s.warning && s.from !== 0;
      const map = lit ? arrows.on : arrows.off;
      if (material.map !== map) {
        material.map = map;
        material.needsUpdate = true;
      }
      material.emissiveMap = lit ? arrows.on : null;
      material.emissiveIntensity = lit ? 1.6 : 0;
      /* The arrow points where the tram comes from, as the post faces inland (+z, x to the right). */
      a.scale.x = s.from === -1 ? -1 : 1;
    }
  });

  const armLength = C.roadWidth + 0.2;
  return (
    <group>
      <Post
        at={[ROAD_W - 1.0, 0, 3.6]}
        turn={0}
        materials={m}
        lamps={lamps}
        first={0}
        arrow={arrow}
        arrowOff={arrows.off}
        light={lightA}
      />
      <Post
        at={[ROAD_E + 1.0, 0, -2.85]}
        turn={Math.PI}
        materials={m}
        lamps={lamps}
        first={4}
        arrow={null}
        arrowOff={null}
        light={lightB}
      />
      <Barrier
        at={[ROAD_W - 0.75, 0, 2.75]}
        reach={1}
        length={armLength}
        materials={m}
        pivot={pivotA}
      />
      <Barrier
        at={[ROAD_E + 0.75, 0, -2.75]}
        reach={-1}
        length={armLength}
        materials={m}
        pivot={pivotB}
      />
      <Cabinets materials={m} />
    </group>
  );
}
