/**
 * What makes the quay a working harbour rather than a slab: mooring lines
 * from every boat's bow to a cleat on the pontoon and from its quarter to
 * the finger, the fishing boats' lines to the mole's bollards, a rubbing
 * strake round the pontoons, a guard rail along the mole's seaward edge
 * and the pontoon's ends, crates, nets and pots stacked by the fishing
 * boats, the chandlery by the mole, and the puddles that fill in rain.
 */

import { useMemo } from 'react';
import { TorusGeometry, Vector3, type BufferGeometry } from 'three';
import { BOAT_SPECS, COAST_TOWN_SEA, HARBOUR } from '@roomate/content';
import { hash2 } from '../../districts/noise.ts';
import { halfBeamAt, sheerAt } from '../boats/hullGeometry.ts';
import type { HarbourMaterials } from './harbourMaterials.ts';
import type { Berth } from './harbourLayout.ts';

const A = HARBOUR.apron;
const M = HARBOUR.mole;
const P = HARBOUR.pontoon;
const SEA = COAST_TOWN_SEA.level;
const PONTOON_Y = SEA + P.topAboveWater;

type V3 = readonly [number, number, number];

/** A boat's point in the world, at rest: its own frame's x along, z across, y up. */
function onBoat(b: Berth, x: number, y: number, z: number): V3 {
  const c = Math.cos(b.heading);
  const s = Math.sin(b.heading);
  return [b.x + x * c + z * s, SEA + y, b.z - x * s + z * c];
}

/** A line between two points, sagging a little in the middle, as two straight lengths. */
function Line({
  from,
  to,
  geometry,
  m,
}: {
  readonly from: V3;
  readonly to: V3;
  readonly geometry: BufferGeometry;
  readonly m: HarbourMaterials;
}): React.JSX.Element {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const mid = a.clone().lerp(b, 0.5);
  mid.y -= Math.min(0.35, a.distanceTo(b) * 0.06);
  const pieces = [
    [a, mid],
    [mid, b],
  ] as const;
  return (
    <group>
      {pieces.map(([p, q], i) => {
        const centre = p.clone().lerp(q, 0.5);
        const length = p.distanceTo(q);
        const dir = q.clone().sub(p).normalize();
        const yaw = Math.atan2(dir.x, dir.z);
        const pitch = Math.acos(Math.max(-1, Math.min(1, dir.y)));
        return (
          <mesh
            key={i}
            position={centre}
            rotation={[pitch, yaw, 0, 'YXZ']}
            scale={[0.018, length, 0.018]}
            geometry={geometry}
            material={m.rope}
          />
        );
      })}
    </group>
  );
}

export function QuayDressing({
  m,
  berths,
  box,
  post,
  ball,
}: {
  readonly m: HarbourMaterials;
  readonly berths: readonly Berth[];
  readonly box: BufferGeometry;
  readonly post: BufferGeometry;
  readonly ball: BufferGeometry;
}): React.JSX.Element {
  const coil = useMemo(() => new TorusGeometry(0.28, 0.06, 6, 16), []);
  const parts: React.JSX.Element[] = [];

  /* Mooring lines and their cleats. */
  berths.forEach((b, i) => {
    const spec = BOAT_SPECS[b.kind];
    const half = spec.length / 2;
    const bow = onBoat(b, half - 0.2, sheerAt(spec, 0.97) + 0.05, 0);
    if (b.kind === 'fishing') {
      const stern = onBoat(b, -half + 0.6, sheerAt(spec, 0.05), 0);
      parts.push(
        <Line
          key={`fb${i}`}
          from={bow}
          to={[M.toX - 0.7, A.topY + 0.55, bow[2] - 4]}
          geometry={post}
          m={m}
        />,
        <Line
          key={`fs${i}`}
          from={stern}
          to={[M.toX - 0.7, A.topY + 0.55, stern[2] + 4]}
          geometry={post}
          m={m}
        />,
      );
      return;
    }
    const toSpine = b.z < P.spineZ ? -1 : 1;
    const cleat: V3 = [b.x + 0.5, PONTOON_Y + 0.06, P.spineZ - toSpine * (P.width / 2 - 0.15)];
    const finger = b.x + (hash2(i, 4.2) < 0.5 ? -1 : 1) * (P.fingerEvery / 2);
    const side = finger > b.x ? 1 : -1;
    /* The quarter nearest the finger: across the boat's own frame. */
    const quarterZ = side * halfBeamAt(spec, 0.2) * (toSpine === 1 ? -1 : 1);
    const quarter = onBoat(b, -half * 0.6, sheerAt(spec, 0.2), quarterZ);
    const fingerCleat: V3 = [
      finger - side * (P.fingerWidth / 2 - 0.1),
      PONTOON_Y + 0.06,
      quarter[2],
    ];
    parts.push(
      <Line key={`b${i}`} from={bow} to={cleat} geometry={post} m={m} />,
      <Line key={`q${i}`} from={quarter} to={fingerCleat} geometry={post} m={m} />,
      <mesh
        key={`c${i}`}
        position={cleat}
        scale={[0.3, 0.07, 0.08]}
        geometry={box}
        material={m.metal}
      />,
      <mesh
        key={`fc${i}`}
        position={fingerCleat}
        scale={[0.08, 0.07, 0.3]}
        geometry={box}
        material={m.metal}
      />,
    );
  });

  /* A rubbing strake along the spine's two edges. */
  for (const side of [-1, 1]) {
    parts.push(
      <mesh
        key={`strake${side}`}
        position={[(P.fromX + P.toX) / 2, PONTOON_Y - 0.12, P.spineZ + side * (P.width / 2 + 0.04)]}
        scale={[P.toX - P.fromX, 0.14, 0.08]}
        geometry={box}
        material={m.float}
      />,
    );
  }

  /* Guard rails: the mole's seaward edge, and the spine's two open ends. */
  const rail = (key: string, from: V3, to: V3, y: number): void => {
    const dx = to[0] - from[0];
    const dz = to[2] - from[2];
    const length = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    for (const h of [0.55, 1.05]) {
      parts.push(
        <mesh
          key={`${key}-r${h}`}
          position={[(from[0] + to[0]) / 2, y + h, (from[2] + to[2]) / 2]}
          rotation-y={yaw}
          scale={[0.05, 0.05, length]}
          geometry={box}
          material={m.rail}
        />,
      );
    }
    const posts = Math.max(1, Math.round(length / 2));
    for (let k = 0; k <= posts; k += 1) {
      const t = k / posts;
      parts.push(
        <mesh
          key={`${key}-p${k}`}
          position={[from[0] + dx * t, y + 0.55, from[2] + dz * t]}
          scale={[0.04, 1.1, 0.04]}
          geometry={post}
          material={m.rail}
        />,
      );
    }
  };
  rail('mole', [M.fromX + 0.25, 0, A.quayZ - 1], [M.fromX + 0.25, 0, M.endZ + 7], A.topY);
  rail(
    'spine-w',
    [P.fromX - 0.1, 0, P.spineZ - P.width / 2],
    [P.fromX - 0.1, 0, P.spineZ + P.width / 2],
    PONTOON_Y,
  );
  rail(
    'spine-e',
    [P.toX + 0.1, 0, P.spineZ - P.width / 2],
    [P.toX + 0.1, 0, P.spineZ + P.width / 2],
    PONTOON_Y,
  );

  /* By the fishing boats: crates in stacks, nets in heaps, pots, coils of rope. */
  HARBOUR.fishingBerthsZ.forEach((z, i) => {
    const x = M.fromX + 2.4;
    parts.push(
      <mesh
        key={`cr${i}a`}
        position={[x, A.topY + 0.2, z + 2]}
        scale={[0.6, 0.38, 0.45]}
        geometry={box}
        material={m.crate}
      />,
      <mesh
        key={`cr${i}b`}
        position={[x, A.topY + 0.58, z + 2.05]}
        scale={[0.6, 0.38, 0.45]}
        geometry={box}
        material={m.crate}
      />,
      <mesh
        key={`cr${i}c`}
        position={[x + 0.7, A.topY + 0.2, z + 2.1]}
        scale={[0.6, 0.38, 0.45]}
        geometry={box}
        material={m.crate}
      />,
      <mesh
        key={`net${i}`}
        position={[x + 1.6, A.topY + 0.1, z - 1.5]}
        scale={[1.1, 0.42, 0.9]}
        geometry={ball}
        material={m.net}
      />,
      <mesh
        key={`pot${i}`}
        position={[x + 0.2, A.topY + 0.25, z - 3.2]}
        scale={[0.7, 0.5, 0.55]}
        geometry={box}
        material={m.net}
      />,
      <mesh
        key={`coil${i}`}
        position={[M.toX - 1.6, A.topY + 0.06, z + 3.6]}
        rotation-x={-Math.PI / 2}
        geometry={coil}
        material={m.rope}
      />,
      <mesh
        key={`buoy${i}`}
        position={[x + 2.3, A.topY + 0.3, z + 2.6]}
        scale={0.3}
        geometry={ball}
        material={m.life}
      />,
    );
  });

  /* The chandlery: a kiosk with its name, a lit window, rope coils and buoys outside. */
  const C = HARBOUR.chandlery;
  parts.push(
    <mesh
      key="ch"
      position={[C.x, A.topY + 1.5, C.z]}
      scale={[5, 3, 3.6]}
      geometry={box}
      material={m.cafeWall}
      castShadow
    />,
    <mesh
      key="ch-roof"
      position={[C.x, A.topY + 3.08, C.z]}
      scale={[5.4, 0.16, 4]}
      geometry={box}
      material={m.coping}
    />,
    <mesh
      key="ch-sign"
      position={[C.x, A.topY + 3.5, C.z - 1.92]}
      scale={[4.4, 0.62, 0.06]}
      geometry={box}
      material={m.chandlerySign}
    />,
    <mesh
      key="ch-win"
      position={[C.x + 0.9, A.topY + 1.6, C.z - 1.81]}
      scale={[2.2, 1.3, 0.04]}
      geometry={box}
      material={m.window}
    />,
    <mesh
      key="ch-door"
      position={[C.x - 1.5, A.topY + 1.05, C.z - 1.81]}
      scale={[0.95, 2.1, 0.04]}
      geometry={box}
      material={m.metal}
    />,
    <mesh
      key="ch-coil1"
      position={[C.x + 2.2, A.topY + 0.06, C.z - 2.6]}
      rotation-x={-Math.PI / 2}
      geometry={coil}
      material={m.rope}
    />,
    <mesh
      key="ch-coil2"
      position={[C.x + 2.2, A.topY + 0.18, C.z - 2.6]}
      rotation-x={-Math.PI / 2}
      geometry={coil}
      material={m.rope}
    />,
    <mesh
      key="ch-b1"
      position={[C.x - 2.2, A.topY + 1.9, C.z - 2.0]}
      scale={0.26}
      geometry={ball}
      material={m.life}
    />,
    <mesh
      key="ch-b2"
      position={[C.x - 2.2, A.topY + 1.35, C.z - 2.0]}
      scale={0.26}
      geometry={ball}
      material={m.crate}
    />,
  );

  /* Puddles where the setts have sunk; drawn only while it rains. */
  for (let i = 0; i < 14; i += 1) {
    const x = A.fromX + 12 + hash2(i, 1.9) * (A.toX - A.fromX - 20);
    const z = A.quayZ + 4 + hash2(i, 2.8) * (A.landZ - A.quayZ - 8);
    const r = 0.7 + hash2(i, 3.6) * 1.4;
    parts.push(
      <mesh
        key={`pud${i}`}
        position={[x, A.topY + 0.025, z]}
        scale={[r, 0.005, r * (0.5 + hash2(i, 5.5) * 0.4)]}
        rotation-y={hash2(i, 6.1) * 3}
        geometry={post}
        material={m.puddle}
      />,
    );
  }
  return <group name="harbour-dressing">{parts}</group>;
}
