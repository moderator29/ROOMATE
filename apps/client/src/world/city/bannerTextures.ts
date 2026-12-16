/**
 * The banners' faces, painted once into one atlas (`STREET_BANNERS`): each
 * art in each format the street uses it in. District and event banners are
 * laid out from their own words; adverts carry the business's own mark,
 * name, colours and line from the brand bible. Clean type, a clear
 * hierarchy, generous margins, so a banner reads from across the street.
 */

import { CanvasTexture, SRGBColorSpace } from 'three';
import {
  bannerArt,
  brandById,
  contrastRatio,
  markSvg,
  signColours,
  signFont,
  signText,
  type BannerMotif,
  type Brand,
  type EventArt,
  type TenantArt,
} from '@roomate/content';
import type { AtlasRect } from './facadeSignTextures.ts';
import type { BannerFormat } from './bannerPlan.ts';

const ATLAS = 2048;

/** Each format's cell, pixels: the face's own proportions, give or take. */
export const BANNER_CELL: Readonly<Record<BannerFormat, { w: number; h: number }>> = {
  pole: { w: 128, h: 360 },
  hang: { w: 192, h: 240 },
  facade: { w: 96, h: 800 },
  board: { w: 512, h: 150 },
  crown: { w: 512, h: 112 },
};

/** Packing order: tallest rows first. */
const ORDER: readonly BannerFormat[] = ['facade', 'pole', 'hang', 'board', 'crown'];

export interface BannerAtlas {
  readonly texture: CanvasTexture;
  /** Where each `format:art` face is, in UV. */
  readonly rects: ReadonlyMap<string, AtlasRect>;
}

export interface Cell {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Shelf-packs the faces into the atlas, row by row, format by format. */
export function packBanners(
  wanted: readonly { readonly art: string; readonly format: BannerFormat }[],
): ReadonlyMap<string, Cell> {
  const out = new Map<string, Cell>();
  let y = 0;
  for (const format of ORDER) {
    const { w, h } = BANNER_CELL[format];
    let x = 0;
    const mine = wanted.filter((entry) => entry.format === format);
    if (mine.length === 0) continue;
    for (const entry of mine) {
      if (x + w > ATLAS) {
        x = 0;
        y += h;
      }
      if (y + h > ATLAS) break;
      out.set(`${format}:${entry.art}`, { x, y, w, h });
      x += w;
    }
    y += h;
  }
  return out;
}

function uv(cell: Cell): AtlasRect {
  /* A pixel in from the edges, so mipmaps do not bleed a neighbour in. */
  return {
    u0: (cell.x + 1) / ATLAS,
    u1: (cell.x + cell.w - 1) / ATLAS,
    v0: 1 - (cell.y + cell.h - 1) / ATLAS,
    v1: 1 - (cell.y + 1) / ATLAS,
  };
}

/** The largest size, up to `max`, at which `text` fits in `width`. */
function fit(
  context: CanvasRenderingContext2D,
  text: string,
  width: number,
  max: number,
  font: (px: number) => string,
): number {
  let px = max;
  context.font = font(px);
  while (px > 8 && context.measureText(text).width > width) {
    px -= 1;
    context.font = font(px);
  }
  return px;
}

/** Breaks a line into at most `lines` lines that each fit `width`. */
function wrap(
  context: CanvasRenderingContext2D,
  text: string,
  width: number,
  lines: number,
): string[] {
  const words = text.split(' ');
  const out: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line === '' ? word : `${line} ${word}`;
    if (context.measureText(next).width <= width || line === '') {
      line = next;
    } else {
      out.push(line);
      line = word;
    }
  }
  if (line !== '') out.push(line);
  if (out.length <= lines) return out;
  return [...out.slice(0, lines - 1), out.slice(lines - 1).join(' ')];
}

const SANS = (weight: number) => (px: number) =>
  `${String(weight)} ${String(px)}px system-ui, 'Helvetica Neue', Arial, sans-serif`;

function spaced(
  context: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  gap: number,
): void {
  const letters = [...text];
  const widths = letters.map((letter) => context.measureText(letter).width);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (letters.length - 1);
  let x = cx - total / 2;
  context.textAlign = 'left';
  letters.forEach((letter, i) => {
    context.fillText(letter, x, y);
    x += (widths[i] ?? 0) + gap;
  });
  context.textAlign = 'center';
}

function drawMotif(
  context: CanvasRenderingContext2D,
  motif: BannerMotif,
  cx: number,
  cy: number,
  r: number,
): void {
  context.save();
  context.translate(cx, cy);
  context.beginPath();
  switch (motif) {
    case 'star':
      for (let i = 0; i < 10; i += 1) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const rr = i % 2 === 0 ? r : r * 0.45;
        context.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      context.closePath();
      context.fill();
      break;
    case 'snowflake':
      context.lineWidth = Math.max(2, r * 0.16);
      context.lineCap = 'round';
      for (let i = 0; i < 6; i += 1) {
        const a = (i * Math.PI) / 3;
        const ex = Math.cos(a) * r;
        const ey = Math.sin(a) * r;
        context.moveTo(0, 0);
        context.lineTo(ex, ey);
        const bx = Math.cos(a) * r * 0.6;
        const by = Math.sin(a) * r * 0.6;
        for (const turn of [0.6, -0.6]) {
          context.moveTo(bx, by);
          context.lineTo(bx + Math.cos(a + turn) * r * 0.32, by + Math.sin(a + turn) * r * 0.32);
        }
      }
      context.stroke();
      break;
    case 'leaf':
      context.moveTo(0, -r);
      context.quadraticCurveTo(r * 0.95, -r * 0.1, 0, r);
      context.quadraticCurveTo(-r * 0.95, -r * 0.1, 0, -r);
      context.fill();
      break;
    case 'wave':
      context.lineWidth = Math.max(2, r * 0.22);
      context.lineCap = 'round';
      for (const dy of [-0.35, 0.35]) {
        context.moveTo(-r, dy * r);
        context.bezierCurveTo(-r * 0.5, (dy - 0.45) * r, 0, (dy + 0.45) * r, r * 0.5, dy * r);
        context.quadraticCurveTo(r * 0.75, (dy - 0.2) * r, r, dy * r);
      }
      context.stroke();
      break;
    case 'lantern':
      context.roundRect(-r * 0.45, -r * 0.6, r * 0.9, r * 1.2, r * 0.25);
      context.fill();
      context.fillRect(-r * 0.25, -r * 0.85, r * 0.5, r * 0.2);
      context.fillRect(-r * 0.06, -r, r * 0.12, r * 0.2);
      break;
    case 'note':
      context.ellipse(-r * 0.3, r * 0.55, r * 0.34, r * 0.25, -0.4, 0, Math.PI * 2);
      context.fill();
      context.fillRect(-r * 0.02, -r * 0.9, r * 0.14, r * 1.45);
      context.beginPath();
      context.moveTo(r * 0.1, -r * 0.9);
      context.quadraticCurveTo(r * 0.75, -r * 0.6, r * 0.55, -r * 0.1);
      context.lineWidth = Math.max(2, r * 0.14);
      context.stroke();
      break;
    case 'spark':
      context.moveTo(r * 0.2, -r);
      context.lineTo(-r * 0.55, r * 0.1);
      context.lineTo(-r * 0.05, r * 0.1);
      context.lineTo(-r * 0.25, r);
      context.lineTo(r * 0.55, -r * 0.15);
      context.lineTo(r * 0.05, -r * 0.15);
      context.closePath();
      context.fill();
      break;
    case 'keyhole':
      context.arc(0, -r * 0.3, r * 0.42, 0, Math.PI * 2);
      context.moveTo(-r * 0.16, -r * 0.1);
      context.lineTo(-r * 0.34, r);
      context.lineTo(r * 0.34, r);
      context.lineTo(r * 0.16, -r * 0.1);
      context.closePath();
      context.fill();
      break;
    case 'arch':
      context.moveTo(-r * 0.8, r);
      context.lineTo(-r * 0.8, -r * 0.1);
      context.arc(0, -r * 0.1, r * 0.8, Math.PI, 0);
      context.lineTo(r * 0.8, r);
      context.lineTo(r * 0.45, r);
      context.lineTo(r * 0.45, -r * 0.1);
      context.arc(0, -r * 0.1, r * 0.45, 0, Math.PI, true);
      context.lineTo(-r * 0.45, r);
      context.closePath();
      context.fill();
      break;
    case 'diamond':
      context.moveTo(0, -r);
      context.lineTo(r * 0.75, 0);
      context.lineTo(0, r);
      context.lineTo(-r * 0.75, 0);
      context.closePath();
      context.fill();
      break;
    case 'cloud':
      context.arc(-r * 0.4, r * 0.15, r * 0.42, 0, Math.PI * 2);
      context.arc(r * 0.1, -r * 0.15, r * 0.55, 0, Math.PI * 2);
      context.arc(r * 0.55, r * 0.2, r * 0.38, 0, Math.PI * 2);
      context.fill();
      context.fillRect(-r * 0.4, r * 0.1, r * 0.95, r * 0.47);
      break;
    case 'ring':
      context.lineWidth = Math.max(2, r * 0.28);
      context.arc(0, 0, r * 0.75, 0, Math.PI * 2);
      context.stroke();
      break;
  }
  context.restore();
}

const SERIF = (weight: number) => (px: number) =>
  `${String(weight)} ${String(px)}px Georgia, 'Times New Roman', serif`;

/** A tower's tenant: its name in its own letters, its mark, its line. */
function paintTenant(
  context: CanvasRenderingContext2D,
  art: TenantArt,
  format: BannerFormat,
  c: Cell,
): void {
  const font = art.serif ? SERIF(700) : SANS(800);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  if (format === 'facade') {
    paintTallWords(
      context,
      c,
      art.ground,
      art.ink,
      art.accent,
      art.name.toUpperCase(),
      art.line,
      font,
    );
    context.fillStyle = art.accent;
    context.strokeStyle = art.accent;
    drawMotif(context, art.motif, c.x + c.w / 2, c.y + c.h - c.w * 0.62, c.w * 0.34);
    return;
  }
  context.fillStyle = art.ground;
  context.fillRect(c.x, c.y, c.w, c.h);
  const pad = Math.round(c.h * 0.14);
  const r = c.h * 0.32;
  context.fillStyle = art.accent;
  context.strokeStyle = art.accent;
  drawMotif(context, art.motif, c.x + pad + r, c.y + c.h / 2, r);
  const left = c.x + pad * 2 + r * 2;
  const room = c.x + c.w - pad - left;
  const mid = left + room / 2;
  context.fillStyle = art.ink;
  const name = art.serif ? art.name.toUpperCase() : art.name;
  if (format === 'crown') {
    /* Clean: the mark and the name, nothing else, to read from a long way off. */
    fit(context, name, room, Math.round(c.h * 0.56), font);
    context.fillText(name, mid, c.y + c.h * 0.53);
    return;
  }
  fit(context, name, room, Math.round(c.h * 0.4), font);
  context.fillText(name, mid, c.y + c.h * 0.4);
  context.fillStyle = art.accent;
  fit(context, art.line, room, Math.round(c.h * 0.16), SANS(500));
  context.fillText(art.line, mid, c.y + c.h * 0.76);
}

/** A district or event banner in its cell. */
function paintEvent(
  context: CanvasRenderingContext2D,
  art: EventArt,
  format: BannerFormat,
  c: Cell,
): void {
  const pad = Math.round(c.w * 0.1);
  context.fillStyle = art.ground;
  context.fillRect(c.x, c.y, c.w, c.h);
  context.fillStyle = art.ink;
  context.strokeStyle = art.ink;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const cx = c.x + c.w / 2;
  const inner = c.w - pad * 2;
  if (format === 'board') {
    /* Landscape: the motif in a disc on the left, the words to its right. */
    const r = c.h * 0.3;
    context.fillStyle = art.accent;
    context.beginPath();
    context.arc(c.x + pad + r, c.y + c.h / 2, r, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = art.ground;
    context.strokeStyle = art.ground;
    drawMotif(context, art.motif, c.x + pad + r, c.y + c.h / 2, r * 0.62);
    const left = c.x + pad * 2 + r * 2;
    const room = c.x + c.w - pad - left;
    const mid = left + room / 2;
    context.fillStyle = art.accent;
    context.font = SANS(700)(Math.round(c.h * 0.13));
    spaced(context, art.kicker.toUpperCase(), mid, c.y + c.h * 0.2, 3);
    context.fillStyle = art.ink;
    fit(context, art.headline, room, Math.round(c.h * 0.38), SANS(800));
    context.fillText(art.headline, mid, c.y + c.h * 0.5);
    fit(context, art.sub, room, Math.round(c.h * 0.15), SANS(500));
    context.fillText(art.sub, mid, c.y + c.h * 0.8);
    return;
  }
  if (format === 'facade') {
    paintTallWords(
      context,
      c,
      art.ground,
      art.ink,
      art.accent,
      art.headline.toUpperCase(),
      art.kicker,
      SANS(800),
    );
    return;
  }
  /* Portrait: kicker, motif, the headline stacked, a rule, the sub line. */
  const unit = c.h / 12;
  context.font = SANS(700)(Math.round(c.w * 0.085));
  context.fillStyle = art.ink;
  spaced(context, art.kicker.toUpperCase(), cx, c.y + unit * 0.9, 2);
  context.fillStyle = art.accent;
  context.strokeStyle = art.accent;
  drawMotif(context, art.motif, cx, c.y + unit * 2.6, Math.min(c.w * 0.17, unit * 1.05));
  context.fillStyle = art.ink;
  const words = art.headline.split(' ');
  const lines = words.length > 2 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : words;
  const sizes = lines.map((line) =>
    fit(context, line.toUpperCase(), inner, Math.round(unit * 1.9), SANS(800)),
  );
  const size = Math.min(...sizes);
  context.font = SANS(800)(size);
  const blockTop = c.y + unit * 4.1;
  const room = unit * 4.6;
  const step = Math.min(size * 1.08, room / lines.length);
  const start = blockTop + (room - step * lines.length) / 2 + step / 2;
  lines.forEach((line, i) => {
    context.fillText(line.toUpperCase(), cx, start + step * i);
  });
  context.fillStyle = art.accent;
  context.fillRect(c.x + pad * 2, c.y + unit * 9.1, c.w - pad * 4, Math.max(2, unit * 0.12));
  context.fillStyle = art.ink;
  context.font = SANS(500)(Math.round(c.w * 0.085));
  const sub = wrap(context, art.sub, inner, 2);
  sub.forEach((line, i) => {
    context.fillText(line, cx, c.y + unit * (10.0 + i * 0.95) - (sub.length - 1) * unit * 0.45);
  });
  /* A hem in the accent, as a sewn banner has. */
  context.fillStyle = art.accent;
  context.fillRect(c.x, c.y + c.h - unit * 0.28, c.w, unit * 0.28);
}

/** A very tall face: the words turned to read bottom to top, a mark at the top. */
function paintTallWords(
  context: CanvasRenderingContext2D,
  c: Cell,
  ground: string,
  ink: string,
  accent: string,
  words: string,
  small: string,
  font: (px: number) => string,
): void {
  context.fillStyle = ground;
  context.fillRect(c.x, c.y, c.w, c.h);
  context.fillStyle = accent;
  context.fillRect(c.x + c.w * 0.12, c.y + c.w * 0.25, c.w * 0.76, c.w * 0.08);
  context.save();
  context.translate(c.x + c.w / 2, c.y + c.h * 0.56);
  context.rotate(-Math.PI / 2);
  context.fillStyle = ink;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const size = fit(context, words, c.h * 0.7, Math.round(c.w * 0.5), font);
  context.font = font(size);
  context.fillText(words, 0, -c.w * 0.06);
  context.font = SANS(600)(Math.round(c.w * 0.17));
  context.fillStyle = accent;
  context.fillText(small.toUpperCase(), 0, c.w * 0.3, c.h * 0.7);
  context.restore();
}

/** The brand's mark, drawn into a square once its picture has loaded. */
function drawMark(
  context: CanvasRenderingContext2D,
  brand: Brand,
  x: number,
  y: number,
  size: number,
  done: () => void,
): void {
  const image = new Image(100, 100);
  image.onload = () => {
    context.drawImage(image, x, y, size, size);
    done();
  };
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markSvg(brand))}`;
}

/** An advert: the brand's colours, mark, name and line. */
function paintBrand(
  context: CanvasRenderingContext2D,
  brand: Brand,
  line: string,
  format: BannerFormat,
  c: Cell,
  done: () => void,
): void {
  const colours = signColours(brand, 'day');
  const ground = colours.back;
  const ink = colours.textFill;
  const candidates = [brand.palette.accent, brand.palette.secondary, brand.palette.paper, ink];
  const accent =
    candidates.find((colour) => contrastRatio(colour, ground) >= 2.2 && colour !== ink) ?? ink;
  const name = signText(brand);
  const pad = Math.round(Math.min(c.w, c.h) * 0.1);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  if (format === 'facade') {
    paintTallWords(context, c, ground, ink, accent, name, line.split('.')[0] ?? '', (px) =>
      signFont(brand, px),
    );
    const size = c.w * 0.7;
    context.fillStyle = colours.markGround;
    context.fillRect(
      c.x + (c.w - size) / 2 - 3,
      c.y + c.h - size - c.w * 0.2 - 3,
      size + 6,
      size + 6,
    );
    drawMark(context, brand, c.x + (c.w - size) / 2, c.y + c.h - size - c.w * 0.2, size, done);
    return;
  }
  context.fillStyle = ground;
  context.fillRect(c.x, c.y, c.w, c.h);
  if (format === 'board') {
    const size = c.h - pad * 2;
    context.fillStyle = colours.markGround;
    context.fillRect(c.x + pad - 4, c.y + pad - 4, size + 8, size + 8);
    drawMark(context, brand, c.x + pad, c.y + pad, size, done);
    const left = c.x + pad * 2.4 + size;
    const room = c.x + c.w - pad - left;
    const mid = left + room / 2;
    context.fillStyle = ink;
    fit(context, name, room, Math.round(c.h * 0.36), (px) => signFont(brand, px));
    context.fillText(name, mid, c.y + c.h * 0.36);
    context.fillStyle = accent;
    context.fillRect(mid - room * 0.3, c.y + c.h * 0.58, room * 0.6, Math.max(2, c.h * 0.025));
    context.fillStyle = ink;
    fit(context, line, room, Math.round(c.h * 0.16), SANS(500));
    context.fillText(line, mid, c.y + c.h * 0.76);
    return;
  }
  /* Portrait: the mark, the name, a rule, the line. */
  const cx = c.x + c.w / 2;
  const inner = c.w - pad * 2;
  const unit = c.h / 12;
  const size = Math.min(c.w * 0.56, unit * 3.6);
  context.fillStyle = colours.markGround;
  context.beginPath();
  context.roundRect(cx - size / 2 - 5, c.y + unit * 0.8 - 5, size + 10, size + 10, 8);
  context.fill();
  drawMark(context, brand, cx - size / 2, c.y + unit * 0.8, size, done);
  context.fillStyle = ink;
  const nameLines = name.split(' ').length > 1 && format === 'pole' ? name.split(' ') : [name];
  const nameSize = Math.min(
    ...nameLines.map((part) =>
      fit(context, part, inner, Math.round(unit * 1.5), (px) => signFont(brand, px)),
    ),
  );
  context.font = signFont(brand, nameSize);
  const nameTop = c.y + unit * 5.6;
  nameLines.forEach((part, i) => {
    context.fillText(
      part,
      cx,
      nameTop + i * nameSize * 1.05 - ((nameLines.length - 1) * nameSize) / 2,
    );
  });
  context.fillStyle = accent;
  context.fillRect(c.x + pad * 2, c.y + unit * 7.7, c.w - pad * 4, Math.max(2, unit * 0.1));
  context.fillStyle = ink;
  context.font = SANS(500)(Math.round(Math.min(c.w * 0.088, unit * 0.62)));
  const lines = wrap(context, line, inner, 3);
  lines.forEach((text, i) => {
    context.fillText(text, cx, c.y + unit * (8.9 + i * 0.85));
  });
  context.fillStyle = accent;
  context.fillRect(c.x, c.y + c.h - unit * 0.28, c.w, unit * 0.28);
}

/**
 * One art in one format into a cell of any canvas: the atlas, or a screen's
 * pane. `done` runs when a brand's mark has loaded and been drawn. False if
 * there is no such art.
 */
export function paintArt(
  context: CanvasRenderingContext2D,
  id: string,
  format: BannerFormat,
  cell: Cell,
  done: () => void,
): boolean {
  const art = bannerArt(id);
  if (art === undefined) return false;
  if (art.kind === 'event') {
    paintEvent(context, art, format, cell);
    return true;
  }
  if (art.kind === 'tenant') {
    paintTenant(context, art, format, cell);
    return true;
  }
  const brand = brandById(art.brandId);
  if (brand === undefined) return false;
  paintBrand(context, brand, art.line ?? brand.tagline, format, cell, done);
  return true;
}

/** Paints every wanted face into one texture. Marks arrive a moment later. */
export function paintBanners(
  wanted: readonly { readonly art: string; readonly format: BannerFormat }[],
): BannerAtlas {
  const cells = packBanners(wanted);
  const element = document.createElement('canvas');
  element.width = ATLAS;
  element.height = ATLAS;
  const texture = new CanvasTexture(element);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const rects = new Map<string, AtlasRect>();
  const context = element.getContext('2d');
  if (context === null) return { texture, rects };
  const done = (): void => {
    texture.needsUpdate = true;
  };
  for (const [key, cell] of cells) {
    const [format, id] = key.split(':') as [BannerFormat, string];
    if (paintArt(context, id, format, cell, done)) rects.set(key, uv(cell));
  }
  texture.needsUpdate = true;
  return { texture, rects };
}
