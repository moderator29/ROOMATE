/**
 * The facade signs' faces, painted once into one atlas: a vertical blade
 * per trade (letters stacked, the way blade signs are lettered), an
 * upstairs panel per trade and level (a level number in a badge, then the
 * trade), and a dark strip for edges and the arms a blade hangs from.
 *
 * Canvas 2D, 1024 square, so the whole street's upper signage is one
 * texture and one draw call (`FacadeSigns.tsx`).
 */

import { CanvasTexture, SRGBColorSpace } from 'three';
import { FACADE_SIGNS, FACADE_TRADES } from '@roomate/content';
import type { FacadeSignCell } from './facadeSignPlan.ts';

export const ATLAS = 1024;
/** Blades: one column each across the top band. */
const BLADE_W = 64;
const BLADE_H = 320;
/** Upstairs panels: four across, one row per trade pair of levels. */
const PANEL_W = 256;
const PANEL_H = 64;
const PANEL_TOP = BLADE_H;
/** Levels an upstairs panel can carry, in the order their columns run. */
const LEVELS = [2, 3] as const;
/** Awnings: one cell per style in a row under the panels. */
const AWNING_W = 128;
const AWNING_H = 64;
const AWNING_TOP = 848;

/** The plain strip edges and arms take their colour from. */
const EDGE = { x: 0, y: ATLAS - 16, w: 16, h: 16 };
const EDGE_COLOUR = FACADE_SIGNS.edge;

export interface AtlasRect {
  readonly u0: number;
  readonly v0: number;
  readonly u1: number;
  readonly v1: number;
}

function rect(x: number, y: number, w: number, h: number): AtlasRect {
  /* Canvas rows run down; three's v runs up (flipY on a canvas texture). */
  return { u0: x / ATLAS, u1: (x + w) / ATLAS, v0: 1 - (y + h) / ATLAS, v1: 1 - y / ATLAS };
}

function panelSlot(trade: number, level: number): { x: number; y: number } {
  const column = (trade % 2) * LEVELS.length + Math.max(0, LEVELS.indexOf(level as 2 | 3));
  return { x: column * PANEL_W, y: PANEL_TOP + Math.floor(trade / 2) * PANEL_H };
}

/** Where a sign face sits in the atlas. */
export function cellRect(cell: FacadeSignCell): AtlasRect {
  if (cell.kind === 'blade') return rect(cell.trade * BLADE_W + 1, 1, BLADE_W - 2, BLADE_H - 2);
  if (cell.kind === 'awning') {
    return rect(cell.style * AWNING_W + 1, AWNING_TOP + 1, AWNING_W - 2, AWNING_H - 2);
  }
  const slot = panelSlot(cell.trade, cell.level);
  return rect(slot.x + 1, slot.y + 1, PANEL_W - 2, PANEL_H - 2);
}

/** The plain dark of edges and arms, sampled from the middle of its strip. */
export function edgeRect(): AtlasRect {
  return rect(EDGE.x + 4, EDGE.y + 4, EDGE.w - 8, EDGE.h - 8);
}

function roundedBox(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  context.beginPath();
  context.roundRect(x, y, w, h, r);
}

function paintBlade(context: CanvasRenderingContext2D, index: number): void {
  const trade = FACADE_TRADES[index];
  if (trade === undefined) return;
  const x = index * BLADE_W;
  context.fillStyle = trade.ground;
  context.fillRect(x, 0, BLADE_W, BLADE_H);
  context.strokeStyle = trade.rule;
  context.lineWidth = 3;
  roundedBox(context, x + 5, 5, BLADE_W - 10, BLADE_H - 10, 6);
  context.stroke();
  /* A small round mark at the top, then the word stacked letter by letter. */
  context.fillStyle = trade.rule;
  context.beginPath();
  context.arc(x + BLADE_W / 2, 26, 9, 0, Math.PI * 2);
  context.fill();
  const letters = [...trade.word];
  const room = BLADE_H - 58;
  const step = Math.min(42, room / letters.length);
  context.fillStyle = trade.ink;
  context.font = `800 ${String(Math.round(step * 0.86))}px sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const top = 48 + (room - step * letters.length) / 2;
  letters.forEach((letter, i) => {
    context.fillText(letter, x + BLADE_W / 2, top + step * (i + 0.5));
  });
}

function paintPanel(context: CanvasRenderingContext2D, index: number, level: number): void {
  const trade = FACADE_TRADES[index];
  if (trade === undefined) return;
  const { x, y } = panelSlot(index, level);
  context.fillStyle = trade.ground;
  context.fillRect(x, y, PANEL_W, PANEL_H);
  context.strokeStyle = trade.rule;
  context.lineWidth = 2;
  roundedBox(context, x + 3, y + 3, PANEL_W - 6, PANEL_H - 6, 5);
  context.stroke();
  /* The level, in a badge of the rule colour. */
  context.fillStyle = trade.rule;
  roundedBox(context, x + 9, y + 10, 44, PANEL_H - 20, 5);
  context.fill();
  context.fillStyle = trade.ground;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = '800 30px sans-serif';
  context.fillText(String(level), x + 31, y + PANEL_H / 2 + 1);
  context.fillStyle = trade.ink;
  const size = trade.word.length > 6 ? 30 : 36;
  context.font = `800 ${String(size)}px sans-serif`;
  context.fillText(trade.word, x + 60 + (PANEL_W - 70) / 2, y + PANEL_H / 2 + 1, PANEL_W - 76);
}

/**
 * An awning's cloth: the top two thirds is the slope, the bottom third the
 * valance. Even styles are striped in two colours, odd ones plain with a
 * contrasting hem, all in the trades' own colours.
 */
function paintAwning(context: CanvasRenderingContext2D, style: number): void {
  const a = FACADE_TRADES[(style * 2) % FACADE_TRADES.length];
  const b = FACADE_TRADES[(style * 2 + 5) % FACADE_TRADES.length];
  if (a === undefined || b === undefined) return;
  const x = style * AWNING_W;
  const y = AWNING_TOP;
  if (style % 2 === 0) {
    const stripe = AWNING_W / 8;
    for (let i = 0; i < 8; i += 1) {
      context.fillStyle = i % 2 === 0 ? a.ground : a.ink;
      context.fillRect(x + i * stripe, y, stripe, AWNING_H);
    }
  } else {
    context.fillStyle = b.ground;
    context.fillRect(x, y, AWNING_W, AWNING_H);
  }
  /* The valance's hem: a darker band and a scalloped edge. */
  context.fillStyle = style % 2 === 0 ? a.rule : b.rule;
  context.fillRect(x, y + AWNING_H * 0.68, AWNING_W, 4);
  for (let i = 0; i < 8; i += 1) {
    context.beginPath();
    context.arc(x + (i + 0.5) * (AWNING_W / 8), y + AWNING_H - 2, AWNING_W / 18, 0, Math.PI);
    context.fill();
  }
}

/** The whole atlas, painted. */
export function paintFacadeSigns(): CanvasTexture {
  const element = document.createElement('canvas');
  element.width = ATLAS;
  element.height = ATLAS;
  const texture = new CanvasTexture(element);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const context = element.getContext('2d');
  if (context === null) return texture;
  FACADE_TRADES.forEach((_, index) => {
    paintBlade(context, index);
    for (const level of LEVELS) paintPanel(context, index, level);
  });
  for (let style = 0; style < FACADE_SIGNS.awning.styles; style += 1) paintAwning(context, style);
  context.fillStyle = EDGE_COLOUR;
  context.fillRect(EDGE.x, EDGE.y, EDGE.w, EDGE.h);
  texture.needsUpdate = true;
  return texture;
}
