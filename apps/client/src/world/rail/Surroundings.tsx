/**
 * What stands round Riverside Central so no view ends in a void: the
 * forecourt (stone slabs, a dropped kerb with tactile paving at the
 * crossing, bollards, planters with young trees, benches, bins in threes, a
 * cycle rack, lamp columns, a lit signage pillar, the taxi rank), the road
 * with its markings and a zebra, and the bus station canopy to the east.
 * The blocks and the skyline are the city's tower kit (`stationCity.ts`).
 *
 * The forecourt furniture is this lane's until Lane 21's road kit lands.
 */

import { useMemo } from 'react';
import { PlaneGeometry } from 'three';
import { REST, RIVERSIDE_CENTRAL, STATION_CITY } from '@roomate/content';
import { Many, Slab, type Piece } from './parts.tsx';
import { hash2 } from './railTextures.ts';
import type { StationMaterials } from './stationMaterials.ts';
import { platformSignTexture } from './signTextures.ts';
import { STATION_BLOCK_FEET } from './stationCity.ts';

/** How high the square's and the forecourt's benches are sat on, metres. */
const SEAT_M = REST.seat.cut.cushionM;

const L = STATION_CITY.lamps;
/**
 * A pool of lamp light: a flat unit square of its own, not the unit box,
 * so the batch keeps its 0 to 1 texture coordinates and the pool's soft
 * round map covers it once instead of tiling every metre into dots.
 */
const POOL = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

const F = RIVERSIDE_CENTRAL.forecourt;
const P = RIVERSIDE_CENTRAL.platforms;
const ROAD_FRONT = F.depth;
const ROAD_BACK = F.depth + F.road;
const CUT_FRONT = P.tracks[0] + 1.8;
const CUT_BACK = P.tracks[3] - 1.9;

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
  bands: Piece[];
  pavements: Piece[];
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
    bands: [] as Piece[],
    pavements: [] as Piece[],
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
      out.benches.push({ at: [x + 2.6, SEAT_M / 2, z], size: [0.4, SEAT_M, 2] });
      out.pools.push({ at: [x, 0.62, z], size: [L.treePoolM, 0.01, L.treePoolM] });
    }
  }
  /* Bollards along the kerb, gapped at the crossing and the taxi rank. */
  for (let x = -46; x <= 46; x += 2.4) {
    if (Math.abs(x) < 4 || (x > 18 && x < 40)) continue;
    out.bollards.push({ at: [x, 0.45, ROAD_FRONT - 0.8], size: [0.2, 0.9, 0.2] });
  }
  /* Planters with young trees, benches facing them, in two rows. */
  /* One aligned row, on the 12 m rhythm, clear of the three doorways and the crossing. */
  for (const x of [-36, -24, -12, 12, 24, 36]) {
    const z = 14;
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
    out.pools.push({ at: [x, 0.62, z], size: [L.treePoolM, 0.01, L.treePoolM] });
    out.benches.push({ at: [x, SEAT_M / 2, z + 2.4], size: [2.2, SEAT_M, 0.4] });
    out.benches.push({ at: [x, SEAT_M + 0.25, z + 2.62], size: [2.2, 0.4, 0.06] });
  }
  for (const x of [-30, 14]) {
    for (const dx of [0, 0.55, 1.1])
      out.bins.push({ at: [x + dx, 0.5, 21], size: [0.45, 1, 0.45] });
  }
  /* Lamp columns down both kerbs of the road, with their pools of light. */
  const lamp = (x: number, z: number, armX: number, armZ: number, ground = 0.03): void => {
    out.lampPoles.push({ at: [x, 3.5, z], size: [0.16, 7, 0.16] });
    out.lampPoles.push({
      at: [x + armX * 0.7, 6.95, z + armZ * 0.7],
      size: [armX === 0 ? 0.1 : 1.5, 0.1, armZ === 0 ? 0.1 : 1.5],
    });
    out.lampHeads.push({ at: [x + armX * 1.4, 6.85, z + armZ * 1.4], size: [0.5, 0.12, 0.5] });
    out.pools.push({
      at: [x + armX * 1.4, ground, z + armZ * 1.4],
      size: [L.poolM, 0.01, L.poolM],
    });
  };
  for (let x = -L.reachM; x <= L.reachM; x += L.pitchM) {
    lamp(x, ROAD_FRONT - 1.6, 0, 1);
    lamp(x, ROAD_BACK + 1.6, 0, -1);
  }
  /* Every block stands on its own pavement, a lamp at each corner. */
  const P_OUT = STATION_CITY.pavementM;
  for (const foot of STATION_BLOCK_FEET) {
    let z0 = foot.z - foot.d / 2 - P_OUT;
    let z1 = foot.z + foot.d / 2 + P_OUT;
    /* A pavement stops at the road's kerb and at the cutting's edge. */
    if (z0 < ROAD_FRONT && z1 > ROAD_FRONT && foot.z < ROAD_FRONT) z1 = ROAD_FRONT;
    if (z0 < ROAD_BACK && z1 > ROAD_BACK && foot.z > ROAD_BACK) z0 = ROAD_BACK;
    if (z0 < CUT_BACK && z1 > CUT_BACK && foot.z < CUT_BACK) z1 = CUT_BACK;
    const x0 = foot.x - foot.w / 2 - P_OUT;
    const x1 = foot.x + foot.w / 2 + P_OUT;
    out.pavements.push({
      at: [(x0 + x1) / 2, 0.07, (z0 + z1) / 2],
      size: [x1 - x0, 0.14, z1 - z0],
    });
    for (const [x, sx] of [
      [x0 + 0.8, -1],
      [x1 - 0.8, 1],
    ] as const) {
      for (const z of [z0 + 0.8, z1 - 0.8]) lamp(x, z, sx, 0, 0.17);
    }
  }
  /* Darker stone bands across the forecourt and the square, on the 6 m rhythm. */
  for (let x = -48; x <= 48; x += 6) {
    out.bands.push({ at: [x, 0.012, ROAD_FRONT / 2 + 1], size: [0.45, 0.02, ROAD_FRONT - 4] });
    out.bands.push({ at: [x, 0.012, ROAD_BACK + 19], size: [0.45, 0.02, 34] });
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

interface SurroundingsProps {
  readonly materials: StationMaterials;
  readonly night: boolean;
}

export function Surroundings({ materials: m, night }: SurroundingsProps): React.JSX.Element {
  const f = useMemo(furniture, []);
  const pillar = useMemo(() => platformSignTexture('1–8', RIVERSIDE_CENTRAL.colours.signBlue), []);

  return (
    <group>
      {/* The forecourt in stone slabs, and the ground on every other side. */}
      <Slab at={[0, 0, ROAD_FRONT / 2]} width={F.width} depth={ROAD_FRONT} material={m.paving} />
      {[-1, 1].map((side) => (
        <Slab
          key={side}
          at={[side * (F.width / 2 + 52), 0, (ROAD_FRONT + CUT_FRONT - 0.6) / 2]}
          width={104}
          depth={ROAD_FRONT - CUT_FRONT + 0.6}
          material={m.paving}
        />
      ))}
      <Slab
        at={[0, 0, (CUT_BACK - 0.6 - 60) / 2]}
        width={300}
        depth={60 + CUT_BACK - 0.6}
        material={m.paving}
      />
      <Slab at={[0, 0, ROAD_BACK + 30]} width={300} depth={60} material={m.paving} />
      <Slab
        at={[0, -0.14, (ROAD_FRONT + ROAD_BACK) / 2]}
        width={300}
        depth={F.road}
        material={m.asphalt}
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
      <Many pieces={f.pavements} material={m.kerb} castShadow={false} receiveShadow />
      <Many pieces={f.bands} material={m.plinth} castShadow={false} receiveShadow />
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
        <Many
          pieces={f.pools}
          geometry={POOL}
          material={m.glow}
          castShadow={false}
          receiveShadow={false}
        />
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
    </group>
  );
}
