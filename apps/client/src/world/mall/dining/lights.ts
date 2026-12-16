/**
 * Every restaurant's own lamps, each hung from the ceiling at `top` over a
 * point, its bulb or diffuser in the room's glow colour.
 */

import type { LightKind } from '@roomate/content';
import { rgb } from '../fitKit.ts';
import { N, type Cols } from './cols.ts';
import type { Place } from './place.ts';

export type LightPiece = (p: Place, c: Cols, top: number) => void;

/** A cord from the ceiling down to `y`. */
function cord(p: Place, x: number, z: number, top: number, y: number): void {
  p.box('darkMetal', x, (top + y) / 2, z, 0.012, Math.max(0.01, top - y), 0.012);
}

/** A red enamel dome on a chrome stem, a warm bulb under it. */
const domePendant: LightPiece = (p, c, top) => {
  const y = 2.45;
  p.box('steel', 0, (top + y) / 2, 0, 0.02, top - y, 0.02);
  p.cyl('goods', 0, y - 0.22, 0, 0.26, 0.22, c.shade, 0.06, 18);
  p.hoop('steel', 0, y - 0.22, 0, 0.26, 0.012);
  p.ball('goodsGlow', 0, y - 0.24, 0, 0.07, 1, c.glow);
};

/** A round paper lantern with its ribs and a black cap and foot. */
const paperLantern: LightPiece = (p, c, top) => {
  const y = 2.5;
  cord(p, 0, 0, top, y + 0.24);
  p.ball('goodsGlow', 0, y, 0, 0.24, 1.15, c.glow);
  for (const dy of [-0.16, -0.06, 0.06, 0.16])
    p.hoop('goods', 0, y + dy, 0, 0.24 * Math.sqrt(1 - (dy / 0.28) ** 2), 0.006, c.wood);
  p.cyl('goods', 0, y + 0.24, 0, 0.07, 0.04, N.black);
  p.cyl('goods', 0, y - 0.3, 0, 0.07, 0.04, N.black);
};

/** A black wire cage round a big filament bulb. */
const cagePendant: LightPiece = (p, c, top) => {
  const y = 2.4;
  cord(p, 0, 0, top, y + 0.2);
  p.cyl('darkMetal', 0, y + 0.16, 0, 0.04, 0.06);
  p.ball('goodsGlow', 0, y, 0, 0.08, 1.3, c.glow);
  for (const dy of [-0.12, 0, 0.12])
    p.hoop('darkMetal', 0, y + dy, 0, 0.14 - Math.abs(dy) * 0.4, 0.006);
  for (const [x, z] of [
    [0.13, 0],
    [-0.13, 0],
    [0, 0.13],
    [0, -0.13],
  ] as const)
    p.box('darkMetal', x, y, z, 0.008, 0.3, 0.008);
};

/** Bare bulbs on cords at three heights. */
const edisonCluster: LightPiece = (p, c, top) => {
  for (const [x, z, y] of [
    [0, 0, 2.3],
    [0.22, 0.1, 2.55],
    [-0.18, 0.16, 2.75],
    [0.05, -0.2, 2.45],
  ] as const) {
    cord(p, x, z, top, y + 0.08);
    p.cyl('brass', x, y + 0.06, z, 0.025, 0.05);
    p.ball('goodsGlow', x, y, z, 0.055, 1.35, c.glow);
  }
};

/** A brass rod with an opal globe, the bistro's. */
const globePendant: LightPiece = (p, c, top) => {
  const y = 2.2;
  p.box('brass', 0, (top + y) / 2, 0, 0.018, top - y, 0.018);
  p.cyl('brass', 0, y + 0.15, 0, 0.06, 0.04);
  p.ball('goodsGlow', 0, y, 0, 0.16, 1, c.glow);
};

/** A black track with three spots aimed down. */
const trackSpots: LightPiece = (p, c, top) => {
  p.box('darkMetal', 0, top - 0.03, 0, 1.6, 0.04, 0.05);
  for (const x of [-0.6, 0, 0.6]) {
    p.box('darkMetal', x, top - 0.1, 0, 0.02, 0.1, 0.02);
    p.cyl('goods', x, top - 0.3, 0, 0.055, 0.16, c.shade);
    p.cyl('goodsGlow', x, top - 0.31, 0, 0.045, 0.01, c.glow);
  }
};

/** A blue enamel shade, wide and shallow, on a cloth flex. */
const enamelPendant: LightPiece = (p, c, top) => {
  const y = 2.5;
  cord(p, 0, 0, top, y + 0.12);
  p.cyl('goods', 0, y - 0.04, 0, 0.3, 0.16, c.shade, 0.07, 18);
  p.hoop('goods', 0, y - 0.04, 0, 0.3, 0.01, N.white);
  p.cyl('goodsGlow', 0, y - 0.045, 0, 0.27, 0.01, c.glow);
};

/** Long lit tubes on drop rods, in a row. */
const lightTubes: LightPiece = (p, c, top) => {
  const y = 2.9;
  for (const x of [-0.7, 0.7]) cord(p, x, 0, top, y);
  p.box('goodsGlow', 0, y, 0, 1.8, 0.05, 0.05, c.glow);
  p.box('goods', 0, y + 0.03, 0, 1.82, 0.02, 0.07, c.seat);
};

/** A deep industrial shade in the brand's teal, factory-style. */
const industrialShade: LightPiece = (p, c, top) => {
  const y = 2.5;
  cord(p, 0, 0, top, y + 0.3);
  p.cyl('goods', 0, y, 0, 0.24, 0.3, c.shade, 0.08, 16);
  p.cyl('goodsGlow', 0, y - 0.005, 0, 0.21, 0.01, c.glow);
};

/** A soft cloud of overlapping white globes. */
const cloudPendant: LightPiece = (p, c, top) => {
  const y = 2.6;
  cord(p, 0, 0, top, y + 0.2);
  for (const [x, dy, z, r] of [
    [0, 0, 0, 0.15],
    [0.15, -0.03, 0.04, 0.11],
    [-0.14, -0.02, -0.03, 0.12],
    [0.04, 0.06, -0.11, 0.1],
  ] as const)
    p.ball('goodsGlow', x, y + dy, z, r, 0.8, c.glow);
  /* The brushed ring the frosted lumps hang from, so it reads as a fitting and not a cloud. */
  p.hoop('steel', 0, y + 0.14, 0, 0.12, 0.008);
};

/** A garland of bulbs swagged between two hooks. */
const bulbGarland: LightPiece = (p, c, top) => {
  const n = 9;
  for (let i = 0; i < n; i += 1) {
    const t = i / (n - 1);
    const x = -1.4 + t * 2.8;
    const y = top - 0.25 - Math.sin(t * Math.PI) * 0.45;
    p.ball('goodsGlow', x, y, 0, 0.05, 1.2, i % 3 === 0 ? rgb('#ffd27a') : c.glow);
    p.box('darkMetal', x, y + 0.07, 0, 0.32, 0.008, 0.008);
  }
};

/** A pink scalloped shade, its edge a ring of little bumps. */
const scallopPendant: LightPiece = (p, c, top) => {
  const y = 2.5;
  cord(p, 0, 0, top, y + 0.2);
  /* A fluted glass bell in the parlour pink, a white rolled rim at its hem, the bulb inside. */
  p.cyl('goods', 0, y - 0.04, 0, 0.2, 0.22, c.shade, 0.07, 12);
  p.cyl('goods', 0, y + 0.18, 0, 0.07, 0.03, c.shade, 0.03, 10);
  p.hoop('goods', 0, y - 0.04, 0, 0.2, 0.016, N.white);
  p.ball('goodsGlow', 0, y - 0.02, 0, 0.07, 1, c.glow);
};

export const LIGHTS: Readonly<Record<LightKind, LightPiece>> = {
  'dome-pendant': domePendant,
  'paper-lantern': paperLantern,
  'cage-pendant': cagePendant,
  'edison-cluster': edisonCluster,
  'globe-pendant': globePendant,
  'track-spots': trackSpots,
  'enamel-pendant': enamelPendant,
  'light-tubes': lightTubes,
  'industrial-shade': industrialShade,
  'cloud-pendant': cloudPendant,
  'bulb-garland': bulbGarland,
  'scallop-pendant': scallopPendant,
};
