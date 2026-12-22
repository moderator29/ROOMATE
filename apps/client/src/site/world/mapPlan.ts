/**
 * The city as the site's map draws it: a plan in its own units, laid out by
 * eye from Riverside's real one (`RIVERSIDE_DISTRICTS`), Market Row in the
 * middle, the towers east of it, the park west, the runway far out. It is a
 * picture, not a survey: Market Row is drawn large because that is where
 * everybody lives.
 *
 * +x runs down to the right and +z down to the left, as seen.
 */

import type { Status } from '../copy/sections.ts';

export interface Plot {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly status: Status;
  /** What stands on it, which sets the shape of its buildings. */
  readonly kind:
    'street' | 'square' | 'towers' | 'low' | 'houses' | 'hall' | 'park' | 'airport' | 'beach';
}

export const PLOTS: readonly Plot[] = [
  { id: 'market-row', x: 0, z: 0, w: 150, d: 96, status: 'available', kind: 'street' },
  { id: 'fairlight-square', x: -128, z: 6, w: 84, d: 96, status: 'available', kind: 'square' },
  { id: 'hospital', x: -34, z: -92, w: 70, d: 56, status: 'available', kind: 'hall' },
  { id: 'hotel', x: 52, z: -92, w: 62, d: 56, status: 'available', kind: 'towers' },
  { id: 'station', x: 128, z: 6, w: 74, d: 96, status: 'building', kind: 'hall' },
  { id: 'glasswharf', x: 34, z: 104, w: 120, d: 74, status: 'available', kind: 'low' },
  { id: 'mall', x: -92, z: 108, w: 98, d: 74, status: 'building', kind: 'hall' },
  { id: 'towers', x: 232, z: -26, w: 104, d: 150, status: 'planned', kind: 'towers' },
  { id: 'lampside', x: 142, z: -128, w: 92, d: 96, status: 'building', kind: 'street' },
  { id: 'homes', x: -150, z: -116, w: 126, d: 110, status: 'available', kind: 'houses' },
  { id: 'hills', x: -36, z: -196, w: 160, d: 104, status: 'planned', kind: 'houses' },
  { id: 'park', x: -252, z: 26, w: 120, d: 150, status: 'building', kind: 'park' },
  { id: 'lanes', x: -206, z: 158, w: 96, d: 76, status: 'planned', kind: 'street' },
  { id: 'harbour', x: 158, z: 112, w: 92, d: 78, status: 'planned', kind: 'low' },
  { id: 'airport', x: 404, z: -96, w: 170, d: 130, status: 'available', kind: 'airport' },
  { id: 'gull-point', x: 392, z: 164, w: 150, d: 96, status: 'available', kind: 'beach' },
];

/** The land the city stands on, and the coast across the water, as corners. */
export const MAINLAND: readonly (readonly [number, number])[] = [
  [-330, -120],
  [-250, -196],
  [-140, -270],
  [70, -270],
  [230, -210],
  [330, -190],
  [540, -200],
  [552, 0],
  [330, 40],
  [292, 92],
  [214, 172],
  [96, 164],
  [-20, 162],
  [-120, 214],
  [-270, 214],
  [-330, 130],
];

export const COASTLAND: readonly (readonly [number, number])[] = [
  [300, 150],
  [346, 106],
  [452, 100],
  [490, 140],
  [488, 226],
  [410, 236],
  [326, 214],
];

/** The Glide: the line from the station out to the terminal. */
export const GLIDE: readonly (readonly [number, number])[] = [
  [128, -44],
  [180, -108],
  [292, -112],
  [330, -96],
];

const COS = Math.cos(Math.PI / 6);
const SIN = 0.5;

/** Plan to page: units right and down, before scale. */
export function project(x: number, z: number, height = 0): readonly [number, number] {
  return [(x - z) * COS, (x + z) * SIN - height];
}

/** The rectangle the whole projected map fills, in units, with room for towers. */
export const SHEET = (() => {
  const corners = [...MAINLAND, ...COASTLAND].map(([x, z]) => project(x, z));
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  const pad = 70;
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad - 40;
  return { x, y, width: Math.max(...xs) + pad - x, height: Math.max(...ys) + pad - y } as const;
})();

/** Number 14, on the near corner of Market Row. */
const HOME: readonly [number, number] = [44, 32];

/** Where a plot's pin stands on the sheet, 0 to 1 each way. */
export function pinAt(id: string): { readonly x: number; readonly y: number } {
  if (id === 'home') {
    const [hx, hy] = project(HOME[0], HOME[1], 26);
    return { x: (hx - SHEET.x) / SHEET.width, y: (hy - SHEET.y) / SHEET.height };
  }
  const plot = PLOTS.find((p) => p.id === id);
  const [px, py] = project(
    plot?.x ?? 0,
    (plot?.z ?? 0) - (id === 'market-row' ? 24 : 0),
    plot?.kind === 'towers' ? 60 : 30,
  );
  return { x: (px - SHEET.x) / SHEET.width, y: (py - SHEET.y) / SHEET.height };
}
