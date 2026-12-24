/**
 * The harbour's fixed works, laid out from `HARBOUR` and `PIER`:
 *
 * - the quay apron at promenade height with its coping, bollards, benches
 *   facing the water, life rings and lamps along the edge;
 * - the mole out to the lighthouse, and the lighthouse itself (a tapered
 *   white tower with two bands, a gallery and a glazed lantern);
 * - the rock breakwater closing the basin, and rocks at the mole's foot;
 * - the floating pontoon with its fingers and the gangway down to it;
 * - three cafes on the apron, each a kiosk with an awning, its name board,
 *   and tables and chairs out front;
 * - the pier at the beach's west end, on piles, with rails, lamps, a row of
 *   bulbs, and a wider head with a shelter, benches and a beacon.
 *
 * Every part is a plain mesh in a few shared materials, drawn through
 * `MergeLocal` as one batch per material per strip.
 */

import { useMemo } from 'react';
import {
  BoxGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
  type Material,
} from 'three';
import { COAST_TOWN_SEA, HARBOUR, PIER, REST, YACHT_ROW } from '@roomate/content';
import { hash2 } from '../../districts/noise.ts';
import type { HarbourMaterials } from './harbourMaterials.ts';
import type { Berth } from './harbourLayout.ts';
import { QuayDressing } from './QuayDressing.tsx';

/** Heights over the quay of what is sat on and up to, metres. */
const SEAT_M = REST.seat.cut.cushionM;
const TABLE_M = REST.cutFor.tableM;

const A = HARBOUR.apron;
const M = HARBOUR.mole;
const B = HARBOUR.breakwater;
const P = HARBOUR.pontoon;
const LH = HARBOUR.lighthouse;
const SEA = COAST_TOWN_SEA.level;
const FLOOR = SEA - 4;

type V3 = readonly [number, number, number];

interface Shapes {
  readonly box: BufferGeometry;
  readonly post: BufferGeometry;
  readonly ball: BufferGeometry;
  readonly rock: BufferGeometry;
  readonly ring: BufferGeometry;
}

function useShapes(): Shapes {
  return useMemo(() => {
    const rock = new IcosahedronGeometry(1, 1);
    const p = rock.getAttribute('position');
    for (let i = 0; i < p.count; i += 1) {
      const k = 0.78 + hash2(i, 5.1) * 0.4;
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k);
    }
    rock.computeVertexNormals();
    return {
      box: new BoxGeometry(1, 1, 1),
      post: new CylinderGeometry(1, 1, 1, 10),
      ball: new SphereGeometry(1, 12, 8),
      rock,
      ring: new TorusGeometry(0.34, 0.08, 8, 18),
    };
  }, []);
}

/** A box between two corners' worth of extent: centre and size. */
function Slab({
  at,
  size,
  geometry,
  material,
  turn = 0,
}: {
  readonly at: V3;
  readonly size: V3;
  readonly geometry: BufferGeometry;
  readonly material: Material;
  readonly turn?: number;
}): React.JSX.Element {
  return (
    <mesh
      position={at}
      scale={size}
      rotation-y={turn}
      geometry={geometry}
      material={material}
      castShadow
      receiveShadow
    />
  );
}

function Quay({ s, m }: { readonly s: Shapes; readonly m: HarbourMaterials }): React.JSX.Element {
  const top = A.topY;
  const parts: React.JSX.Element[] = [];
  const depth = top - FLOOR;
  /* The apron and the mole, their stone, and the coping round the water's edge. */
  parts.push(
    <Slab
      key="apron"
      at={[(A.fromX + A.toX) / 2, top - depth / 2, (A.landZ + A.quayZ) / 2]}
      size={[A.toX - A.fromX, depth, A.landZ - A.quayZ]}
      geometry={s.box}
      material={m.stone}
    />,
    <Slab
      key="mole"
      at={[(M.fromX + M.toX) / 2, top - depth / 2, (A.quayZ + M.endZ) / 2]}
      size={[M.toX - M.fromX, depth, A.quayZ - M.endZ]}
      geometry={s.box}
      material={m.stone}
    />,
    /* The stone setts laid over both, in world metres. */
    <Slab
      key="pave-apron"
      at={[(A.fromX + A.toX) / 2, top + 0.01, (A.landZ + A.quayZ) / 2]}
      size={[A.toX - A.fromX, 0.02, A.landZ - A.quayZ]}
      geometry={s.box}
      material={m.paving}
    />,
    <Slab
      key="pave-mole"
      at={[(M.fromX + M.toX) / 2, top + 0.01, (A.quayZ + M.endZ) / 2]}
      size={[M.toX - M.fromX, 0.02, A.quayZ - M.endZ]}
      geometry={s.box}
      material={m.paving}
    />,
    <Slab
      key="cope-quay"
      at={[(M.toX + A.toX) / 2, top + 0.08, A.quayZ + 0.3]}
      size={[A.toX - M.toX, 0.16, 0.6]}
      geometry={s.box}
      material={m.coping}
    />,
    <Slab
      key="cope-in"
      at={[M.toX - 0.3, top + 0.08, (A.quayZ + M.endZ) / 2]}
      size={[0.6, 0.16, A.quayZ - M.endZ]}
      geometry={s.box}
      material={m.coping}
    />,
    <Slab
      key="cope-out"
      at={[M.fromX + 0.3, top + 0.08, (A.quayZ + M.endZ) / 2]}
      size={[0.6, 0.16, A.quayZ - M.endZ]}
      geometry={s.box}
      material={m.coping}
    />,
    <Slab
      key="cope-end"
      at={[(M.fromX + M.toX) / 2, top + 0.08, M.endZ + 0.3]}
      size={[M.toX - M.fromX, 0.16, 0.6]}
      geometry={s.box}
      material={m.coping}
    />,
    /* A dark tide band on the walls, where the sea wets the stone. */
    <Slab
      key="tide-quay"
      at={[(M.toX + A.toX) / 2, SEA + 0.25, A.quayZ - 0.02]}
      size={[A.toX - M.toX, 1.1, 0.06]}
      geometry={s.box}
      material={m.stoneDark}
    />,
    <Slab
      key="tide-in"
      at={[M.toX + 0.02, SEA + 0.25, (A.quayZ + M.endZ) / 2]}
      size={[0.06, 1.1, A.quayZ - M.endZ]}
      geometry={s.box}
      material={m.stoneDark}
    />,
    <Slab
      key="tide-out"
      at={[M.fromX - 0.02, SEA + 0.25, (A.quayZ + M.endZ) / 2]}
      size={[0.06, 1.1, A.quayZ - M.endZ]}
      geometry={s.box}
      material={m.stoneDark}
    />,
  );
  /* Bollards along the quay edge and the mole's inner face. */
  const bollard = (key: string, x: number, z: number): void => {
    parts.push(
      <Slab
        key={`${key}-b`}
        at={[x, top + 0.3, z]}
        size={[0.16, 0.6, 0.16]}
        geometry={s.post}
        material={m.metal}
      />,
      <Slab
        key={`${key}-c`}
        at={[x, top + 0.62, z]}
        size={[0.22, 0.08, 0.22]}
        geometry={s.post}
        material={m.metal}
      />,
    );
  };
  for (let x = M.toX + 5; x < A.toX - 2; x += 7) bollard(`q${x}`, x, A.quayZ + 0.7);
  for (let z = A.quayZ - 6; z > M.endZ + 4; z -= 8) bollard(`m${z}`, M.toX - 0.7, z);
  /* Benches facing the water, between the lamps, and the life rings. */
  for (let x = A.fromX + 17; x < A.toX - 6; x += HARBOUR.quayLampEvery) {
    parts.push(
      <Slab
        key={`bs${x}`}
        at={[x, top + SEAT_M - 0.04, A.quayZ + 3.2]}
        size={[1.8, 0.08, 0.4]}
        geometry={s.box}
        material={m.bench}
      />,
      <Slab
        key={`bb${x}`}
        at={[x, top + SEAT_M + 0.26, A.quayZ + 3.43]}
        size={[1.8, 0.4, 0.06]}
        geometry={s.box}
        material={m.bench}
      />,
      <Slab
        key={`bl${x}`}
        at={[x - 0.8, top + (SEAT_M - 0.08) / 2, A.quayZ + 3.2]}
        size={[0.08, SEAT_M - 0.08, 0.36]}
        geometry={s.box}
        material={m.metal}
      />,
      <Slab
        key={`br${x}`}
        at={[x + 0.8, top + (SEAT_M - 0.08) / 2, A.quayZ + 3.2]}
        size={[0.08, SEAT_M - 0.08, 0.36]}
        geometry={s.box}
        material={m.metal}
      />,
    );
  }
  for (const x of [A.fromX + 30, A.fromX + 72]) {
    parts.push(
      <Slab
        key={`lp${x}`}
        at={[x, top + 0.6, A.quayZ + 1.6]}
        size={[0.06, 1.2, 0.06]}
        geometry={s.post}
        material={m.metal}
      />,
      <mesh
        key={`lr${x}`}
        position={[x, top + 1.05, A.quayZ + 1.55]}
        geometry={s.ring}
        material={m.life}
      />,
    );
  }
  return <group>{parts}</group>;
}

function Lamps({
  s,
  m,
  lamps,
}: {
  readonly s: Shapes;
  readonly m: HarbourMaterials;
  readonly lamps: readonly (readonly [number, number, number])[];
}): React.JSX.Element {
  return (
    <group>
      {lamps.map(([x, y, z]) => {
        const foot = x < 0 ? PIER.deckY : A.topY;
        const h = y - foot;
        return (
          <group key={`${x},${z}`}>
            <Slab
              at={[x, foot + h / 2, z]}
              size={[0.07, h, 0.07]}
              geometry={s.post}
              material={m.metal}
            />
            <Slab
              at={[x, y + 0.18, z]}
              size={[0.24, 0.08, 0.24]}
              geometry={s.post}
              material={m.metal}
            />
            <mesh position={[x, y, z]} scale={0.2} geometry={s.ball} material={m.lampGlow} />
          </group>
        );
      })}
    </group>
  );
}

function Lighthouse({
  s,
  m,
}: {
  readonly s: Shapes;
  readonly m: HarbourMaterials;
}): React.JSX.Element {
  const base = A.topY;
  const tower = useMemo(() => new CylinderGeometry(LH.radius * 0.74, LH.radius, LH.height, 20), []);
  const r = LH.radius;
  return (
    <group position={[LH.x, base, LH.z]}>
      <mesh position-y={LH.height / 2} geometry={tower} material={m.lighthouse} castShadow />
      <mesh
        position-y={LH.height * 0.3}
        scale={[r * 0.93, 0.9, r * 0.93]}
        geometry={s.post}
        material={m.band}
      />
      <mesh
        position-y={LH.height * 0.66}
        scale={[r * 0.84, 0.9, r * 0.84]}
        geometry={s.post}
        material={m.band}
      />
      <mesh
        position={[0, 1.1, r * 0.98]}
        scale={[0.9, 2.0, 0.12]}
        geometry={s.box}
        material={m.metal}
      />
      {/* The gallery and its rail, the lantern and the cap. */}
      <mesh
        position-y={LH.height + 0.06}
        scale={[r * 1.25, 0.14, r * 1.25]}
        geometry={s.post}
        material={m.lighthouse}
      />
      <mesh
        position-y={LH.height + 0.62}
        scale={[r * 1.22, 0.04, r * 1.22]}
        geometry={s.post}
        material={m.metal}
      />
      <mesh
        position-y={LH.lanternY - 0.2}
        scale={[0.72, 1.1, 0.72]}
        geometry={s.post}
        material={m.lantern}
      />
      <mesh
        position-y={LH.lanternY + 0.5}
        scale={[0.8, 0.5, 0.8]}
        geometry={s.ball}
        material={m.band}
      />
      <mesh
        position-y={LH.lanternY + 1.15}
        scale={[0.04, 0.6, 0.04]}
        geometry={s.post}
        material={m.metal}
      />
    </group>
  );
}

function Breakwater({
  s,
  m,
}: {
  readonly s: Shapes;
  readonly m: HarbourMaterials;
}): React.JSX.Element {
  const rocks = useMemo(() => {
    const out: { at: V3; size: V3; turn: number }[] = [];
    const place = (x: number, z: number, i: number, crown: boolean): void => {
      const k = 1.1 + hash2(i, 1.7) * 1.4;
      out.push({
        at: [x, SEA - 0.6 + (crown ? B.height : B.height * 0.35) + hash2(i, 2.4) * 0.4, z],
        size: [k * 1.3, k, k * 1.1],
        turn: hash2(i, 3.3) * 6.28,
      });
    };
    let i = 0;
    for (let x = B.westX; x <= B.eastX; x += 2.2) {
      place(x, B.z + (hash2(i, 4.1) - 0.5) * 1.2, i++, true);
      place(x + 1.1, B.z - B.width * 0.32, i++, false);
      place(x + 0.5, B.z + B.width * 0.32, i++, false);
    }
    for (let z = B.z + 2.2; z <= B.shoreZ; z += 2.2) {
      place(B.eastX + (hash2(i, 4.1) - 0.5) * 1.2, z, i++, true);
      place(B.eastX + B.width * 0.32, z + 1.1, i++, false);
      place(B.eastX - B.width * 0.32, z + 0.5, i++, false);
    }
    /* Armour at the mole's foot, seaward. */
    for (let z = A.quayZ - 4; z > M.endZ - 2; z -= 2.6) {
      place(M.fromX - 1.6, z, i++, false);
    }
    for (let x = M.fromX; x <= M.toX + 1; x += 2.4) place(x, M.endZ - 1.8, i++, false);
    /* Granite outcrops at the shore past each end of the beach, big rocks heaped low into the sea. */
    for (const o of HARBOUR.outcrops) {
      for (let k = 0; k < o.rocks; k += 1) {
        const along = (hash2(k, o.x) - 0.5) * o.length;
        const off = (hash2(k, o.z) - 0.35) * 9;
        const big = 1.2 + hash2(k, 8.8) * 2.4;
        out.push({
          at: [o.x + along, SEA - 0.8 + hash2(k, 9.9) * 1.6 + (off < 0 ? 0 : big * 0.3), o.z - off],
          size: [big * 1.4, big, big * 1.2],
          turn: hash2(k, 7.3) * 6.28,
        });
      }
    }
    return out;
  }, []);
  return (
    <group>
      {rocks.map((r, i) => (
        <mesh
          key={i}
          position={r.at}
          scale={r.size}
          rotation-y={r.turn}
          geometry={s.rock}
          material={m.rock}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}

function Pontoon({
  s,
  m,
}: {
  readonly s: Shapes;
  readonly m: HarbourMaterials;
}): React.JSX.Element {
  const y = SEA + P.topAboveWater;
  const parts: React.JSX.Element[] = [
    <Slab
      key="spine"
      at={[(P.fromX + P.toX) / 2, y - 0.1, P.spineZ]}
      size={[P.toX - P.fromX, 0.2, P.width]}
      geometry={s.box}
      material={m.planks}
    />,
    <Slab
      key="spine-f"
      at={[(P.fromX + P.toX) / 2, y - 0.4, P.spineZ]}
      size={[P.toX - P.fromX, 0.45, P.width * 0.86]}
      geometry={s.box}
      material={m.float}
    />,
  ];
  for (let x = P.fromX; x <= P.toX; x += P.fingerEvery) {
    const sea = P.spineZ - P.width / 2 - P.fingerSeaward / 2;
    const land = P.spineZ + P.width / 2 + P.fingerLandward / 2;
    parts.push(
      <Slab
        key={`fs${x}`}
        at={[x, y - 0.1, sea]}
        size={[P.fingerWidth, 0.18, P.fingerSeaward]}
        geometry={s.box}
        material={m.planks}
      />,
      <Slab
        key={`fsf${x}`}
        at={[x, y - 0.36, sea]}
        size={[P.fingerWidth * 0.8, 0.38, P.fingerSeaward]}
        geometry={s.box}
        material={m.float}
      />,
      <Slab
        key={`fl${x}`}
        at={[x, y - 0.1, land]}
        size={[P.fingerWidth, 0.18, P.fingerLandward]}
        geometry={s.box}
        material={m.planks}
      />,
      <Slab
        key={`flf${x}`}
        at={[x, y - 0.36, land]}
        size={[P.fingerWidth * 0.8, 0.38, P.fingerLandward]}
        geometry={s.box}
        material={m.float}
      />,
      /* A pile at each finger's end keeps it in place. */
      <Slab
        key={`pp${x}`}
        at={[x, y + 0.5, sea - P.fingerSeaward / 2]}
        size={[0.16, 4, 0.16]}
        geometry={s.post}
        material={m.timberDark}
      />,
    );
  }
  /*
   * Yacht Row: a wider pontoon on its floats, west from the breakwater's
   * east arm, piles along both edges, cleats for the yachts' lines, and a
   * short ramp up to the breakwater's crown where it starts.
   */
  const Y = YACHT_ROW;
  const rowLen = Y.toX - Y.fromX;
  parts.push(
    <Slab
      key="yr"
      at={[(Y.fromX + Y.toX) / 2, y - 0.1, Y.z]}
      size={[rowLen, 0.22, Y.width]}
      geometry={s.box}
      material={m.planks}
    />,
    <Slab
      key="yr-f"
      at={[(Y.fromX + Y.toX) / 2, y - 0.42, Y.z]}
      size={[rowLen, 0.48, Y.width * 0.88]}
      geometry={s.box}
      material={m.float}
    />,
    <mesh
      key="yr-ramp"
      position={[Y.toX + 1.5, y + 0.7, Y.z]}
      rotation-z={0.45}
      scale={[3.6, 0.12, 1.8]}
      geometry={s.box}
      material={m.planks}
    />,
  );
  for (let x = Y.fromX + 2; x < Y.toX; x += 8) {
    for (const side of [-1, 1]) {
      parts.push(
        <Slab
          key={`yrp${x}${side}`}
          at={[x, y + 1.2, Y.z + side * (Y.width / 2 + 0.15)]}
          size={[0.22, 5, 0.22]}
          geometry={s.post}
          material={m.timberDark}
        />,
        <Slab
          key={`yrc${x}${side}`}
          at={[x + 3, y + 0.06, Y.z + side * (Y.width / 2 - 0.2)]}
          size={[0.4, 0.1, 0.12]}
          geometry={s.box}
          material={m.metal}
        />,
      );
    }
  }
  /* The gangway from the quay down to the spine, with its rails. */
  const fromZ = A.quayZ;
  const toZ = P.spineZ + P.width / 2;
  const run = fromZ - toZ;
  const drop = A.topY - y;
  const slope = Math.atan2(drop, run);
  const len = Math.hypot(run, drop);
  parts.push(
    <mesh
      key="gang"
      position={[P.gangwayX, (A.topY + y) / 2, (fromZ + toZ) / 2]}
      rotation-x={-slope}
      scale={[1.4, 0.1, len]}
      geometry={s.box}
      material={m.rail}
      castShadow
    />,
    <mesh
      key="gang-l"
      position={[P.gangwayX - 0.7, (A.topY + y) / 2 + 0.9, (fromZ + toZ) / 2]}
      rotation-x={-slope}
      scale={[0.05, 0.05, len]}
      geometry={s.box}
      material={m.rail}
    />,
    <mesh
      key="gang-r"
      position={[P.gangwayX + 0.7, (A.topY + y) / 2 + 0.9, (fromZ + toZ) / 2]}
      rotation-x={-slope}
      scale={[0.05, 0.05, len]}
      geometry={s.box}
      material={m.rail}
    />,
  );
  return <group>{parts}</group>;
}

function Cafes({ s, m }: { readonly s: Shapes; readonly m: HarbourMaterials }): React.JSX.Element {
  const top = A.topY;
  const z = HARBOUR.cafeZ;
  return (
    <group>
      {HARBOUR.cafesX.map((x, i) => {
        const awning = m.awnings[i % m.awnings.length] ?? m.cafeWall;
        const sign = m.signs[i] ?? m.cafeWall;
        const tables: React.JSX.Element[] = [];
        for (let t = 0; t < 4; t += 1) {
          const tx = x - 4.5 + t * 3;
          const tz = z - 5.5 - (t % 2) * 1.6;
          tables.push(
            <Slab
              key={`t${t}`}
              at={[tx, top + TABLE_M - 0.02, tz]}
              size={[0.45, 0.04, 0.45]}
              geometry={s.post}
              material={m.table}
            />,
            <Slab
              key={`ts${t}`}
              at={[tx, top + TABLE_M / 2, tz]}
              size={[0.04, TABLE_M, 0.04]}
              geometry={s.post}
              material={m.metal}
            />,
          );
          for (const side of [-1, 1]) {
            const cx = tx + side * 0.7;
            tables.push(
              <Slab
                key={`c${t}${side}`}
                at={[cx, top + SEAT_M - 0.025, tz]}
                size={[0.42, 0.05, 0.42]}
                geometry={s.box}
                material={m.chair}
              />,
              <Slab
                key={`cb${t}${side}`}
                at={[cx + side * 0.2, top + SEAT_M + 0.22, tz]}
                size={[0.04, 0.5, 0.42]}
                geometry={s.box}
                material={m.chair}
              />,
              <Slab
                key={`cl${t}${side}`}
                at={[cx, top + (SEAT_M - 0.05) / 2, tz]}
                size={[0.36, SEAT_M - 0.05, 0.36]}
                geometry={s.box}
                material={m.metal}
              />,
            );
          }
        }
        return (
          <group key={x}>
            {/* The kiosk: walls, a counter hatch toward the water, a lit window band. */}
            <Slab at={[x, top + 1.5, z]} size={[6, 3, 4]} geometry={s.box} material={m.cafeWall} />
            <Slab
              at={[x, top + 1.75, z - 2.01]}
              size={[4.6, 1.1, 0.04]}
              geometry={s.box}
              material={m.window}
            />
            <Slab
              at={[x, top + 1.05, z - 2.25]}
              size={[4.8, 0.08, 0.5]}
              geometry={s.box}
              material={m.table}
            />
            <Slab
              at={[x, top + 3.08, z]}
              size={[6.3, 0.16, 4.3]}
              geometry={s.box}
              material={m.coping}
            />
            <Slab
              at={[x, top + 3.45, z - 2.12]}
              size={[4.6, 0.62, 0.06]}
              geometry={s.box}
              material={sign}
            />
            {/* The awning, sloping down toward the tables, on two poles. */}
            <mesh
              position={[x, top + 2.6, z - 3.4]}
              rotation-x={0.32}
              scale={[6.2, 0.06, 2.9]}
              geometry={s.box}
              material={awning}
              castShadow
            />
            <Slab
              at={[x - 2.9, top + 1.2, z - 4.6]}
              size={[0.05, 2.4, 0.05]}
              geometry={s.post}
              material={m.metal}
            />
            <Slab
              at={[x + 2.9, top + 1.2, z - 4.6]}
              size={[0.05, 2.4, 0.05]}
              geometry={s.post}
              material={m.metal}
            />
            {tables}
          </group>
        );
      })}
    </group>
  );
}

function Pier({ s, m }: { readonly s: Shapes; readonly m: HarbourMaterials }): React.JSX.Element {
  const x = PIER.x;
  const w = PIER.width;
  const y = PIER.deckY;
  const H = PIER.head;
  const length = PIER.fromZ - PIER.toZ;
  const parts: React.JSX.Element[] = [
    <Slab
      key="deck"
      at={[x, y - 0.15, (PIER.fromZ + PIER.toZ) / 2]}
      size={[w, 0.3, length]}
      geometry={s.box}
      material={m.planks}
    />,
    <Slab
      key="head"
      at={[x, y - 0.15, PIER.toZ]}
      size={[H.width, 0.3, H.depth]}
      geometry={s.box}
      material={m.planks}
    />,
  ];
  for (let z = PIER.fromZ - 2; z > PIER.toZ - H.depth / 2; z -= PIER.pileEvery) {
    const half = z < PIER.toZ + H.depth / 2 ? H.width / 2 - 0.4 : w / 2 - 0.2;
    for (const side of [-1, 1]) {
      const h = y - FLOOR;
      parts.push(
        <Slab
          key={`p${z}${side}`}
          at={[x + side * half, FLOOR + h / 2, z]}
          size={[0.22, h, 0.22]}
          geometry={s.post}
          material={m.timberDark}
        />,
      );
    }
    parts.push(
      <Slab
        key={`x${z}`}
        at={[x, y - 0.55, z]}
        size={[half * 2, 0.22, 0.22]}
        geometry={s.box}
        material={m.timberDark}
      />,
    );
  }
  /* Rails down both sides and round the head, and a line of bulbs above them. */
  const railTo = PIER.toZ + H.depth / 2;
  for (const side of [-1, 1]) {
    const rx = x + side * (w / 2 - 0.05);
    const run = PIER.fromZ - railTo;
    parts.push(
      <Slab
        key={`r${side}`}
        at={[rx, y + 1.0, (PIER.fromZ + railTo) / 2]}
        size={[0.07, 0.07, run]}
        geometry={s.box}
        material={m.rail}
      />,
      <Slab
        key={`rm${side}`}
        at={[rx, y + 0.55, (PIER.fromZ + railTo) / 2]}
        size={[0.04, 0.04, run]}
        geometry={s.box}
        material={m.rail}
      />,
    );
    for (let z = PIER.fromZ - 1; z > railTo; z -= 2) {
      parts.push(
        <Slab
          key={`rp${side}${z}`}
          at={[rx, y + 0.5, z]}
          size={[0.05, 1.0, 0.05]}
          geometry={s.box}
          material={m.rail}
        />,
      );
    }
    for (let z = PIER.fromZ - 2; z > railTo; z -= 1.6) {
      parts.push(
        <mesh
          key={`bulb${side}${z}`}
          position={[rx, y + 2.1 + Math.sin(z * 0.6) * 0.08, z]}
          scale={0.07}
          geometry={s.ball}
          material={m.lampGlow}
        />,
      );
    }
    const hx = x + side * (H.width / 2 - 0.05);
    parts.push(
      <Slab
        key={`hr${side}`}
        at={[hx, y + 1.0, PIER.toZ]}
        size={[0.07, 0.07, H.depth]}
        geometry={s.box}
        material={m.rail}
      />,
      <Slab
        key={`hf${side}`}
        at={[x + side * (H.width / 4 + w / 4), y + 1.0, railTo]}
        size={[(H.width - w) / 2, 0.07, 0.07]}
        geometry={s.box}
        material={m.rail}
      />,
    );
  }
  parts.push(
    <Slab
      key="hend"
      at={[x, y + 1.0, PIER.toZ - H.depth / 2]}
      size={[H.width, 0.07, 0.07]}
      geometry={s.box}
      material={m.rail}
    />,
  );
  /* The shelter on the head: four posts and a roof, benches back to back under it. */
  for (const [dx, dz] of [
    [-2.4, -2],
    [2.4, -2],
    [-2.4, 2],
    [2.4, 2],
  ] as const) {
    parts.push(
      <Slab
        key={`sp${dx}${dz}`}
        at={[x + dx, y + 1.4, PIER.toZ + dz]}
        size={[0.12, 2.8, 0.12]}
        geometry={s.post}
        material={m.rail}
      />,
    );
  }
  parts.push(
    <Slab
      key="roof"
      at={[x, y + 2.9, PIER.toZ]}
      size={[6, 0.2, 5]}
      geometry={s.box}
      material={m.band}
    />,
    <Slab
      key="bench1"
      at={[x, y + SEAT_M / 2, PIER.toZ - 0.24]}
      size={[3.6, SEAT_M, 0.4]}
      geometry={s.box}
      material={m.bench}
    />,
    <Slab
      key="bench2"
      at={[x, y + SEAT_M / 2, PIER.toZ + 0.24]}
      size={[3.6, SEAT_M, 0.4]}
      geometry={s.box}
      material={m.bench}
    />,
    <Slab
      key="bench-back"
      at={[x, y + SEAT_M + 0.18, PIER.toZ]}
      size={[3.6, 0.44, 0.06]}
      geometry={s.box}
      material={m.bench}
    />,
    /* The beacon at the very end. */
    <Slab
      key="beacon"
      at={[x, y + 1.6, PIER.toZ - H.depth / 2 + 0.3]}
      size={[0.08, 3.2, 0.08]}
      geometry={s.post}
      material={m.metal}
    />,
    <mesh
      key="beacon-l"
      position={[x, y + 3.3, PIER.toZ - H.depth / 2 + 0.3]}
      scale={0.22}
      geometry={s.ball}
      material={m.lantern}
    />,
  );
  return <group>{parts}</group>;
}

export function HarbourWorks({
  materials,
  lamps,
  berths,
}: {
  readonly materials: HarbourMaterials;
  readonly lamps: readonly (readonly [number, number, number])[];
  readonly berths: readonly Berth[];
}): React.JSX.Element {
  const shapes = useShapes();
  return (
    <group name="harbour-works">
      <Quay s={shapes} m={materials} />
      <Lighthouse s={shapes} m={materials} />
      <Breakwater s={shapes} m={materials} />
      <Pontoon s={shapes} m={materials} />
      <Cafes s={shapes} m={materials} />
      <Pier s={shapes} m={materials} />
      <Lamps s={shapes} m={materials} lamps={lamps} />
      <QuayDressing
        m={materials}
        berths={berths}
        box={shapes.box}
        post={shapes.post}
        ball={shapes.ball}
      />
    </group>
  );
}
