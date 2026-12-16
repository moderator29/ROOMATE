/**
 * The ground of the seafront: the coast road between the seawall and the
 * line, the beach road climbing over the crossing to meet it, kerbs, worn
 * paint, the promenade on the seawall with its railing and lamps, and the
 * traffic signal at the junction beyond.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Mesh } from 'three';
import { COAST_BEACH, COAST_LAYOUT } from '@roomate/content';
import type { CrossingState } from '@roomate/sim';
import { Many, type Piece } from '../rail/parts.tsx';
import { Segments, Tiled, tiledBoxGeometry, type Segment } from './coastParts.tsx';
import type { CoastMaterials } from './coastMaterials.ts';

const L = COAST_LAYOUT;
const C = L.crossing;
const ROAD_W = C.centreX - C.roadWidth / 2;
const ROAD_E = C.centreX + C.roadWidth / 2;
const INLAND_END = 90;
const DECK = L.railTop - 0.004;
const RAMP_SEA: [number, number] = [L.coastRoad.landKerbZ, -2.4];
const RAMP_LAND: [number, number] = [2.4, 5.6];
const CENTRE_Z = (L.coastRoad.seaKerbZ + L.coastRoad.landKerbZ) / 2;

/** A sloped strip of road across x [a,b], rising from `low` at z0 to `high` at z1. */
function Ramp({
  x,
  z,
  low,
  high,
  material,
}: {
  readonly x: [number, number];
  readonly z: [number, number];
  readonly low: number;
  readonly high: number;
  readonly material: CoastMaterials['asphalt'];
}): React.JSX.Element {
  const run = z[1] - z[0];
  const rise = high - low;
  const length = Math.hypot(run, rise);
  const geometry = useMemo(() => tiledBoxGeometry(x[1] - x[0], 0.3, length, 6), [x, length]);
  return (
    <mesh
      geometry={geometry}
      position={[(x[0] + x[1]) / 2, (low + high) / 2 - 0.15, (z[0] + z[1]) / 2]}
      rotation={[-Math.atan2(rise, run), 0, 0]}
      material={material}
      receiveShadow
    />
  );
}

interface Marks {
  readonly white: Piece[];
  readonly yellow: Piece[];
  readonly kerbs: Piece[];
  readonly posts: Piece[];
  readonly lampHeads: Piece[];
}

function marks(): Marks {
  const out: Marks = { white: [], yellow: [], kerbs: [], posts: [], lampHeads: [] };
  const from = L.trackFrom;
  const to = L.trackTo;
  const y = 0.004;
  /* Coast road edge lines and a dashed centre line, broken at the junction. */
  for (const [a, b] of [
    [from, ROAD_W - 1.5],
    [ROAD_E + 1.5, to],
  ] as const) {
    out.white.push({
      at: [(a + b) / 2, y, L.coastRoad.seaKerbZ + 0.45],
      size: [b - a, 0.01, 0.15],
    });
    out.white.push({
      at: [(a + b) / 2, y, L.coastRoad.landKerbZ - 0.45],
      size: [b - a, 0.01, 0.15],
    });
    out.yellow.push({ at: [(a + b) / 2, y, CENTRE_Z - 0.09], size: [b - a, 0.01, 0.12] });
    out.yellow.push({ at: [(a + b) / 2, y, CENTRE_Z + 0.09], size: [b - a, 0.01, 0.12] });
  }
  out.white.push({
    at: [(ROAD_W + ROAD_E) / 2, y, L.coastRoad.seaKerbZ + 0.45],
    size: [ROAD_E - ROAD_W + 3, 0.01, 0.15],
  });
  /* Beach road: a stop line before the crossing, edge lines, a dashed centre, and a give-way bar at the junction. */
  out.white.push({
    at: [(C.centreX + ROAD_E) / 2, y, 7.6],
    size: [C.roadWidth / 2 - 0.2, 0.01, 0.4],
  });
  out.white.push({
    at: [(ROAD_W + C.centreX) / 2, y, -5.2],
    size: [C.roadWidth / 2 - 0.2, 0.01, 0.3],
  });
  for (let z = 9.5; z < INLAND_END; z += 6) {
    out.white.push({ at: [C.centreX, y, z + 1.5], size: [0.13, 0.01, 3] });
  }
  for (const x of [ROAD_W + 0.35, ROAD_E - 0.35]) {
    out.white.push({ at: [x, y, (6 + INLAND_END) / 2], size: [0.13, 0.01, INLAND_END - 6] });
  }
  /* Kerbs: coast road both sides (gapped at the junction), beach road both sides inland of the crossing. */
  for (const [a, b] of [
    [from, ROAD_W - 1.2],
    [ROAD_E + 1.2, to],
  ] as const) {
    out.kerbs.push({
      at: [(a + b) / 2, 0.06, L.coastRoad.landKerbZ + 0.15],
      size: [b - a, 0.16, 0.3],
    });
  }
  out.kerbs.push({ at: [0, 0.08, L.coastRoad.seaKerbZ - 0.15], size: [to - from, 0.18, 0.3] });
  for (const x of [ROAD_W - 0.15, ROAD_E + 0.15]) {
    out.kerbs.push({ at: [x, 0.08, (6 + INLAND_END) / 2], size: [0.3, 0.18, INLAND_END - 6] });
  }
  /* Promenade lamp posts every 24 m, the arm over the road. */
  for (let x = from + 10; x < to; x += 24) {
    out.posts.push({ at: [x, 0.15 + 2.9, L.coastRoad.seaKerbZ - 0.6], size: [0.14, 5.8, 0.14] });
    out.posts.push({ at: [x, 5.9, L.coastRoad.seaKerbZ + 0.1], size: [0.08, 0.08, 1.5] });
    out.lampHeads.push({ at: [x, 5.82, L.coastRoad.seaKerbZ + 0.75], size: [0.28, 0.1, 0.5] });
  }
  return out;
}

/**
 * The railing along the seawall edge, open where the steps go down to the
 * beach (`beach/BeachSteps.tsx`). The line's own timber fence is `TownStreet.tsx`'s.
 */
function fences(): { rails: Segment[]; posts: Piece[] } {
  const rails: Segment[] = [];
  const posts: Piece[] = [];
  const edge = L.seawall.edgeZ + 0.25;
  const gap = COAST_BEACH.walkwayWidth / 2 + 0.5;
  const cuts = [...COAST_BEACH.stepsX].sort((a, b) => a - b);
  const spans: [number, number][] = [];
  let from: number = L.trackFrom;
  for (const x of cuts) {
    spans.push([from, x - gap]);
    from = x + gap;
  }
  spans.push([from, L.trackTo]);
  for (const [a, b] of spans) {
    for (const h of [0.55, 1.05]) {
      rails.push({ from: [a, 0.15 + h, edge], to: [b, 0.15 + h, edge], thickness: 0.05 });
    }
    posts.push({ at: [b, 0.15 + 0.53, edge], size: [0.06, 1.06, 0.06] });
    for (let x = a; x < b; x += 2.4) {
      posts.push({ at: [x, 0.15 + 0.53, edge], size: [0.06, 1.06, 0.06] });
    }
  }
  return { rails, posts };
}

/**
 * The junction's traffic signal beyond the crossing, facing the beach road.
 * It holds the beach road at red while the crossing warns, so nobody is
 * waved on to a closed deck, and shows green otherwise.
 */
function Signal({
  at,
  materials: m,
  crossingRef,
}: {
  readonly at: readonly [number, number, number];
  readonly materials: CoastMaterials;
  readonly crossingRef: { readonly current: CrossingState };
}): React.JSX.Element {
  const lamps = useRef<(Mesh | null)[]>([]);
  useFrame(() => {
    const green = !crossingRef.current.warning;
    const [red, , go] = lamps.current;
    if (red) red.material = green ? m.lampOff : m.lampRed;
    if (go) go.material = green ? m.lampGreen : m.lampOff;
  });
  return (
    <group position={[at[0], at[1], at[2]]}>
      <mesh position={[0, 2.4, 0]} material={m.galvanised} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 4.8, 10]} />
      </mesh>
      <mesh position={[-1.4, 4.7, 0]} rotation={[0, 0, Math.PI / 2]} material={m.galvanised}>
        <cylinderGeometry args={[0.05, 0.05, 2.8, 8]} />
      </mesh>
      <group position={[-2.6, 4.2, 0.12]}>
        <mesh material={m.steelDark} castShadow>
          <boxGeometry args={[0.34, 1.0, 0.26]} />
        </mesh>
        {[0.3, 0, -0.3].map((y, i) => (
          <group key={y} position={[0, y, 0.14]}>
            <mesh
              ref={(mesh) => {
                lamps.current[i] = mesh;
              }}
              userData={{ live: true }}
              rotation={[Math.PI / 2, 0, 0]}
              material={m.lampOff}
            >
              <cylinderGeometry args={[0.1, 0.1, 0.02, 16]} />
            </mesh>
            <mesh position={[0, 0.08, 0.08]} material={m.steelDark}>
              <boxGeometry args={[0.26, 0.02, 0.16]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

export function Roads({
  materials: m,
  crossingRef,
}: {
  readonly materials: CoastMaterials;
  readonly crossingRef: { readonly current: CrossingState };
}): React.JSX.Element {
  const paint = useMemo(marks, []);
  const fence = useMemo(fences, []);
  const span = L.trackTo - L.trackFrom;
  const roadDepth = L.coastRoad.landKerbZ - L.coastRoad.seaKerbZ;
  return (
    <group>
      {/* The coast road. */}
      <Tiled
        at={[0, -0.1, (L.coastRoad.seaKerbZ + L.coastRoad.landKerbZ) / 2]}
        size={[span, 0.2, roadDepth]}
        tile={6}
        material={m.asphalt}
      />
      {/* The beach road inland of the crossing, and its two ramps up to the deck. */}
      <Tiled
        at={[C.centreX, -0.1, (RAMP_LAND[1] + INLAND_END) / 2]}
        size={[C.roadWidth, 0.2, INLAND_END - RAMP_LAND[1]]}
        tile={6}
        material={m.asphalt}
      />
      <Ramp x={[ROAD_W, ROAD_E]} z={RAMP_SEA} low={0} high={DECK} material={m.asphalt} />
      <Ramp x={[ROAD_W, ROAD_E]} z={RAMP_LAND} low={DECK} high={0} material={m.asphalt} />
      {/* Pavements either side of the beach road, inland. */}
      {[ROAD_W - 1.8, ROAD_E + 1.8].map((x) => (
        <Tiled
          key={x}
          at={[x, 0.06, (RAMP_LAND[1] + INLAND_END) / 2]}
          size={[3.3, 0.12, INLAND_END - RAMP_LAND[1]]}
          tile={2}
          material={m.paving}
        />
      ))}
      {/* The verge between the coast road and the ballast. */}
      <Tiled
        at={[0, 0.02, (L.coastRoad.landKerbZ - 2.3) / 2]}
        size={[span, 0.04, -2.3 - L.coastRoad.landKerbZ]}
        tile={2}
        material={m.concrete}
      />
      {/* The promenade on the seawall, the wall's coping and its face down to the shore. */}
      <Tiled
        at={[0, 0.05, (L.seawall.topZ + L.seawall.edgeZ) / 2]}
        size={[span, 0.2, L.seawall.topZ - L.seawall.edgeZ]}
        tile={2}
        material={m.paving}
      />
      <Tiled
        at={[0, -1.4, L.seawall.edgeZ - 0.3]}
        size={[span, 3.2, 0.6]}
        tile={2}
        material={m.seawall}
      />
      <Tiled
        at={[0, 0.2, L.seawall.edgeZ + 0.1]}
        size={[span, 0.14, 0.4]}
        tile={2}
        material={m.kerb}
      />
      <Many pieces={paint.white} material={m.paintWhite} castShadow={false} />
      <Many pieces={paint.yellow} material={m.paintYellow} castShadow={false} />
      <Many pieces={paint.kerbs} material={m.kerb} />
      <Many pieces={paint.posts} material={m.galvanised} />
      <Many pieces={paint.lampHeads} material={m.streetLamp} castShadow={false} />
      <Segments segments={fence.rails} material={m.galvanised} round />
      <Many pieces={fence.posts} material={m.galvanised} />
      <Signal
        at={[ROAD_E + 2.4, 0.15, L.coastRoad.seaKerbZ - 0.7]}
        materials={m}
        crossingRef={crossingRef}
      />
    </group>
  );
}
