/**
 * The painters the dining print atlas calls: a menu's lines with their
 * prices, a lit line of neon, a small notice, and the pictures restaurants
 * hang. Everything is drawn in the room's own colours and the brand's own
 * lettering family (the platform's generic families, never a font file),
 * so a print belongs to its room.
 *
 * Pictures are painted, not photographs: soft shapes in a limited palette,
 * the way a stylised world's art looks. No real artwork is copied.
 */

import { Color } from 'three';
import type { WallArtKind } from '@roomate/content';
import type { Rgb } from '../../fitKit.ts';
import type { Painter } from './atlas.ts';

const scratch = new Color();

/** A linear colour as the canvas wants it (sRGB). */
export function css(colour: Rgb, alpha = 1): string {
  scratch.setRGB(colour[0], colour[1], colour[2]);
  const hex = scratch.getHexString();
  if (alpha >= 1) return `#${hex}`;
  const n = parseInt(hex, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export interface Lettering {
  readonly family: string;
  readonly weight: number;
}

/** Sets the font at the largest size up to `size` that fits `text` in `width`. */
function fit(
  c: CanvasRenderingContext2D,
  text: string,
  width: number,
  size: number,
  type: Lettering,
): number {
  let s = size;
  for (let i = 0; i < 12; i += 1) {
    c.font = `${type.weight} ${Math.round(s)}px ${type.family}`;
    if (c.measureText(text).width <= width) break;
    s *= 0.9;
  }
  return s;
}

export interface MenuRow {
  readonly name: string;
  readonly price: string;
}

/**
 * Rows of a menu on a transparent ground, `slots` rows to the cell: the
 * dish at the left, dots, the price at the right.
 */
export function menuRows(
  rows: readonly MenuRow[],
  slots: number,
  ink: Rgb,
  type: Lettering,
): Painter {
  return (c, w, h) => {
    const step = h / Math.max(1, slots);
    const size = step * 0.74;
    c.fillStyle = css(ink);
    c.textBaseline = 'middle';
    rows.forEach((row, i) => {
      const y = step * (i + 0.5);
      c.textAlign = 'right';
      fit(c, row.price, w * 0.22, size, { family: type.family, weight: 700 });
      const priceWidth = c.measureText(row.price).width;
      c.fillText(row.price, w - 2, y);
      c.textAlign = 'left';
      fit(c, row.name, w - priceWidth - size * 1.6, size, type);
      const nameWidth = c.measureText(row.name).width;
      c.fillText(row.name, 2, y);
      /* The leader dots between the dish and its price. */
      c.fillStyle = css(ink, 0.45);
      for (let x = nameWidth + size * 0.5; x < w - priceWidth - size * 0.45; x += size * 0.32)
        c.fillRect(x, y + size * 0.22, Math.max(1, size * 0.07), Math.max(1, size * 0.07));
      c.fillStyle = css(ink);
    });
  };
}

/**
 * One dish on a transparent cell: its name, word under word if the cell is
 * narrow, and its price under that in bold.
 */
export function dishCard(row: MenuRow, ink: Rgb, type: Lettering): Painter {
  return (c, w, h) => {
    const words = row.name.split(' ');
    const narrow = w < h;
    const lines = narrow ? words : [row.name];
    const rows = lines.length + (row.price === '' ? 0 : 1);
    const step = h / (rows + 0.4);
    c.fillStyle = css(ink);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const size = Math.min(...lines.map((line) => fit(c, line, w * 0.9, step * 0.8, type)));
    c.font = `${type.weight} ${Math.round(size)}px ${type.family}`;
    lines.forEach((line, i) => c.fillText(line, w / 2, step * (i + 0.7)));
    if (row.price === '') return;
    fit(c, row.price, w * 0.8, step * 0.85, { family: type.family, weight: 800 });
    c.fillText(row.price, w / 2, step * (lines.length + 0.75));
  };
}

/** One line of writing across a transparent cell, centred and fitted. */
export function heading(text: string, ink: Rgb, type: Lettering): Painter {
  return (c, w, h) => {
    fit(c, text, w * 0.94, h * 0.72, type);
    c.fillStyle = css(ink);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, w / 2, h / 2);
  };
}

/**
 * A lit line of neon on its dark backing panel. The glow is a soft halo
 * drawn first, behind the letters; the letters themselves are solid tube
 * colour with a pale core and a crisp dark edge, so every word reads sharp
 * on a phone and nothing smears.
 */
export function neon(text: string, tube: Rgb, type: Lettering): Painter {
  return (c, w, h) => {
    const r = h * 0.18;
    c.fillStyle = 'rgba(22, 20, 24, 0.82)';
    c.beginPath();
    c.roundRect(0, 0, w, h, r);
    c.fill();
    const bold = { family: type.family, weight: Math.max(700, type.weight) };
    fit(c, text, w * 0.9, h * 0.6, bold);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const x = w / 2;
    const y = h / 2 + h * 0.02;
    /* The halo, behind. */
    c.shadowColor = css(tube, 0.9);
    c.shadowBlur = h * 0.16;
    c.fillStyle = css(tube, 0.55);
    c.fillText(text, x, y);
    c.shadowBlur = 0;
    /* The letters: a dark edge, the tube colour, then the pale core. */
    c.lineJoin = 'round';
    c.lineWidth = Math.max(2, h * 0.035);
    c.strokeStyle = 'rgba(20, 16, 18, 0.9)';
    c.strokeText(text, x, y);
    c.fillStyle = css(tube);
    c.fillText(text, x, y);
    c.lineWidth = Math.max(1, h * 0.012);
    c.strokeStyle = css([0.6 + tube[0] * 0.4, 0.6 + tube[1] * 0.4, 0.6 + tube[2] * 0.4]);
    c.strokeText(text, x, y);
  };
}

/** A small printed notice: a pale card, a rule in the room's colour, the words on two lines at most. */
export function notice(text: string, paper: Rgb, ink: Rgb, rule: Rgb, type: Lettering): Painter {
  return (c, w, h) => {
    c.fillStyle = css(paper);
    c.fillRect(0, 0, w, h);
    c.fillStyle = css(rule);
    c.fillRect(0, 0, w, h * 0.12);
    const words = text.split(' ');
    const half = Math.ceil(words.length / 2);
    const lines =
      words.length > 3 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [text];
    c.fillStyle = css(ink);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const size = Math.min(...lines.map((line) => fit(c, line, w * 0.86, h * 0.3, type)));
    c.font = `${type.weight} ${Math.round(size)}px ${type.family}`;
    lines.forEach((line, i) =>
      c.fillText(line, w / 2, h * 0.56 + (i - (lines.length - 1) / 2) * size * 1.2),
    );
  };
}

/** A room's palette for its pictures: four colours, lightest first. */
export interface ArtPalette {
  readonly ground: Rgb;
  readonly a: Rgb;
  readonly b: Rgb;
  readonly c: Rgb;
  readonly ink: Rgb;
}

/** A small seeded number in [0, 1): the same picture every time. */
function roll(seed: number, n: number): number {
  const x = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

type Art = (c: CanvasRenderingContext2D, w: number, h: number, p: ArtPalette, seed: number) => void;

/** Hills going back in the palette's tones under a low sun, water at the foot. */
const landscape: Art = (c, w, h, p, seed) => {
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, css(p.ground));
  sky.addColorStop(1, css(p.c));
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  c.fillStyle = css(p.a);
  c.beginPath();
  c.arc(w * (0.3 + roll(seed, 1) * 0.4), h * 0.42, h * 0.12, 0, Math.PI * 2);
  c.fill();
  const tones = [p.c, p.b, p.ink];
  tones.forEach((tone, k) => {
    c.fillStyle = css(tone, k === 2 ? 0.85 : 1);
    c.beginPath();
    c.moveTo(0, h);
    const base = h * (0.55 + k * 0.12);
    for (let x = 0; x <= w; x += w / 24)
      c.lineTo(x, base - Math.sin((x / w) * Math.PI * (1.5 + k) + seed + k) * h * 0.08);
    c.lineTo(w, h);
    c.fill();
  });
};

/** A bowl of fruit and a jug on a table edge, in flat soft shapes. */
const stillLife: Art = (c, w, h, p, seed) => {
  c.fillStyle = css(p.ground);
  c.fillRect(0, 0, w, h);
  c.fillStyle = css(p.c);
  c.fillRect(0, h * 0.68, w, h * 0.32);
  /* The jug. */
  c.fillStyle = css(p.b);
  c.beginPath();
  c.ellipse(w * 0.72, h * 0.52, w * 0.12, h * 0.2, 0, 0, Math.PI * 2);
  c.fill();
  c.fillRect(w * 0.66, h * 0.26, w * 0.12, h * 0.12);
  /* The fruit, heaped. */
  const fruit = [p.a, p.ink, p.a, p.b];
  for (let i = 0; i < 4; i += 1) {
    c.fillStyle = css(fruit[i] ?? p.a);
    c.beginPath();
    c.arc(
      w * (0.24 + i * 0.07 + roll(seed, i) * 0.02),
      h * (0.6 - (i % 2) * 0.07),
      w * 0.075,
      0,
      Math.PI * 2,
    );
    c.fill();
  }
  /* The bowl over them. */
  c.fillStyle = css(p.ink);
  c.beginPath();
  c.ellipse(w * 0.34, h * 0.66, w * 0.2, h * 0.08, 0, 0, Math.PI);
  c.fill();
};

/** Mid-century cut-outs: an arch, a circle and a leaf, overlapping. */
const shapes: Art = (c, w, h, p, seed) => {
  c.fillStyle = css(p.ground);
  c.fillRect(0, 0, w, h);
  c.fillStyle = css(p.a);
  c.beginPath();
  c.arc(w * 0.38, h * 0.62, w * 0.28, Math.PI, 0);
  c.fillRect(w * 0.1, h * 0.62, w * 0.56, h * 0.3);
  c.fill();
  c.fillStyle = css(p.b, 0.9);
  c.beginPath();
  c.arc(w * (0.62 + roll(seed, 2) * 0.1), h * 0.32, w * 0.18, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = css(p.ink);
  c.beginPath();
  c.ellipse(w * 0.7, h * 0.7, w * 0.08, h * 0.2, 0.6, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = css(p.c);
  c.lineWidth = Math.max(2, w * 0.02);
  c.beginPath();
  c.moveTo(w * 0.12, h * 0.18);
  c.quadraticCurveTo(w * 0.4, h * 0.05, w * 0.55, h * 0.24);
  c.stroke();
};

/** A pressed-leaf print: a stem and its leaves on cream. */
const botanical: Art = (c, w, h, p, seed) => {
  c.fillStyle = css(p.ground);
  c.fillRect(0, 0, w, h);
  c.strokeStyle = css(p.ink);
  c.lineWidth = Math.max(1.5, w * 0.012);
  c.beginPath();
  c.moveTo(w * 0.5, h * 0.92);
  c.quadraticCurveTo(w * (0.4 + roll(seed, 3) * 0.2), h * 0.5, w * 0.52, h * 0.1);
  c.stroke();
  for (let i = 0; i < 7; i += 1) {
    const t = 0.18 + i * 0.11;
    const side = i % 2 === 0 ? 1 : -1;
    c.fillStyle = css(i % 3 === 0 ? p.b : p.a);
    c.beginPath();
    c.ellipse(
      w * (0.5 + side * 0.12),
      h * (0.9 - t * 0.85),
      w * 0.12,
      h * 0.035,
      side * 0.5,
      0,
      Math.PI * 2,
    );
    c.fill();
  }
};

/** A city at dusk: towers in the ink, a few windows lit, a band of warm sky. */
const skyline: Art = (c, w, h, p, seed) => {
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, css(p.ink));
  sky.addColorStop(0.7, css(p.a));
  sky.addColorStop(1, css(p.ground));
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  let x = 0;
  for (let i = 0; x < w; i += 1) {
    const bw = w * (0.08 + roll(seed, i) * 0.1);
    const bh = h * (0.25 + roll(seed, i + 40) * 0.45);
    c.fillStyle = css(p.ink);
    c.fillRect(x, h - bh, bw - 2, bh);
    c.fillStyle = css(p.c);
    for (let k = 0; k < 6; k += 1)
      if (roll(seed, i * 7 + k) > 0.55)
        c.fillRect(
          x + bw * 0.2 + (k % 2) * bw * 0.35,
          h - bh + 6 + Math.floor(k / 2) * bh * 0.2,
          bw * 0.15,
          bh * 0.06,
        );
    x += bw;
  }
};

/** The house raccoon in oils: a portrait of the founder of the place, in a collar. */
const portrait: Art = (c, w, h, p) => {
  c.fillStyle = css(p.b);
  c.fillRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h * 0.46;
  const r = Math.min(w, h) * 0.26;
  /* Shoulders and collar. */
  c.fillStyle = css(p.ink);
  c.beginPath();
  c.ellipse(cx, h * 1.02, w * 0.42, h * 0.3, 0, Math.PI, 0);
  c.fill();
  c.fillStyle = css(p.ground);
  c.beginPath();
  c.moveTo(cx - r * 0.5, h * 0.74);
  c.lineTo(cx, h * 0.86);
  c.lineTo(cx + r * 0.5, h * 0.74);
  c.fill();
  /* Ears, head, the mask and the muzzle. */
  c.fillStyle = '#7d7a78';
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(cx + s * r * 0.95, cy - r * 0.35);
    c.lineTo(cx + s * r * 0.75, cy - r * 1.15);
    c.lineTo(cx + s * r * 0.25, cy - r * 0.8);
    c.fill();
  }
  c.beginPath();
  c.ellipse(cx, cy, r, r * 0.9, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#2b2a2c';
  c.beginPath();
  c.ellipse(cx, cy - r * 0.05, r * 0.85, r * 0.28, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#eeeae2';
  c.beginPath();
  c.ellipse(cx, cy + r * 0.42, r * 0.45, r * 0.32, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#fffaf0';
  for (const s of [-1, 1]) {
    c.beginPath();
    c.arc(cx + s * r * 0.38, cy - r * 0.05, r * 0.1, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#1d1d1f';
  c.beginPath();
  c.ellipse(cx, cy + r * 0.3, r * 0.12, r * 0.08, 0, 0, Math.PI * 2);
  c.fill();
};

/** Bold bands and a disc, like a gig poster without the words. */
const stripes: Art = (c, w, h, p, seed) => {
  c.fillStyle = css(p.ground);
  c.fillRect(0, 0, w, h);
  const bands = [p.a, p.b, p.c, p.ink];
  bands.forEach((band, i) => {
    c.fillStyle = css(band);
    c.fillRect(0, h * (0.5 + i * 0.12), w, h * 0.12);
  });
  c.fillStyle = css(p.a);
  c.beginPath();
  c.arc(w * (0.4 + roll(seed, 5) * 0.2), h * 0.3, Math.min(w, h) * 0.2, 0, Math.PI * 2);
  c.fill();
};

const ART: Readonly<Record<Exclude<WallArtKind, 'poster'>, Art>> = {
  landscape,
  'still-life': stillLife,
  shapes,
  botanical,
  skyline,
  portrait,
  stripes,
};

/** A picture for a frame, edge to edge in its cell. */
export function picture(
  kind: Exclude<WallArtKind, 'poster'>,
  palette: ArtPalette,
  seed: number,
): Painter {
  return (c, w, h) => ART[kind](c, w, h, palette, seed);
}

/** A printed poster: a block of colour, the headline set big, the house's name small under it. */
export function poster(
  headline: string,
  house: string,
  palette: ArtPalette,
  type: Lettering,
): Painter {
  return (c, w, h) => {
    c.fillStyle = css(palette.a);
    c.fillRect(0, 0, w, h);
    c.fillStyle = css(palette.b);
    c.beginPath();
    c.arc(w * 0.5, h * 0.36, w * 0.3, 0, Math.PI * 2);
    c.fill();
    const words = headline.split(' ');
    const half = Math.ceil(words.length / 2);
    const lines =
      words.length > 2 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [headline];
    c.fillStyle = css(palette.ground);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const size = Math.min(...lines.map((line) => fit(c, line, w * 0.86, h * 0.13, type)));
    c.font = `${type.weight} ${Math.round(size)}px ${type.family}`;
    lines.forEach((line, i) => c.fillText(line, w / 2, h * 0.72 + i * size * 1.1));
    fit(c, house.toUpperCase(), w * 0.6, h * 0.05, { family: type.family, weight: 600 });
    c.fillStyle = css(palette.ink);
    c.fillText(house.toUpperCase(), w / 2, h * 0.93);
  };
}
