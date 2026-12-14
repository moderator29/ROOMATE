/**
 * Signs, drawn by us from each venue's own mark and name.
 *
 * One canvas per sign, drawn once: the mark from its shapes (circles,
 * rings, rectangles and polygons in a 100 x 100 box, the brand bible's
 * way), the name in the venue's lettering, lit in its letter colour with a
 * glow around the tube. No font file and no picture: generic families
 * only, so the sign reads the same on every device.
 */

import { CanvasTexture, SRGBColorSpace } from 'three';
import type { NightLettering, NightMark, NightPalette, NightVenue } from '@roomate/content';

/** The CSS font for a lettering style, at a pixel size. Generic families only. */
export function letteringFont(lettering: NightLettering, px: number): string {
  switch (lettering) {
    case 'monoline':
      return `500 ${String(px)}px sans-serif`;
    case 'condensed-caps':
      return `800 ${String(px)}px sans-serif`;
    case 'high-contrast-serif':
      return `italic 600 ${String(px)}px serif`;
    case 'rounded-heavy':
      return `900 ${String(px)}px sans-serif`;
    case 'hand-painted':
      return `italic 700 ${String(px)}px serif`;
  }
}

/** The name as the sign spells it. */
export function signText(venue: NightVenue): string {
  switch (venue.sign.letterCase) {
    case 'upper':
      return venue.name.toUpperCase();
    case 'lower':
      return venue.name.toLowerCase();
    case 'title':
      return venue.name;
  }
}

function canvasOf(
  width: number,
  height: number,
): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('2D canvas unavailable');
  return { canvas, ctx };
}

function textureOf(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Draw a mark's shapes into a square at (x, y) of `size` pixels. */
export function drawMark(
  ctx: CanvasRenderingContext2D,
  mark: NightMark,
  palette: NightPalette,
  x: number,
  y: number,
  size: number,
): void {
  const k = size / 100;
  for (const shape of mark.shapes) {
    ctx.fillStyle = palette[shape.fill];
    ctx.strokeStyle = palette[shape.fill];
    ctx.beginPath();
    switch (shape.shape) {
      case 'circle':
        ctx.arc(x + shape.cx * k, y + shape.cy * k, shape.r * k, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'ring':
        ctx.lineWidth = shape.width * k;
        ctx.arc(x + shape.cx * k, y + shape.cy * k, shape.r * k, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'rect': {
        ctx.save();
        const cx = x + (shape.x + shape.w / 2) * k;
        const cy = y + (shape.y + shape.h / 2) * k;
        ctx.translate(cx, cy);
        ctx.rotate(((shape.rotate ?? 0) * Math.PI) / 180);
        ctx.roundRect(
          (-shape.w / 2) * k,
          (-shape.h / 2) * k,
          shape.w * k,
          shape.h * k,
          (shape.rx ?? 0) * k,
        );
        ctx.fill();
        ctx.restore();
        break;
      }
      case 'polygon':
        shape.points.forEach(([px, py], index) => {
          if (index === 0) ctx.moveTo(x + px * k, y + py * k);
          else ctx.lineTo(x + px * k, y + py * k);
        });
        ctx.closePath();
        ctx.fill();
        break;
    }
  }
}

/** Tube letters with a glow: drawn twice, the halo wide and soft, the core crisp. */
function glowText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  colour: string,
  glow: number,
): void {
  ctx.shadowColor = colour;
  ctx.shadowBlur = glow;
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = glow * 0.35;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText(text, x, y);
}

export interface SignTexture {
  readonly texture: CanvasTexture;
  /** Width over height, so the plane it goes on is not stretched. */
  readonly aspect: number;
}

/**
 * A horizontal name sign: mark on the left, the name beside it, lit. Used
 * for halo letters, fascia signs and the roof-edge name.
 */
export function nameSign(venue: NightVenue, withMark = true): SignTexture {
  const height = 160;
  const fontPx = 92;
  const probe = canvasOf(8, 8).ctx;
  probe.font = letteringFont(venue.sign.lettering, fontPx);
  const text = signText(venue);
  const textWidth = probe.measureText(text).width;
  const squeeze = venue.sign.lettering === 'condensed-caps' ? 0.78 : 1;
  const markSize = withMark ? 120 : 0;
  const width = Math.ceil(textWidth * squeeze + markSize + 120);
  const { canvas, ctx } = canvasOf(width, height);
  if (withMark) drawMark(ctx, venue.mark, venue.palette, 40, 20, markSize);
  ctx.save();
  ctx.translate(markSize + 70, height / 2 + 4);
  ctx.scale(squeeze, 1);
  ctx.font = letteringFont(venue.sign.lettering, fontPx);
  ctx.textBaseline = 'middle';
  glowText(ctx, text, 0, 0, venue.palette[venue.sign.letters], 26);
  ctx.restore();
  return { texture: textureOf(canvas), aspect: width / height };
}

/** A vertical blade: the name stacked letter by letter down a tall panel. */
export function bladeSign(venue: NightVenue): SignTexture {
  const letters = signText(venue).replace(/\s+/g, ' ').split('');
  const cell = 96;
  const width = 170;
  const height = letters.length * cell + 120;
  const { canvas, ctx } = canvasOf(width, height);
  ctx.fillStyle = 'rgba(6,8,14,0.92)';
  ctx.roundRect(10, 10, width - 20, height - 20, 18);
  ctx.fill();
  ctx.strokeStyle = venue.palette.accent;
  ctx.lineWidth = 6;
  ctx.shadowColor = venue.palette.accent;
  ctx.shadowBlur = 18;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.font = letteringFont(venue.sign.lettering, 82);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  letters.forEach((letter, index) => {
    if (letter === ' ') return;
    glowText(ctx, letter, width / 2, 70 + index * cell, venue.palette[venue.sign.letters], 22);
  });
  return { texture: textureOf(canvas), aspect: width / height };
}

/** A lit board of lines: the marquee's letter board, the gable screen, a poster. */
export interface BoardLine {
  readonly text: string;
  readonly colour: string;
  /** Pixel size of the letters. */
  readonly size: number;
  readonly font?: NightLettering;
  /** Plain letters, no glow: a marquee's black letters on its lit board. */
  readonly plain?: boolean;
}

export function boardSign(
  lines: readonly BoardLine[],
  width: number,
  height: number,
  background: string,
  frame?: string,
): SignTexture {
  const { canvas, ctx } = canvasOf(width, height);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  if (frame !== undefined) {
    ctx.strokeStyle = frame;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, width - 10, height - 10);
  }
  const total = lines.reduce((sum, line) => sum + line.size * 1.25, 0);
  let y = (height - total) / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const line of lines) {
    y += line.size * 0.625;
    ctx.font = letteringFont(line.font ?? 'condensed-caps', line.size);
    const measured = ctx.measureText(line.text).width;
    const fit = Math.min(1, (width * 0.9) / Math.max(1, measured));
    ctx.save();
    ctx.translate(width / 2, y);
    ctx.scale(fit, 1);
    if (line.plain === true) {
      ctx.fillStyle = line.colour;
      ctx.fillText(line.text, 0, 0);
    } else {
      glowText(ctx, line.text, 0, 0, line.colour, 14);
    }
    ctx.restore();
    y += line.size * 0.625;
  }
  return { texture: textureOf(canvas), aspect: width / height };
}

/** The poster wall: one poster per night this week, from the programme. */
export function posterSheet(
  posters: readonly { title: string; act: string; when: string; colour: string; ink: string }[],
): SignTexture {
  const w = 1024;
  const h = 512;
  const { canvas, ctx } = canvasOf(w, h);
  ctx.fillStyle = '#1b1a1f';
  ctx.fillRect(0, 0, w, h);
  const cols = 4;
  const rows = 2;
  const pw = w / cols;
  const ph = h / rows;
  posters.slice(0, cols * rows).forEach((poster, index) => {
    const x = (index % cols) * pw;
    const y = Math.floor(index / cols) * ph;
    ctx.fillStyle = poster.colour;
    ctx.fillRect(x + 8, y + 8, pw - 16, ph - 16);
    ctx.fillStyle = poster.ink;
    ctx.textAlign = 'center';
    ctx.font = letteringFont('condensed-caps', 34);
    ctx.fillText(poster.title.toUpperCase(), x + pw / 2, y + 70, pw - 30);
    ctx.font = letteringFont('monoline', 26);
    ctx.fillText(poster.act, x + pw / 2, y + 130, pw - 30);
    ctx.font = letteringFont('condensed-caps', 22);
    ctx.fillText(poster.when, x + pw / 2, y + ph - 40, pw - 30);
    ctx.fillRect(x + 30, y + 160, pw - 60, 4);
  });
  return { texture: textureOf(canvas), aspect: w / h };
}

let halo: CanvasTexture | null = null;

/** A soft round glow, white, shared by every halo: tinted by the material. */
export function haloTexture(): CanvasTexture {
  if (halo !== null) return halo;
  const { canvas, ctx } = canvasOf(128, 128);
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,255,0.9)');
  gradient.addColorStop(0.45, 'rgba(255,255,255,0.35)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  halo = textureOf(canvas);
  return halo;
}

/**
 * A lit doorway seen from the street: the room beyond in haze, lit in the
 * venue's two colours, with a few figures against it, so an open door reads
 * as a way in and never as a hole.
 */
export function doorwayGlow(near: string, far: string): SignTexture {
  const w = 256;
  const h = 320;
  const { canvas, ctx } = canvasOf(w, h);
  const back = ctx.createLinearGradient(0, 0, 0, h);
  back.addColorStop(0, far);
  back.addColorStop(0.6, near);
  back.addColorStop(1, '#1a0f14');
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, w, h);
  const haze = ctx.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h * 0.45, w * 0.7);
  haze.addColorStop(0, 'rgba(255,255,255,0.55)');
  haze.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(10,6,14,0.85)';
  for (const [x, s] of [
    [60, 1],
    [118, 1.15],
    [170, 0.95],
    [205, 0.85],
  ] as const) {
    const top = h - 150 * s;
    ctx.beginPath();
    ctx.arc(x, top, 16 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(x - 24 * s, top + 14 * s, 48 * s, 140 * s, 18 * s);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, h - 18, w, 18);
  return { texture: textureOf(canvas), aspect: w / h };
}
