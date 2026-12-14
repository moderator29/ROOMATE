/**
 * The houses inland at Gull Point: a loose seaside terrace behind the halt,
 * facing the sea across the track. Two storeys of render in two warm tones,
 * pitched tile roofs with the ridge along the shore, a front door, windows
 * that light at night, and a low hedge along each front garden. They are a
 * backdrop, so every part is instanced: one draw call per material.
 *
 * The run is fixed (no randomness): each house's width, height, tone and
 * which windows are lit come from a small hash of its index.
 */

import { useMemo } from 'react';
import { COAST_LAYOUT } from '@roomate/content';
import { Many, type Piece } from '../rail/parts.tsx';
import type { CoastMaterials } from './coastMaterials.ts';

const L = COAST_LAYOUT;
/** The house fronts, metres inland of the platform's back. */
const FRONT_Z = L.platform.backZ + 11;
const DEPTH = 8;
const ROOF_PITCH = 0.62;
const STOREY = 2.9;
const PLINTH = 0.35;
const GAP = 2.4;
const HEDGE = { height: 0.9, depth: 0.7, setback: 3.2 } as const;
const WINDOW = { width: 1.1, height: 1.3, inset: 0.04 } as const;
/** Clear of the crossing road and its pavements. */
const ROAD_CLEAR = L.crossing.roadWidth / 2 + 5;

/** A fixed hash of an index into 0..1, so the terrace is the same every visit. */
function hash(i: number, salt: number): number {
  const s = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

interface Terrace {
  readonly render: Piece[];
  readonly renderWarm: Piece[];
  readonly roof: Piece[];
  readonly plinth: Piece[];
  readonly door: Piece[];
  readonly windowDark: Piece[];
  readonly windowLit: Piece[];
  readonly hedge: Piece[];
}

function terrace(): Terrace {
  const out: Terrace = {
    render: [],
    renderWarm: [],
    roof: [],
    plinth: [],
    door: [],
    windowDark: [],
    windowLit: [],
    hedge: [],
  };
  let x = L.trackFrom + 20;
  let i = 0;
  while (x < L.trackTo - 20) {
    const width = 6.5 + hash(i, 1) * 3;
    const centre = x + width / 2;
    x += width + GAP;
    i++;
    if (Math.abs(centre - L.crossing.centreX) < ROAD_CLEAR + width / 2) continue;
    const storeys = hash(i, 2) > 0.3 ? 2 : 1;
    const wall = storeys * STOREY;
    const zMid = FRONT_Z + DEPTH / 2;
    const body: Piece = { at: [centre, PLINTH + wall / 2, zMid], size: [width, wall, DEPTH] };
    (hash(i, 3) > 0.5 ? out.renderWarm : out.render).push(body);
    out.plinth.push({ at: [centre, PLINTH / 2, zMid], size: [width + 0.1, PLINTH, DEPTH + 0.1] });

    /* Two slabs meeting at the ridge, which runs along the shore. */
    const eaves = PLINTH + wall;
    const run = DEPTH / 2 + 0.35;
    const slope = run / Math.cos(ROOF_PITCH);
    const rise = Math.tan(ROOF_PITCH) * run;
    for (const side of [-1, 1] as const) {
      out.roof.push({
        at: [centre, eaves + rise / 2, zMid + (side * run) / 2],
        size: [width + 0.5, 0.16, slope],
        tilt: side * ROOF_PITCH,
      });
    }
    /* The gable ends, filled as a stepped block under the slabs. */
    out.roof.push({
      at: [centre, eaves + rise * 0.3, zMid],
      size: [width, rise * 0.6, DEPTH * 0.55],
    });

    /* The face to the sea: a door and a row of windows per storey. */
    const face = FRONT_Z - WINDOW.inset;
    const doorX = centre + (hash(i, 4) > 0.5 ? 1 : -1) * (width / 2 - 1.3);
    out.door.push({ at: [doorX, PLINTH + 1.05, face], size: [1.0, 2.1, 0.1] });
    const across = Math.max(2, Math.floor(width / 2.2));
    for (let s = 0; s < storeys; s++) {
      for (let w = 0; w < across; w++) {
        const wx = centre - width / 2 + (width / across) * (w + 0.5);
        if (s === 0 && Math.abs(wx - doorX) < 1.2) continue;
        const wy = PLINTH + s * STOREY + STOREY * 0.55;
        const pane: Piece = {
          at: [wx, wy, face],
          size: [WINDOW.width, WINDOW.height, 0.1],
        };
        (hash(i * 7 + s * 3 + w, 5) > 0.55 ? out.windowLit : out.windowDark).push(pane);
      }
    }

    /* The front garden's hedge, with a gap at the gate. */
    const hz = FRONT_Z - HEDGE.setback;
    const half = width / 2;
    const gateLeft = doorX - 0.7;
    const gateRight = doorX + 0.7;
    const runs: readonly (readonly [number, number])[] = [
      [centre - half, gateLeft],
      [gateRight, centre + half],
    ];
    for (const [from, to] of runs) {
      if (to - from < 0.3) continue;
      out.hedge.push({
        at: [(from + to) / 2, HEDGE.height / 2, hz],
        size: [to - from, HEDGE.height, HEDGE.depth],
      });
    }
  }
  return out;
}

interface BackdropProps {
  readonly materials: CoastMaterials;
}

export function Backdrop({ materials: m }: BackdropProps): React.JSX.Element {
  const t = useMemo(terrace, []);
  return (
    <group name="coast-backdrop">
      <Many pieces={t.render} material={m.render} />
      <Many pieces={t.renderWarm} material={m.renderWarm} />
      <Many pieces={t.plinth} material={m.concrete} castShadow={false} />
      <Many pieces={t.roof} material={m.roofTile} />
      <Many pieces={t.door} material={m.timberDark} castShadow={false} />
      <Many pieces={t.windowDark} material={m.windowDark} castShadow={false} />
      <Many pieces={t.windowLit} material={m.windowLit} castShadow={false} />
      <Many pieces={t.hedge} material={m.hedge} />
    </group>
  );
}
