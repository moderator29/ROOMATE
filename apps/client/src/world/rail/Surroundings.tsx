/**
 * What stands round Riverside Central so no view ends in a void: the
 * forecourt (stone slabs, a dropped kerb with tactile paving at the
 * crossing, bollards, planters with young trees, benches, bins in threes, a
 * cycle rack, lamp columns, a lit signage pillar, the taxi rank), the road
 * with its markings and a zebra, the bus station canopy to the east, the
 * blocks across the road and behind the tracks, and a skyline of towers.
 *
 * The buildings are stand-ins at true height (BUILD-FLOW ruling 2) until
 * Lane 10's kit and Lane 2's layout place the real blocks; the forecourt
 * furniture is this lane's until Lane 21's road kit lands.
 */

import { useMemo } from 'react';
import type { MeshStandardMaterial } from 'three';
import { RIVERSIDE_CENTRAL } from '@roomate/content';
import { Many, Slab, type Piece } from './parts.tsx';
import { hash2 } from './railTextures.ts';
import type { StationMaterials } from './stationMaterials.ts';
import { platformSignTexture } from './signTextures.ts';

const F = RIVERSIDE_CENTRAL.forecourt;
const P = RIVERSIDE_CENTRAL.platforms;
const ROAD_FRONT = F.depth;
const ROAD_BACK = F.depth + F.road;
const CUT_FRONT = P.tracks[0] + 1.8;
const CUT_BACK = P.tracks[3] - 1.9;
/** Width of the square across the road from the doors. */
const OPPOSITE_SQUARE = 60;

interface Block {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly h: number;
  readonly look: number;
}

/** The blocks round the station, at real storey heights. */
function blocks(): Block[] {
  const out: Block[] = [];
  /* Across the road: a continuous street wall of 5 to 12 storeys. */
  let x = -150;
  let i = 0;
  while (x < 150) {
    const w = 18 + Math.round(hash2(i, 1, 3) * 16);
    /* A square opens opposite the station's doors: the view of the hall from across the road. */
    if (Math.abs(x + w / 2) > OPPOSITE_SQUARE / 2 + w / 2) {
      out.push({
        x: x + w / 2,
        z: ROAD_BACK + 3 + 12,
        w,
        d: 24,
        h: 3.5 * (5 + Math.round(hash2(i, 2, 3) * 7)),
        look: i % 5,
      });
    }
    x += w + 1;
    i += 1;
  }
  /* Either side of the forecourt and the hall. */
  /* West of the forecourt a block; east of it the bus station keeps its ground. */
  out.push({ x: -70, z: 4, w: 36, d: 40, h: 3.5 * 8, look: 3 });
  for (const side of [-1, 1]) {
    out.push({ x: side * 104, z: 8, w: 28, d: 30, h: 3.5 * 11, look: side > 0 ? 4 : 0 });
  }
  /* Behind the cutting. */
  x = -150;
  i = 20;
  while (x < 150) {
    const w = 22 + Math.round(hash2(i, 1, 5) * 14);
    out.push({
      x: x + w / 2,
      z: CUT_BACK - 16,
      w,
      d: 26,
      h: 3.5 * (6 + Math.round(hash2(i, 2, 5) * 8)),
      look: i % 5,
    });
    x += w + 2;
    i += 1;
  }
  return out;
}

/** Glass towers at 60 to 160 m, far off on every side: the skyline, over a ring of mid-rise blocks. */
function towers(): Block[] {
  const out: Block[] = [];
  for (let i = 0; i < 40; i += 1) {
    const angle = (i / 40) * Math.PI * 2;
    const r = 175 + hash2(i, 12, 6) * 50;
    out.push({
      x: Math.cos(angle) * r,
      z: Math.sin(angle) * r - 20,
      w: 26 + hash2(i, 13, 6) * 14,
      d: 24 + hash2(i, 14, 6) * 10,
      h: 3.5 * (6 + Math.round(hash2(i, 15, 6) * 10)),
      look: i % 3,
    });
  }
  for (let i = 0; i < 22; i += 1) {
    const angle = (i / 22) * Math.PI * 2 + hash2(i, 9, 2);
    const r = 260 + hash2(i, 3, 2) * 260;
    out.push({
      x: Math.cos(angle) * r,
      z: Math.sin(angle) * r - 20,
      w: 24 + hash2(i, 4, 2) * 22,
      d: 24 + hash2(i, 5, 2) * 22,
      h: 60 + hash2(i, 6, 2) * 100,
      look: i % 3,
    });
  }
  return out;
}

function furniture(): {
  bollards: Piece[];
  planters: Piece[];
  soil: Piece[];
  trunks: Piece[];
  crowns: Piece[];
  benches: Piece[];
  bins: Piece[];
  lampPoles: Piece[];
  lampHeads: Piece[];
  pools: Piece[];
  racks: Piece[];
  kerbs: Piece[];
  tactile: Piece[];
  paint: Piece[];
} {
  const out = {
    bollards: [] as Piece[],
    planters: [] as Piece[],
    soil: [] as Piece[],
    trunks: [] as Piece[],
    crowns: [] as Piece[],
    benches: [] as Piece[],
    bins: [] as Piece[],
    lampPoles: [] as Piece[],
    lampHeads: [] as Piece[],
    pools: [] as Piece[],
    racks: [] as Piece[],
    kerbs: [] as Piece[],
    tactile: [] as Piece[],
    paint: [] as Piece[],
  };
  /* The square across the road: planters with trees and benches, lamps. */
  for (const x of [-22, -8, 8, 22]) {
    for (const z of [ROAD_BACK + 12, ROAD_BACK + 26]) {
      out.planters.push({ at: [x, 0.3, z], size: [2.6, 0.6, 2.6] });
      out.soil.push({ at: [x, 0.58, z], size: [2.3, 0.06, 2.3] });
      out.trunks.push({ at: [x, 2.0, z], size: [0.2, 3.2, 0.2] });
      out.crowns.push({ at: [x, 4.8, z], size: [2.6, 2.2, 2.6] });
      out.crowns.push({ at: [x + 0.7, 4.2, z + 0.4], size: [1.8, 1.6, 1.8] });
      out.crowns.push({ at: [x - 0.6, 4.3, z - 0.5], size: [1.9, 1.6, 1.9] });
      out.benches.push({ at: [x + 2.6, 0.45, z], size: [0.5, 0.08, 2] });
    }
  }
  /* Bollards along the kerb, gapped at the crossing and the taxi rank. */
  for (let x = -46; x <= 46; x += 2.4) {
    if (Math.abs(x) < 4 || (x > 18 && x < 40)) continue;
    out.bollards.push({ at: [x, 0.45, ROAD_FRONT - 0.8], size: [0.2, 0.9, 0.2] });
  }
  /* Planters with young trees, benches facing them, in two rows. */
  for (const x of [-38, -26, 26, 38, -8, 8]) {
    const z = Math.abs(x) < 10 ? 18 : 13;
    out.planters.push({ at: [x, 0.3, z], size: [3.2, 0.6, 3.2] });
    out.soil.push({ at: [x, 0.58, z], size: [2.9, 0.06, 2.9] });
    out.trunks.push({ at: [x, 2.0, z], size: [0.22, 3.2, 0.22] });
    for (let k = 0; k < 5; k += 1) {
      const a = (k / 5) * Math.PI * 2;
      const r = 0.9 + hash2(k, Math.round(x), 7) * 0.4;
      const s = 1.6 + hash2(k, Math.round(x), 8) * 0.8;
      out.crowns.push({
        at: [
          x + Math.cos(a) * r * 0.7,
          4.4 + hash2(k, 2, Math.round(x)) * 0.9,
          z + Math.sin(a) * r * 0.7,
        ],
        size: [s, s * 0.85, s],
      });
    }
    out.crowns.push({ at: [x, 5.1, z], size: [2.2, 1.8, 2.2] });
    out.benches.push({ at: [x, 0.45, z + 2.4], size: [2.2, 0.08, 0.5] });
    out.benches.push({ at: [x, 0.8, z + 2.62], size: [2.2, 0.45, 0.06] });
  }
  for (const x of [-30, 14]) {
    for (const dx of [0, 0.55, 1.1])
      out.bins.push({ at: [x + dx, 0.5, 21], size: [0.45, 1, 0.45] });
  }
  /* Lamp columns along the forecourt and the far pavement, with their pools of light. */
  for (const x of [-44, -22, 0, 22, 44]) {
    for (const z of [ROAD_FRONT - 1.6, ROAD_BACK + 1.6]) {
      out.lampPoles.push({ at: [x, 3.5, z], size: [0.16, 7, 0.16] });
      out.lampPoles.push({
        at: [x, 6.95, z + (z < ROAD_BACK ? 0.7 : -0.7)],
        size: [0.1, 0.1, 1.5],
      });
      out.lampHeads.push({
        at: [x, 6.85, z + (z < ROAD_BACK ? 1.4 : -1.4)],
        size: [0.5, 0.12, 0.3],
      });
      out.pools.push({ at: [x, 0.03, z + (z < ROAD_BACK ? 1.4 : -1.4)], size: [9, 0.01, 9] });
    }
  }
  /* A cycle rack: hoops in a row. */
  for (let k = 0; k < 6; k += 1) {
    out.racks.push({ at: [-44 + k * 0.9, 0.45, 5], size: [0.06, 0.9, 0.7] });
  }
  /* The kerb, and the dropped kerb with tactile paving at the crossing. */
  out.kerbs.push({ at: [0, F.kerbHeight / 2 - 0.02, ROAD_FRONT], size: [300, F.kerbHeight, 0.3] });
  out.kerbs.push({ at: [0, F.kerbHeight / 2 - 0.02, ROAD_BACK], size: [300, F.kerbHeight, 0.3] });
  for (const z of [ROAD_FRONT - 0.9, ROAD_BACK + 0.9]) {
    out.tactile.push({ at: [0, 0.012, z], size: [6, 0.02, 1.2] });
  }
  /* Road paint: the centre line, the zebra, the taxi bays and their word. */
  for (let x = -150; x < 150; x += 6) {
    if (Math.abs(x) < 6) continue;
    out.paint.push({ at: [x + 1.5, -0.13, (ROAD_FRONT + ROAD_BACK) / 2], size: [3, 0.01, 0.15] });
  }
  for (let k = 0; k < 8; k += 1) {
    out.paint.push({ at: [0, -0.13, ROAD_FRONT + 1 + k * 1.8], size: [4, 0.01, 0.9] });
  }
  for (const x of [20, 26, 32, 38]) {
    out.paint.push({ at: [x, -0.13, ROAD_FRONT + 2.6], size: [0.12, 0.01, 2.4] });
  }
  out.paint.push({ at: [29, -0.13, ROAD_FRONT + 3.8], size: [18, 0.01, 0.12] });
  return out;
}

interface BuildingProps {
  readonly block: Block;
  readonly material: MeshStandardMaterial | undefined;
  /** Metres of one window bay across and one storey up. */
  readonly bay: readonly [number, number];
  /** Bays across and storeys up in one repeat of the facade texture. */
  readonly grid: readonly [number, number];
}

/** One stand-in block, its facade texture repeated so every window is a real size. */
function Building({ block, material, bay, grid }: BuildingProps): React.JSX.Element | null {
  const own = useMemo(() => {
    if (material === undefined) return null;
    const copy = material.clone();
    const across = block.w / (bay[0] * grid[0]);
    const up = block.h / (bay[1] * grid[1]);
    for (const key of ['map', 'emissiveMap'] as const) {
      const source = material[key];
      if (source === null) continue;
      const map = source.clone();
      map.repeat.set(across, up);
      map.needsUpdate = true;
      copy[key] = map;
    }
    return copy;
  }, [material, block.w, block.h, bay, grid]);
  if (own === null) return null;
  return (
    <mesh position={[block.x, block.h / 2, block.z]} material={own} castShadow receiveShadow>
      <boxGeometry args={[block.w, block.h, block.d]} />
    </mesh>
  );
}

interface SurroundingsProps {
  readonly materials: StationMaterials;
  readonly night: boolean;
}

export function Surroundings({ materials: m, night }: SurroundingsProps): React.JSX.Element {
  const all = useMemo(blocks, []);
  const far = useMemo(towers, []);
  const f = useMemo(furniture, []);
  const pillar = useMemo(() => platformSignTexture('1–8', RIVERSIDE_CENTRAL.colours.signBlue), []);
  const roofs = all.map((b): Piece => ({
    at: [b.x, b.h + 0.6, b.z],
    size: [b.w + 0.4, 1.2, b.d + 0.4],
  }));
  const plant = all
    .filter((_, i) => i % 2 === 0)
    .map((b, i): Piece => ({
      at: [b.x + (hash2(i, 0, 4) - 0.5) * b.w * 0.4, b.h + 1.8, b.z],
      size: [4, 2.4, 3],
    }));

  return (
    <group>
      {/* The forecourt in stone slabs, and the ground on every other side. */}
      <Slab
        at={[0, 0, ROAD_FRONT / 2]}
        width={F.width}
        depth={ROAD_FRONT}
        material={m.paving}
        tile={4.8}
      />
      {[-1, 1].map((side) => (
        <Slab
          key={side}
          at={[side * (F.width / 2 + 52), 0, (ROAD_FRONT + CUT_FRONT - 0.6) / 2]}
          width={104}
          depth={ROAD_FRONT - CUT_FRONT + 0.6}
          material={m.paving}
          tile={4.8}
        />
      ))}
      <Slab
        at={[0, 0, (CUT_BACK - 0.6 - 60) / 2]}
        width={300}
        depth={60 + CUT_BACK - 0.6}
        material={m.paving}
        tile={4.8}
      />
      <Slab at={[0, 0, ROAD_BACK + 30]} width={300} depth={60} material={m.paving} tile={4.8} />
      <Slab
        at={[0, -0.14, (ROAD_FRONT + ROAD_BACK) / 2]}
        width={300}
        depth={F.road}
        material={m.asphalt}
        tile={6}
      />
      {/* The ground out to the horizon, under the skyline. */}
      <mesh
        position={[0, -0.3, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={m.asphalt}
        receiveShadow
      >
        <planeGeometry args={[1400, 1400]} />
      </mesh>
      <Many pieces={f.kerbs} material={m.kerb} />
      <Many pieces={f.tactile} material={m.tactile} castShadow={false} />
      <Many pieces={f.paint} material={m.roadPaint} castShadow={false} receiveShadow />
      <Many pieces={f.bollards} material={m.darkMetal} />
      <Many pieces={f.planters} material={m.planter} />
      <Many pieces={f.soil} material={m.soil} castShadow={false} />
      <Many pieces={f.trunks} material={m.bark} shape="rod" />
      <Many pieces={f.crowns} material={m.leaf} shape="ball" />
      <Many pieces={f.benches} material={m.timber} />
      <Many pieces={f.bins} material={m.darkMetal} />
      <Many pieces={f.lampPoles} material={m.darkMetal} />
      <Many pieces={f.lampHeads} material={m.lampHead} castShadow={false} />
      {night && (
        <Many pieces={f.pools} material={m.glow} castShadow={false} receiveShadow={false} />
      )}
      <Many pieces={f.racks} material={m.stainless} />
      {/* The signage pillar at the crossing, lit. */}
      <group position={[5.5, 0, ROAD_FRONT - 3]}>
        <mesh position={[0, 1.6, 0]} material={m.darkMetal} castShadow>
          <boxGeometry args={[0.9, 3.2, 0.5]} />
        </mesh>
        {pillar !== null &&
          [1, -1].map((face) => (
            <mesh
              key={face}
              position={[0, 2.5, face * 0.26]}
              rotation={[0, face > 0 ? 0 : Math.PI, 0]}
            >
              <planeGeometry args={[0.8, 0.25]} />
              <meshStandardMaterial
                map={pillar}
                emissive="#ffffff"
                emissiveMap={pillar}
                emissiveIntensity={night ? 1 : 0.4}
              />
            </mesh>
          ))}
      </group>
      {/* The taxi rank sign. */}
      <mesh position={[40.5, 1.6, ROAD_FRONT - 1]} material={m.darkMetal} castShadow>
        <boxGeometry args={[0.1, 3.2, 0.1]} />
      </mesh>
      <mesh position={[40.5, 3, ROAD_FRONT - 0.94]} material={m.lampHead}>
        <boxGeometry args={[1, 0.5, 0.04]} />
      </mesh>
      {/* The bus station canopy to the east, over its bays. */}
      <group position={[70, 0, ROAD_FRONT - 12]}>
        <mesh position={[0, 5.2, 0]} material={m.roof} castShadow receiveShadow>
          <boxGeometry args={[34, 0.3, 9]} />
        </mesh>
        <mesh position={[0, 5.0, 0]} material={m.soffit}>
          <boxGeometry args={[33.6, 0.08, 8.6]} />
        </mesh>
        {[-15, -5, 5, 15].map((x) => (
          <mesh key={x} position={[x, 2.5, -3.5]} material={m.steel} castShadow>
            <cylinderGeometry args={[0.18, 0.18, 5, 12]} />
          </mesh>
        ))}
      </group>
      {all.map((b, i) => (
        <Building key={i} block={b} material={m.facades[b.look]} bay={[4.5, 3.5]} grid={[4, 6]} />
      ))}
      <Many pieces={roofs} material={m.fascia} />
      <Many pieces={plant} material={m.stainless} />
      {far.map((b, i) => (
        <Building key={i} block={b} material={m.towers[b.look]} bay={[4, 3.8]} grid={[6, 12]} />
      ))}
    </group>
  );
}
