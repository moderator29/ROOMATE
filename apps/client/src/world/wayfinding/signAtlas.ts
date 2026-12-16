/**
 * Every face a place's signs show, drawn once into one atlas canvas: a
 * badge, pictograms, a label and a line under it, an arrow, a line-colour
 * stripe, or a directory of rows. Faces that say the same thing share a
 * cell. The layout is the kit's one type scale (`SIGN_TYPE`), the colours
 * its tones (`SIGN_TONES`), so a sign in the airport reads like one in the
 * station.
 */

import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace } from 'three';
import { SIGN_TONES, SIGN_TYPE, type SignFace, type SignRow } from '@roomate/content';
import { drawArrow, drawPicto } from './pictograms.ts';

type Pen = CanvasRenderingContext2D;

/** Where a face sits in the atlas, in texture coordinates (v up, as three reads them). */
export interface AtlasCell {
  readonly u0: number;
  readonly v0: number;
  readonly u1: number;
  readonly v1: number;
}

export interface SignAtlas {
  readonly texture: CanvasTexture;
  readonly cells: ReadonlyMap<string, AtlasCell>;
}

export function faceKey(face: SignFace, size: readonly [number, number]): string {
  return `${size[0].toFixed(2)}x${size[1].toFixed(2)}|${JSON.stringify(face)}`;
}

function fit(g: Pen, text: string, weight: number, px: number, room: number): number {
  let size = px;
  g.font = `${weight} ${size}px ${SIGN_TYPE.font}`;
  while (size > 8 && g.measureText(text).width > room) {
    size -= 2;
    g.font = `${weight} ${size}px ${SIGN_TYPE.font}`;
  }
  return size;
}

/** A badge: a rounded box with a short code in it. Returns its width. */
function badge(
  g: Pen,
  text: string,
  x: number,
  y: number,
  h: number,
  ground: string,
  ink: string,
  outlineOnly: boolean,
): number {
  g.font = `700 ${Math.round(h * 0.68)}px ${SIGN_TYPE.font}`;
  const w = Math.max(h, g.measureText(text).width + h * 0.42);
  if (outlineOnly) {
    g.lineWidth = Math.max(3, h * 0.07);
    g.strokeStyle = ink;
    g.beginPath();
    g.roundRect(x, y, w, h, h * 0.16);
    g.stroke();
  } else {
    g.fillStyle = ground;
    g.beginPath();
    g.roundRect(x, y, w, h, h * 0.16);
    g.fill();
  }
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, x + w / 2, y + h * 0.54);
  return w;
}

/** The badge's own colours on a tone: a line colour, or the tone's ink turned round. */
function badgeColours(face: SignFace): { ground: string; ink: string; outline: boolean } {
  const tone = SIGN_TONES[face.tone];
  if (face.badgeColour !== undefined)
    return { ground: face.badgeColour, ink: SIGN_TONES.platform.ink, outline: false };
  if (tone.ground === null) return { ground: 'transparent', ink: tone.ink, outline: true };
  return { ground: tone.ink, ink: tone.ground, outline: false };
}

/** One line of sign: [arrow] [badge] [pictos] label / sub [arrow]. */
function drawLine(g: Pen, face: SignFace, x0: number, y0: number, w: number, h: number): void {
  const tone = SIGN_TONES[face.tone];
  const pad = h * 0.16;
  const inner = h - pad * 2;
  let x = x0 + pad;
  let right = x0 + w - pad;
  if (face.arrow !== undefined) {
    if (face.arrowFirst === true) {
      drawArrow(g, face.arrow, x, y0 + pad, inner, tone.ink);
      x += inner + pad;
    } else {
      drawArrow(g, face.arrow, right - inner, y0 + pad, inner, tone.ink);
      right -= inner + pad;
    }
  }
  if (face.badge !== undefined) {
    const colours = badgeColours(face);
    const bh = inner * (SIGN_TYPE.badge / 0.68);
    const bw = badge(
      g,
      face.badge,
      x,
      y0 + (h - bh) / 2,
      bh,
      colours.ground,
      colours.ink,
      colours.outline,
    );
    x += bw + pad;
  }
  for (const picto of face.pictos ?? []) {
    const s = inner * 0.92;
    drawPicto(g, picto, x, y0 + (h - s) / 2, s, tone.ink);
    x += s + pad * 0.8;
  }
  const room = right - x;
  if (face.label === undefined || room < h * 0.5) return;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillStyle = tone.ink;
  if (face.sub === undefined) {
    fit(g, face.label, 650, Math.round(h * SIGN_TYPE.label), room);
    g.fillText(face.label, x, y0 + h * 0.53);
    return;
  }
  fit(g, face.label, 650, Math.round(h * SIGN_TYPE.labelWithSub), room);
  g.fillText(face.label, x, y0 + h * 0.37);
  fit(g, face.sub, 450, Math.round(h * SIGN_TYPE.sub), room);
  g.globalAlpha = 0.86;
  g.fillText(face.sub, x, y0 + h * 0.73);
  g.globalAlpha = 1;
}

/** A directory: a title, then one row per entry. */
function drawRows(g: Pen, face: SignFace, rows: readonly SignRow[], w: number, h: number): void {
  const tone = SIGN_TONES[face.tone];
  const rowH = Math.min(h / (rows.length + 1.6), w * 0.17);
  const pad = rowH * 0.2;
  g.fillStyle = tone.ink;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  fit(g, face.label ?? '', 700, Math.round(rowH * 0.62), w - pad * 2);
  g.fillText(face.label ?? '', pad, rowH * 0.75);
  g.fillStyle = tone.accent;
  g.fillRect(pad, rowH * 1.35, w - pad * 2, Math.max(2, rowH * 0.05));
  rows.forEach((row, i) => {
    const y = rowH * 1.6 + i * rowH;
    let x = pad;
    const inner = rowH * 0.74;
    if (row.badge !== undefined) {
      const colours = badgeColours({ tone: face.tone });
      x +=
        badge(
          g,
          row.badge,
          x,
          y + (rowH - inner) / 2,
          inner,
          colours.ground,
          colours.ink,
          colours.outline,
        ) + pad;
    }
    if (row.picto !== undefined) {
      drawPicto(g, row.picto, x, y + (rowH - inner) / 2, inner, tone.ink);
      x += inner + pad;
    }
    let right = w - pad;
    if (row.arrow !== undefined) {
      drawArrow(g, row.arrow, right - inner, y + (rowH - inner) / 2, inner, tone.ink);
      right -= inner + pad;
    }
    g.textBaseline = 'middle';
    if (row.value !== undefined) {
      g.textAlign = 'right';
      g.fillStyle = tone.ink;
      g.globalAlpha = 0.85;
      fit(g, row.value, 500, Math.round(rowH * 0.4), (right - x) * 0.45);
      g.fillText(row.value, right, y + rowH * 0.53);
      g.globalAlpha = 1;
      right -= g.measureText(row.value).width + pad;
    }
    g.textAlign = 'left';
    g.fillStyle = tone.ink;
    fit(g, row.label, 600, Math.round(rowH * 0.46), right - x);
    g.fillText(row.label, x, y + rowH * 0.53);
  });
}

/** Draws one face into its cell, origin at the cell's top left. */
function drawFace(g: Pen, face: SignFace, w: number, h: number): void {
  const tone = SIGN_TONES[face.tone];
  if (tone.ground !== null) {
    g.fillStyle = tone.ground;
    g.fillRect(0, 0, w, h);
  }
  if (face.stripe !== undefined) {
    g.fillStyle = face.stripe;
    g.fillRect(0, h * 0.9, w, h * 0.1);
  }
  if (face.rows !== undefined) {
    drawRows(g, face, face.rows, w, h);
    return;
  }
  drawLine(g, face, 0, 0, w, face.stripe === undefined ? h : h * 0.92);
}

/** A face's pixel size in the atlas, at the kit's density, capped. */
function pixels(size: readonly [number, number]): [number, number] {
  const scale = Math.min(SIGN_TYPE.pxPerM, SIGN_TYPE.maxFacePx / Math.max(size[0], size[1]));
  return [Math.max(16, Math.round(size[0] * scale)), Math.max(16, Math.round(size[1] * scale))];
}

const ATLAS_WIDTH = 2048;
const GAP = 4;

/**
 * Packs and draws every distinct face into one texture, shelf by shelf.
 * Null where there is no document (tests, the server).
 */
export function buildSignAtlas(
  faces: readonly { readonly face: SignFace; readonly size: readonly [number, number] }[],
): SignAtlas | null {
  if (typeof document === 'undefined') return null;
  const unique = new Map<string, { face: SignFace; px: [number, number] }>();
  for (const { face, size } of faces) {
    const key = faceKey(face, size);
    if (!unique.has(key)) unique.set(key, { face, px: pixels(size) });
  }
  const order = [...unique.entries()].sort((a, b) => b[1].px[1] - a[1].px[1]);
  const spots = new Map<string, { x: number; y: number; w: number; h: number }>();
  let x = 0;
  let y = 0;
  let shelf = 0;
  for (const [key, { px }] of order) {
    const [w, h] = px;
    if (x + w > ATLAS_WIDTH) {
      x = 0;
      y += shelf + GAP;
      shelf = 0;
    }
    spots.set(key, { x, y, w, h });
    x += w + GAP;
    shelf = Math.max(shelf, h);
  }
  const height = 2 ** Math.ceil(Math.log2(Math.max(64, y + shelf)));
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_WIDTH;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (g === null) return null;
  const cells = new Map<string, AtlasCell>();
  for (const [key, spot] of spots) {
    const entry = unique.get(key);
    if (entry === undefined) continue;
    g.save();
    g.translate(spot.x, spot.y);
    g.beginPath();
    g.rect(0, 0, spot.w, spot.h);
    g.clip();
    drawFace(g, entry.face, spot.w, spot.h);
    g.restore();
    cells.set(key, {
      u0: spot.x / ATLAS_WIDTH,
      u1: (spot.x + spot.w) / ATLAS_WIDTH,
      v0: 1 - (spot.y + spot.h) / height,
      v1: 1 - spot.y / height,
    });
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return { texture, cells };
}
