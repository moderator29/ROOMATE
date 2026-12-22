/**
 * One landmark a district: tall, a little absurd, and larger than life, so the
 * city can be read with its names hidden. Each is made of what its district
 * has today or what its plan promises (`docs/world/DISTRICTS-PLAN.md`).
 *
 * Drawn once into a small picture for an hour and a size, then stamped.
 */

import { fade, type MapPalette } from '../colours.ts';
import { screenX, screenY, type Projector } from '../projection.ts';
import type { CityPoint } from '../types.ts';
import { landmarkPx } from './anchors.ts';
import { brushOn, type Brush, type Ink } from './brush.ts';
import { lampside, marketRow, oldLanes, ringRoad, silkWalk, towerQuay } from './centre.ts';
import {
  airportEdge,
  glasswharf,
  hillcrest,
  larkhill,
  lindenGate,
  theGreen,
  waterfront,
} from './edges.ts';

export const FIGURES: Readonly<Record<string, (brush: Brush) => void>> = {
  'market-row': marketRow,
  'tower-quay': towerQuay,
  'ring-road': ringRoad,
  'silk-walk': silkWalk,
  lampside,
  'old-lanes': oldLanes,
  'the-green': theGreen,
  waterfront,
  larkhill,
  hillcrest,
  'villa-estate': lindenGate,
  'airport-edge': airportEdge,
  glasswharf,
};

/** The box a figure is drawn in, in its own units: the foot stands this far down it. */
export const BOX = { width: 128, height: 132, foot: 116 } as const;

/** What shines after dark: its colour, how high it hangs and how far it reaches. */
const GLOWS: Readonly<Record<string, readonly [colour: string, up: number, reach: number]>> = {
  lampside: ['#c792ff', 80, 78],
  waterfront: ['#ffd76a', 57, 60],
};

const kept = new WeakMap<MapPalette, Map<string, HTMLCanvasElement>>();

function sheet(pixels: number): { readonly canvas: HTMLCanvasElement; readonly ctx: Ink } | null {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(BOX.width * pixels);
  canvas.height = Math.ceil(BOX.height * pixels);
  const ctx = canvas.getContext('2d');
  return ctx === null ? null : { canvas, ctx };
}

/** A copy of a picture in one flat colour. */
function flat(from: HTMLCanvasElement, colour: string, pixels: number): HTMLCanvasElement {
  const made = sheet(pixels);
  if (made === null) return from;
  made.ctx.drawImage(from, 0, 0);
  made.ctx.globalCompositeOperation = 'source-in';
  made.ctx.fillStyle = colour;
  made.ctx.fillRect(0, 0, made.canvas.width, made.canvas.height);
  return made.canvas;
}

function stampOf(id: string, pixels: number, palette: MapPalette): HTMLCanvasElement | null {
  const draw = FIGURES[id];
  if (draw === undefined) return null;
  const all = kept.get(palette) ?? new Map<string, HTMLCanvasElement>();
  kept.set(palette, all);
  const key = `${id}@${pixels.toFixed(2)}`;
  const held = all.get(key);
  if (held !== undefined) return held;
  const raw = sheet(pixels);
  const out = sheet(pixels);
  if (raw === null || out === null) return null;
  raw.ctx.setTransform(pixels, 0, 0, pixels, (BOX.width / 2) * pixels, BOX.foot * pixels);
  draw(brushOn(raw.ctx, palette));
  /* A pale edge all round, as the trains have, lifts it off the roofs behind. */
  const edge = flat(raw.canvas, palette.light.night > 0.5 ? '#c9d6ff' : '#ffffff', pixels);
  const thick = 2.1 * pixels;
  for (let k = 0; k < 12; k += 1) {
    const turn = (k / 12) * Math.PI * 2;
    out.ctx.drawImage(edge, Math.cos(turn) * thick, Math.sin(turn) * thick);
  }
  out.ctx.drawImage(raw.canvas, 0, 0);
  all.set(key, out.canvas);
  return out.canvas;
}

/** Stamps a landmark with its foot at a place in the city. */
export function paintLandmark(
  ctx: Ink,
  p: Projector,
  id: string,
  at: CityPoint,
  palette: MapPalette,
): void {
  const ratio = ctx.getTransform().a;
  const unit = landmarkPx(p.view.scale) / 100;
  const pixels = Math.round(unit * ratio * 50) / 50;
  const stamp = stampOf(id, pixels, palette);
  if (stamp === null) return;
  const x = screenX(p, at.x, at.z);
  const y = screenY(p, at.x, at.z);
  const place = [
    (-BOX.width / 2) * unit,
    -BOX.foot * unit,
    BOX.width * unit,
    BOX.height * unit,
  ] as const;
  ctx.save();
  ctx.translate(x, y);
  /* One soft pool of shade, running away from the one low sun. */
  ctx.fillStyle = palette.tokens.shadow;
  ctx.beginPath();
  ctx.ellipse(26 * unit, 3 * unit, 56 * unit, 9 * unit, 0.1, 0, Math.PI * 2);
  ctx.fill();
  const glow = GLOWS[id];
  if (glow !== undefined && palette.light.night > 0.1) {
    const [colour, up, reach] = glow;
    const halo = ctx.createRadialGradient(0, -up * unit, 0, 0, -up * unit, reach * unit);
    halo.addColorStop(0, fade(colour, palette.light.night * 0.72));
    halo.addColorStop(1, fade(colour, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(-reach * unit, -(up + reach) * unit, reach * 2 * unit, reach * 2 * unit);
  }
  ctx.drawImage(stamp, ...place);
  ctx.restore();
}
