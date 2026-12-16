/**
 * Half-height platform gates along every platform edge: glass panels on a
 * steel rail, and at every door a train stops at, a pair of leaves that
 * slide open with the train's own doors (the same platform show drives
 * both, so they can never disagree). The openings are the network's own
 * boarding positions (`RIVERSIDE_BOARDING`), each numbered on the floor
 * behind it.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Matrix4, Quaternion, Vector3, type InstancedMesh } from 'three';
import {
  PLATFORM_GATES,
  RIVERSIDE_BOARDING,
  RIVERSIDE_CENTRAL,
  RIVERSIDE_TRACKS,
  tailwayLine,
  trackEdge,
  type RiversideTrack,
} from '@roomate/content';
import { tailwayPlatformShow } from '@roomate/sim';
import { Many, UNIT_BOX, type Piece } from './parts.tsx';
import { DYNAMIC } from './StaticBatch.tsx';
import type { StationMaterials } from './stationMaterials.ts';

const P = RIVERSIDE_CENTRAL.platforms;
const G = PLATFORM_GATES;
const MODULE_M = 2.2;
const HOUSING_W = 0.2;
const LEAF_T = 0.03;

interface GateLayout {
  readonly glass: Piece[];
  readonly frame: Piece[];
  readonly housings: Piece[];
  readonly lamps: Piece[];
  /** Each leaf's closed centre and the way it slides open (-1 or 1), per track. */
  readonly leaves: {
    readonly track: number;
    readonly x: number;
    readonly z: number;
    readonly open: number;
  }[];
}

/** The gate line of a track, and the leaves' running line just behind it. */
function gateZ(track: RiversideTrack): { z: number; leafZ: number } {
  const { edgeZ, inward } = trackEdge(track);
  const z = edgeZ + inward * G.inset;
  return { z, leafZ: z + inward * 0.07 };
}

/** Fixed panels along each edge, gaps at the doors, a housing either side of each gap. */
export function gateLayout(): GateLayout {
  const out: GateLayout = { glass: [], frame: [], housings: [], lamps: [], leaves: [] };
  RIVERSIDE_TRACKS.forEach((track, t) => {
    const { z, leafZ } = gateZ(track);
    const doors = RIVERSIDE_BOARDING.filter((d) => d.platform === track.platform)
      .map((d) => d.x)
      .sort((a, b) => a - b);
    const half = G.opening / 2;
    const ends = P.length / 2 - G.endClear;
    /* Runs of fixed panel between the openings. */
    const runs: [number, number][] = [];
    let from = -ends;
    for (const x of doors) {
      runs.push([from, x - half - HOUSING_W]);
      from = x + half + HOUSING_W;
    }
    runs.push([from, ends]);
    for (const [a, b] of runs) {
      const length = b - a;
      if (length <= 0.05) continue;
      const modules = Math.max(1, Math.round(length / MODULE_M));
      const step = length / modules;
      for (let i = 0; i < modules; i += 1) {
        const mid = a + step * (i + 0.5);
        out.glass.push({
          at: [mid, 0.08 + (G.height - 0.16) / 2, z],
          size: [step - 0.06, G.height - 0.16, 0.02],
        });
      }
      for (let i = 0; i <= modules; i += 1) {
        out.frame.push({ at: [a + step * i, G.height / 2, z], size: [0.06, G.height, 0.08] });
      }
      out.frame.push({ at: [(a + b) / 2, G.height - 0.03, z], size: [length, 0.06, 0.12] });
      out.frame.push({ at: [(a + b) / 2, 0.04, z], size: [length, 0.08, 0.1] });
    }
    for (const x of doors) {
      for (const side of [-1, 1]) {
        const hx = x + side * (half + HOUSING_W / 2);
        out.housings.push({ at: [hx, G.height / 2, z], size: [HOUSING_W, G.height, 0.18] });
        out.frame.push({ at: [hx, G.height + 0.01, z], size: [HOUSING_W + 0.02, 0.03, 0.2] });
        out.lamps.push({ at: [hx, G.height + 0.03, z], size: [0.12, 0.02, 0.06] });
        out.leaves.push({ track: t, x: x + side * (G.opening / 4), z: leafZ, open: side });
      }
    }
  });
  return out;
}

interface PlatformGatesProps {
  readonly materials: StationMaterials;
  readonly minuteRef: { readonly current: number };
  /** The interior view holds platform 3's train with its doors open: hold its gates open too. */
  readonly parkedTrack?: number | undefined;
}

export function PlatformGates({
  materials: m,
  minuteRef,
  parkedTrack,
}: PlatformGatesProps): React.JSX.Element {
  const layout = useMemo(gateLayout, []);
  const leafMesh = useRef<InstancedMesh>(null);
  const lines = useMemo(() => RIVERSIDE_TRACKS.map((t) => tailwayLine(t.line)), []);
  const scratch = useMemo(
    () => ({
      m: new Matrix4(),
      at: new Vector3(),
      size: new Vector3(G.opening / 2, G.height - 0.12, LEAF_T),
      q: new Quaternion(),
    }),
    [],
  );
  useFrame(() => {
    const mesh = leafMesh.current;
    if (mesh === null) return;
    const open = RIVERSIDE_TRACKS.map((track, t) => {
      if (t === parkedTrack) return 1;
      const line = lines[t];
      if (line === undefined) return 0;
      const show = tailwayPlatformShow(line, 'central', track.direction, minuteRef.current);
      return show.phase === 'empty' ? 0 : show.doors;
    });
    layout.leaves.forEach((leaf, i) => {
      const travel = (open[leaf.track] ?? 0) * (G.opening / 2 - 0.04);
      scratch.at.set(leaf.x + leaf.open * travel, 0.06 + (G.height - 0.12) / 2, leaf.z);
      scratch.m.compose(scratch.at, scratch.q, scratch.size);
      mesh.setMatrixAt(i, scratch.m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <Many pieces={layout.glass} material={m.glass} castShadow={false} />
      <Many pieces={layout.frame} material={m.stainless} />
      <Many pieces={layout.housings} material={m.stainless} />
      <Many pieces={layout.lamps} material={m.greenLamp} castShadow={false} />
      <group userData={{ [DYNAMIC]: true }}>
        <instancedMesh
          ref={leafMesh}
          args={[UNIT_BOX, m.stainless, layout.leaves.length]}
          frustumCulled={false}
        />
      </group>
    </group>
  );
}
