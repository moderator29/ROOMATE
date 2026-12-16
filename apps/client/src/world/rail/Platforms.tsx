/**
 * The platforms: two islands in a cutting behind the hall, each with a
 * yellow tactile edge, a white safety line, a long canopy with light strips,
 * glass shelters, benches, bins, help points, platform screens showing their
 * own departures, number signs at both ends, the driver's mirror and the
 * stop marker. The tracks run on sleepers on ballast under overhead wires,
 * from a tunnel portal at one end to another at the other, so a train
 * arrives from somewhere and leaves to somewhere.
 */

import { useMemo } from 'react';
import {
  RIVERSIDE_CENTRAL,
  RIVERSIDE_TRACKS,
  riversidePlatformSigns,
  tailwayLine,
} from '@roomate/content';
import { Many, Slab, addBench, type BenchParts, type Piece } from './parts.tsx';
import type { StationMaterials } from './stationMaterials.ts';
import { DepartureBoard } from './Concourse.tsx';
import { platformSignTexture } from './signTextures.ts';
import { PlatformGates } from './PlatformGates.tsx';
import { SignKit } from '../wayfinding/SignKit.tsx';

const PLATFORM_SIGNS = riversidePlatformSigns();

const P = RIVERSIDE_CENTRAL.platforms;
const C = RIVERSIDE_CENTRAL.colours;
const HALL_BACK = -RIVERSIDE_CENTRAL.hall.depth;

/** Rail top, below the platform surface. */
export const RAIL_TOP = -P.height;
const BED = RAIL_TOP - 0.35;
/** Where the cutting goes into tunnel at each end. */
export const PORTAL_X = 112;
const TRACK_END = PORTAL_X + 30;
const CUT_FRONT = P.tracks[0] + 1.8;
const CUT_BACK = P.tracks[3] - 1.9;
/** The underside of the street deck over each portal, and the street on it. */
const PORTAL_SOFFIT = RAIL_TOP + 5.4;
const STREET_OVER = PORTAL_SOFFIT + 0.9;

/** Each track: the line on it, which way it runs, its platform and the stop mark. */
export const TRACKS = RIVERSIDE_TRACKS;

/** Where the cab stops: the marker near the far end of the platform. */
export const STOP_X = 50;

function trackParts(): { rails: Piece[]; sleepers: Piece[]; ballast: Piece[] } {
  const rails: Piece[] = [];
  const sleepers: Piece[] = [];
  const ballast: Piece[] = [];
  for (const track of TRACKS) {
    for (const side of [-1, 1]) {
      rails.push({
        at: [0, RAIL_TOP - 0.075, track.z + (side * (P.gauge + 0.07)) / 2],
        size: [TRACK_END * 2, 0.15, 0.07],
      });
    }
    ballast.push({ at: [0, BED + 0.1, track.z], size: [TRACK_END * 2, 0.3, 3.4] });
    for (let x = -TRACK_END; x <= TRACK_END; x += 0.65) {
      sleepers.push({ at: [x, RAIL_TOP - 0.22, track.z], size: [0.26, 0.16, 2.6] });
    }
  }
  return { rails, sleepers, ballast };
}

function overhead(): { masts: Piece[]; arms: Piece[]; wires: Piece[] } {
  const masts: Piece[] = [];
  const arms: Piece[] = [];
  const wires: Piece[] = [];
  const wireY = RAIL_TOP + 4.7;
  for (const track of TRACKS) {
    wires.push({ at: [0, wireY, track.z], size: [TRACK_END * 2, 0.02, 0.02] });
    wires.push({ at: [0, wireY + 1.1, track.z], size: [TRACK_END * 2, 0.02, 0.02] });
  }
  /* Masts on the retaining walls and on the wall between the pairs, every 30 m. */
  for (let x = -100; x <= 100; x += 30) {
    for (const [z, reach, towards] of [
      [CUT_FRONT + 0.4, 2.6, -1],
      [-47, 4.8, 0],
      [CUT_BACK - 0.4, 2.6, 1],
    ] as const) {
      masts.push({ at: [x, (BED + wireY + 1.6) / 2, z], size: [0.22, wireY + 1.6 - BED, 0.22] });
      if (towards === 0) {
        arms.push({ at: [x, wireY + 0.9, z], size: [0.08, 0.08, reach * 2] });
      } else {
        arms.push({ at: [x, wireY + 0.9, z + (towards * reach) / 2], size: [0.08, 0.08, reach] });
      }
    }
  }
  return { masts, arms, wires };
}

function islandParts(): {
  tactile: Piece[];
  coping: Piece[];
  lines: Piece[];
  roofs: Piece[];
  soffits: Piece[];
  fascia: Piece[];
  columns: Piece[];
  strips: Piece[];
  benches: BenchParts;
  shelters: Piece[];
  bins: Piece[];
  help: Piece[];
  posts: Piece[];
  marker: Piece[];
  mirrors: Piece[];
  stairGlass: Piece[];
  stairRoof: Piece[];
} {
  const out = {
    tactile: [] as Piece[],
    coping: [] as Piece[],
    lines: [] as Piece[],
    roofs: [] as Piece[],
    soffits: [] as Piece[],
    fascia: [] as Piece[],
    columns: [] as Piece[],
    strips: [] as Piece[],
    benches: { frame: [], slats: [] } as BenchParts,
    shelters: [] as Piece[],
    bins: [] as Piece[],
    help: [] as Piece[],
    posts: [] as Piece[],
    marker: [] as Piece[],
    mirrors: [] as Piece[],
    stairGlass: [] as Piece[],
    stairRoof: [] as Piece[],
  };
  const half = P.width / 2;
  P.islands.forEach((z, index) => {
    for (const side of [-1, 1]) {
      /* The coping stone: a lighter lip that oversails the track by a hand's width. */
      out.coping.push({ at: [0, -0.06, z + side * (half + 0.04)], size: [P.length, 0.12, 0.34] });
      const edge = z + side * (half - P.tactileWidth / 2);
      out.tactile.push({ at: [0, 0.006, edge], size: [P.length, 0.012, P.tactileWidth] });
      const line = z + side * (half - P.safetyLine);
      out.lines.push({ at: [0, 0.008, line], size: [P.length, 0.014, 0.1] });
      out.mirrors.push({
        at: [side * (P.length / 2 - 1), 2.2, z + side * 2.6],
        size: [0.05, 0.8, 0.6],
      });
      out.marker.push({
        at: [side * STOP_X, 0.7, z + side * (half - 1.1)],
        size: [0.06, 1.4, 0.06],
      });
      out.marker.push({
        at: [side * STOP_X, 1.45, z + side * (half - 1.1)],
        size: [0.4, 0.4, 0.04],
      });
    }
    out.roofs.push({ at: [0, P.canopyHeight, z], size: [90, 0.22, 6.2] });
    out.soffits.push({ at: [0, P.canopyHeight - 0.13, z], size: [89.6, 0.04, 5.9] });
    out.fascia.push({ at: [0, P.canopyHeight - 0.1, z - 3.1], size: [90, 0.42, 0.12] });
    out.fascia.push({ at: [0, P.canopyHeight - 0.1, z + 3.1], size: [90, 0.42, 0.12] });
    for (const dz of [-1.6, 1.6]) {
      out.strips.push({ at: [0, P.canopyHeight - 0.16, z + dz], size: [88, 0.04, 0.22] });
    }
    for (let x = -40; x <= 40; x += 10) {
      out.columns.push({ at: [x, P.canopyHeight / 2, z], size: [0.28, P.canopyHeight, 0.28] });
    }
    for (const x of [-35, -15, 5, 25, 45]) {
      addBench(out.benches, x, z, 2.2);
    }
    for (const x of [-30, 20]) {
      out.shelters.push({ at: [x, 1.25, z - 0.9], size: [4, 2.5, 0.04] });
      out.shelters.push({ at: [x - 2, 1.25, z - 0.3], size: [0.04, 2.5, 1.2] });
      out.shelters.push({ at: [x + 2, 1.25, z - 0.3], size: [0.04, 2.5, 1.2] });
      addBench(out.benches, x, z - 0.6, 3.6);
    }
    for (const x of [-42, -2, 38]) {
      for (const dx of [0, 0.5, 1]) {
        out.bins.push({ at: [x + dx, 0.5, z + 1.6], size: [0.42, 1, 0.42] });
      }
    }
    out.help.push({ at: [-8, 0.8, z + 1.8], size: [0.35, 1.6, 0.25] });
    for (const x of [-P.length / 2 + 2, P.length / 2 - 2]) {
      out.posts.push({ at: [x, 1.4, z], size: [0.12, 2.8, 0.12] });
    }
    /* The stair head up from the subway, glazed, with a small roof. */
    const sx = index === 0 ? -10 : 10;
    out.stairGlass.push({ at: [sx, 0.55, z - 1.7], size: [5.6, 1.1, 0.04] });
    out.stairGlass.push({ at: [sx, 0.55, z + 1.7], size: [5.6, 1.1, 0.04] });
    out.stairGlass.push({ at: [sx - 2.8, 0.55, z], size: [0.04, 1.1, 3.4] });
    out.stairRoof.push({ at: [sx, 3.2, z], size: [6, 0.15, 3.8] });
  });
  return out;
}

interface PlatformsProps {
  readonly materials: StationMaterials;
  readonly minuteRef: { readonly current: number };
  /** The track whose train is held with its doors open (the interior view). */
  readonly parkedTrack?: number | undefined;
}

export function Platforms({
  materials: m,
  minuteRef,
  parkedTrack,
}: PlatformsProps): React.JSX.Element {
  const track = useMemo(trackParts, []);
  const wires = useMemo(overhead, []);
  const island = useMemo(islandParts, []);
  const signs = useMemo(
    () => [platformSignTexture('3  4', C.signBlue), platformSignTexture('1  2', C.signBlue)],
    [],
  );
  const walls = useMemo<Piece[]>(() => {
    const out: Piece[] = [];
    /* The cutting's walls, the wall between the two pairs and the trench floor. */
    out.push({ at: [0, (BED + 0) / 2, CUT_FRONT + 0.3], size: [TRACK_END * 2, -BED, 0.6] });
    out.push({ at: [0, (BED + 0) / 2, CUT_BACK - 0.3], size: [TRACK_END * 2, -BED, 0.6] });
    out.push({ at: [0, (BED + 0.4) / 2, -47], size: [TRACK_END * 2, 0.4 - BED, 4.4] });
    for (const z of P.islands) {
      out.push({ at: [0, (BED + 0) / 2 - 0.05, z], size: [P.length, -BED - 0.1, P.width - 0.3] });
    }
    /*
     * Tunnel portals: the street crosses the cutting on a deck at each end,
     * on piers between the tracks, and the line goes under it into the dark.
     */
    const width = CUT_FRONT - CUT_BACK + 1.4;
    const middle = (CUT_FRONT + CUT_BACK) / 2;
    for (const side of [-1, 1]) {
      out.push({
        at: [side * PORTAL_X, (PORTAL_SOFFIT + STREET_OVER) / 2, middle],
        size: [1.4, STREET_OVER - PORTAL_SOFFIT, width],
      });
      for (const z of [P.islands[0], -47, P.islands[1]]) {
        out.push({
          at: [side * PORTAL_X, (BED + PORTAL_SOFFIT) / 2, z],
          size: [1.4, PORTAL_SOFFIT - BED, 2.2],
        });
      }
    }
    return out;
  }, []);
  const tunnels = useMemo<Piece[]>(
    () =>
      [-1, 1].map((side): Piece => ({
        at: [side * (PORTAL_X + 15.8), (BED + PORTAL_SOFFIT) / 2, (CUT_FRONT + CUT_BACK) / 2],
        size: [30, PORTAL_SOFFIT - BED, CUT_FRONT - CUT_BACK],
      })),
    [],
  );
  const fences = useMemo<Piece[]>(
    () => [
      { at: [0, 0.9, HALL_BACK - 1.9], size: [TRACK_END * 2, 1.8, 0.04] },
      { at: [0, 0.9, CUT_BACK - 0.6], size: [TRACK_END * 2, 1.8, 0.04] },
    ],
    [],
  );

  return (
    <group>
      {P.islands.map((z) => (
        <Slab
          key={z}
          at={[0, 0, z]}
          width={P.length}
          depth={P.width}
          thickness={0.3}
          material={m.concrete}
        />
      ))}
      <Slab
        at={[0, BED, (CUT_FRONT + CUT_BACK) / 2]}
        width={TRACK_END * 2}
        depth={CUT_FRONT - CUT_BACK}
        material={m.ballast}
      />
      {/* The strip of ground between the hall and the cutting. */}
      <Slab
        at={[0, 0, (HALL_BACK + CUT_FRONT) / 2 + 0.3]}
        width={TRACK_END * 2}
        depth={HALL_BACK - CUT_FRONT - 0.6}
        material={m.paving}
      />
      <Many pieces={walls} material={m.concrete} />
      <Many pieces={tunnels} material={m.rubber} castShadow={false} />
      {[-1, 1].map((side) => (
        <Slab
          key={side}
          at={[side * (PORTAL_X + 16), STREET_OVER, (CUT_FRONT + CUT_BACK) / 2]}
          width={32}
          depth={CUT_FRONT - CUT_BACK + 1.4}
          thickness={STREET_OVER - PORTAL_SOFFIT}
          material={m.asphalt}
        />
      ))}
      <Many pieces={fences} material={m.glass} castShadow={false} />
      <Many pieces={track.ballast} material={m.ballast} castShadow={false} />
      <Many pieces={track.sleepers} material={m.sleeper} castShadow={false} />
      <Many pieces={track.rails} material={m.rail} castShadow={false} />
      <Many pieces={wires.masts} material={m.darkMetal} />
      <Many pieces={wires.arms} material={m.darkMetal} castShadow={false} />
      <Many pieces={wires.wires} material={m.rubber} castShadow={false} />
      <Many pieces={island.tactile} material={m.tactile} castShadow={false} />
      <Many pieces={island.coping} material={m.kerb} castShadow={false} />
      <Many pieces={island.lines} material={m.safety} castShadow={false} />
      <Many pieces={island.roofs} material={m.roof} />
      <Many pieces={island.soffits} material={m.soffit} castShadow={false} />
      <Many pieces={island.fascia} material={m.fascia} />
      <Many pieces={island.columns} material={m.steel} shape="rod" />
      <Many pieces={island.strips} material={m.lightPanel} castShadow={false} />
      <Many pieces={island.benches.frame} material={m.stainless} />
      <Many pieces={island.benches.slats} material={m.timber} />
      <Many pieces={island.shelters} material={m.glass} castShadow={false} />
      <Many pieces={island.bins} material={m.darkMetal} />
      <Many pieces={island.help} material={m.signBlue} />
      <Many pieces={island.posts} material={m.darkMetal} />
      <Many pieces={island.marker} material={m.paint} />
      <Many pieces={island.mirrors} material={m.stainless} />
      <Many pieces={island.stairGlass} material={m.glass} castShadow={false} />
      <Many pieces={island.stairRoof} material={m.darkMetal} />
      {/* Platform number signs at both ends of each island. */}
      {P.islands.flatMap((z, i) =>
        [-P.length / 2 + 2, P.length / 2 - 2].map((x) => {
          const map = signs[i];
          if (map === undefined || map === null) return null;
          return (
            <group key={`${z}:${x}`} position={[x, 2.9, z]} rotation={[0, Math.PI / 2, 0]}>
              {[0, Math.PI].map((turn) => (
                <mesh
                  key={turn}
                  rotation={[0, turn, 0]}
                  position={[0, 0, turn === 0 ? 0.03 : -0.03]}
                >
                  <planeGeometry args={[1.8, 0.56]} />
                  <meshStandardMaterial
                    map={map}
                    emissive="#ffffff"
                    emissiveMap={map}
                    emissiveIntensity={0.45}
                  />
                </mesh>
              ))}
            </group>
          );
        }),
      )}
      <PlatformGates materials={m} minuteRef={minuteRef} parkedTrack={parkedTrack} />
      {/* Line and destination over each edge, the way out, boarding positions. */}
      <SignKit signs={PLATFORM_SIGNS} />
      {/* A screen per platform, under the canopy, showing only its own trains. */}
      {TRACKS.map((t) => {
        const island = t.z + t.side * 5.6;
        return (
          <DepartureBoard
            key={t.platform}
            stopId="central"
            minuteRef={minuteRef}
            rows={3}
            width={2.2}
            title={`Platform ${t.platform}  ·  ${tailwayLine(t.line)?.cars ?? 4} cars`}
            position={[-20 * t.heading, 3.6, island - t.side * 0.2]}
            turn={t.side < 0 ? 0 : Math.PI}
            materials={m}
            filter={(row) => row.platform === t.platform}
          />
        );
      })}
    </group>
  );
}
