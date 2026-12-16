/**
 * One mark, every place it appears (`DECISIONS.md` R-33).
 *
 * A brand's mark is one vector: the shapes in its entry. From that one
 * drawing this file makes everything else, so a sign, a cup, a receipt and a
 * cap can never drift apart:
 *
 * - **The sign face**, by day and by night (`signSvg`). The night form follows
 *   the brand's `signage.light`: neon glows on black, a lightbox glows through
 *   its face, halo letters stand dark in front of light thrown on the wall,
 *   a spot-lit board is lit from above, and an unlit one falls dark with the
 *   street.
 * - **The sign atlas** (`signAtlas`): where every sign sits in one texture per
 *   time of day, so a whole street of signs is one material and one draw.
 *   The client paints the atlas at run time from these SVGs. No sign costs a
 *   downloaded byte, which keeps the first load small (R-27).
 * - **Flat marks** (`flatMarkSvg`) in two colours, for the places a full-colour
 *   mark is wrong: the interface (one colour, tinted by the screen), a
 *   receipt (black on white, as a thermal printer would print it), and a
 *   uniform (the trim colour stitched on the cloth colour).
 *
 * Pure string and number work. No clock, no random, no font file: lettering
 * is named by style and drawn with the platform's generic families.
 */

import type { Brand, Lettering, MarkShape, PaletteSlot } from './types.js';

/** WCAG relative luminance of a `#rrggbb`. */
function luminance(hex: string): number {
  const channel = (offset: number): number => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** WCAG contrast ratio between two `#rrggbb` colours, 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * The least contrast a sign's name keeps against its face, day or night.
 * WCAG's floor for large type; a fascia read across a street is large type.
 */
export const SIGN_CONTRAST_FLOOR = 3;

function n(value: number): string {
  return String(Math.round(value * 100) / 100);
}

/** Escapes the five characters that mean something inside SVG text. */
function escapeXml(text: string): string {
  return text
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;')
    .replace(/'/gu, '&apos;');
}

/** One shape, in a colour chosen by the caller. */
function shapeWith(shape: MarkShape, fill: string): string {
  switch (shape.shape) {
    case 'circle':
      return `<circle cx="${n(shape.cx)}" cy="${n(shape.cy)}" r="${n(shape.r)}" fill="${fill}"/>`;
    case 'ring':
      return `<circle cx="${n(shape.cx)}" cy="${n(shape.cy)}" r="${n(shape.r)}" fill="none" stroke="${fill}" stroke-width="${n(shape.width)}"/>`;
    case 'rect': {
      const cx = shape.x + shape.w / 2;
      const cy = shape.y + shape.h / 2;
      const turn =
        shape.rotate === undefined
          ? ''
          : ` transform="rotate(${n(shape.rotate)} ${n(cx)} ${n(cy)})"`;
      const round = shape.rx === undefined ? '' : ` rx="${n(shape.rx)}"`;
      return `<rect x="${n(shape.x)}" y="${n(shape.y)}" width="${n(shape.w)}" height="${n(shape.h)}"${round} fill="${fill}"${turn}/>`;
    }
    case 'polygon':
      return `<polygon points="${shape.points.map(([x, y]) => `${n(x)},${n(y)}`).join(' ')}" fill="${fill}"/>`;
  }
}

/** The mark's shapes in its own colours, without the `<svg>` wrapper. */
export function markShapes(brand: Brand): string {
  return brand.mark.shapes.map((shape) => shapeWith(shape, brand.palette[shape.fill])).join('');
}

/**
 * The mark as a standalone SVG document, 100 x 100, in full colour.
 *
 * `background` puts the brand's paper behind it, which is how it sits on a
 * menu, a cup or a bag; without it the mark is transparent.
 */
export function markSvg(brand: Brand, options: { readonly background?: boolean } = {}): string {
  const ground =
    options.background === true
      ? `<rect width="100" height="100" fill="${brand.palette.paper}"/>`
      : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="${escapeXml(brand.name)}">${ground}${markShapes(brand)}</svg>`;
}

// ---------------------------------------------------------------------------
// Flat marks
// ---------------------------------------------------------------------------

/** Where a flat mark is used. Each has its own two colours. */
export type FlatUse = 'interface' | 'receipt' | 'uniform';

/**
 * Which palette slots print as the ink and which drop out to the ground.
 *
 * A brand can say so itself in `mark.flat`. Otherwise the split is made by
 * lightness: every slot the mark uses that is nearer the darkest colour in
 * the mark prints, and every slot nearer the lightest drops out. That keeps
 * the drawing's own figure and ground: a pale slice cut from a dark pizza
 * stays a cut, and a dark bean on a pale ground stays a bean.
 */
export function flatInkSlots(brand: Brand): ReadonlySet<PaletteSlot> {
  const used = [...new Set(brand.mark.shapes.map((shape) => shape.fill))];
  const override = brand.mark.flat;
  if (override !== undefined) {
    return new Set(used.filter((slot) => override[slot] !== 'ground'));
  }
  const light = used.map((slot) => luminance(brand.palette[slot]));
  const darkest = Math.min(...light);
  const lightest = Math.max(...light);
  const middle = (darkest + lightest) / 2;
  return new Set(used.filter((slot) => luminance(brand.palette[slot]) <= middle));
}

/** The two colours a flat mark is printed in, by where it is used. */
export function flatColours(
  brand: Brand,
  use: FlatUse,
): { readonly ink: string; readonly ground: string } {
  if (use === 'interface') return { ink: 'currentColor', ground: 'none' };
  if (use === 'receipt') return { ink: '#000000', ground: '#ffffff' };
  return { ink: brand.palette[brand.uniform.trim], ground: brand.palette[brand.uniform.main] };
}

/**
 * The mark in two colours. For the interface the ink is `currentColor` and
 * the ground is left clear, so a screen tints it like any other icon.
 */
export function flatMarkSvg(brand: Brand, use: FlatUse): string {
  const inkSlots = flatInkSlots(brand);
  const { ink, ground } = flatColours(brand, use);
  /*
   * Drawn as a mask rather than as two fills, so a shape that drops out
   * really cuts through what is under it: a pale slice taken out of a dark
   * pizza is a hole, not a transparent shape lying on top of the pizza.
   */
  const id = `flat-${brand.id}-${use}`;
  const cuts = brand.mark.shapes
    .map((shape) => shapeWith(shape, inkSlots.has(shape.fill) ? '#ffffff' : '#000000'))
    .join('');
  const back = ground === 'none' ? '' : `<rect width="100" height="100" fill="${ground}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="${escapeXml(brand.name)}"><defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#000000"/>${cuts}</mask></defs>${back}<rect width="100" height="100" fill="${ink}" mask="url(#${id})"/></svg>`;
}

// ---------------------------------------------------------------------------
// Sign faces
// ---------------------------------------------------------------------------

export type SignTime = 'day' | 'night';

/** A sign face is four times as wide as it is tall: a fascia, read across a street. */
export const SIGN_FACE = { width: 512, height: 128 } as const;

/** Lettering styles in the platform's generic families. Never a font file. */
export const LETTERING: Readonly<
  Record<
    Lettering,
    {
      readonly family: string;
      readonly weight: number;
      /** Extra space between letters, in pixels of the face. */
      readonly spacing: number;
      /** A letter's width as a share of the type size, to fit a name to the face. */
      readonly width: number;
    }
  >
> = {
  'rounded-heavy': {
    family: 'ui-rounded, system-ui, sans-serif',
    weight: 800,
    spacing: 0,
    width: 0.64,
  },
  'condensed-caps': { family: 'system-ui, sans-serif', weight: 700, spacing: 2, width: 0.66 },
  'wide-geometric': { family: 'system-ui, sans-serif', weight: 600, spacing: 6, width: 0.72 },
  // Serif and monoline are drawn heavier than their book weights: a hairline
  // vanishes on a fascia thirty metres away (creative review, 14 December).
  'high-contrast-serif': { family: 'Georgia, serif', weight: 700, spacing: 2, width: 0.68 },
  slab: { family: 'Rockwell, Georgia, serif', weight: 700, spacing: 1, width: 0.68 },
  monoline: { family: 'system-ui, sans-serif', weight: 500, spacing: 4, width: 0.62 },
  stencil: { family: 'ui-monospace, monospace', weight: 700, spacing: 3, width: 0.62 },
  'hand-painted': { family: 'cursive, serif', weight: 600, spacing: 0, width: 0.58 },
};

/** A brand's lettering as a canvas font: weight and family, for painted adverts. */
export function signFont(brand: Brand, px: number): string {
  const style = LETTERING[brand.signage.lettering];
  return `${String(style.weight)} ${String(px)}px ${style.family}`;
}

/** The sign's name in the brand's own case. */
export function signText(brand: Brand): string {
  if (brand.signage.letterCase === 'upper') return brand.name.toUpperCase();
  if (brand.signage.letterCase === 'lower') return brand.name.toLowerCase();
  return brand.name;
}

/** The face colour: the primary, unless the letters are the primary. */
export function signFaceSlot(brand: Brand): PaletteSlot {
  return brand.signage.letters === 'primary' ? 'secondary' : 'primary';
}

/** Mixes a hex colour towards black by `keep` (1 keeps it, 0 is black). */
function dim(hex: string, keep: number): string {
  const channel = (offset: number): string =>
    Math.round(parseInt(hex.slice(offset, offset + 2), 16) * keep)
      .toString(16)
      .padStart(2, '0');
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

/** What a sign face is painted in at one time of day. */
export interface SignColours {
  /** The face behind the name. */
  readonly back: string;
  /** The tile the mark sits on. */
  readonly markGround: string;
  /** The name. */
  readonly textFill: string;
  /** An SVG filter with id `g` for the name's glow, or empty for none. */
  readonly glow: string;
}

/**
 * The sign's colours by day or by night.
 *
 * By night the face follows the brand's `signage.light`. Whatever the light
 * does, the name never drops below `SIGN_CONTRAST_FLOOR` against its face: a
 * dark name in front of a dimmed face (a halo sign, an unlit board) is lit
 * instead in the palette's paper or ink, whichever reads, so no wordmark
 * vanishes after dark (creative review, 14 December).
 */
export function signColours(brand: Brand, time: SignTime): SignColours {
  const face = brand.palette[signFaceSlot(brand)];
  const letters = brand.palette[brand.signage.letters];
  const light = brand.signage.light;
  let back = face;
  let markGround = brand.palette.paper;
  let textFill = letters;
  let glow = '';
  if (time === 'night') {
    if (light === 'neon') {
      back = '#0b0c10';
      markGround = '#0b0c10';
      glow = `<filter id="g" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
    } else if (light === 'halo') {
      back = dim(face, 0.45);
      glow = `<filter id="g" x="-20%" y="-50%" width="140%" height="200%"><feMorphology operator="dilate" radius="2" in="SourceAlpha" result="d"/><feFlood flood-color="#fff1cc" flood-opacity="0.45"/><feComposite in2="d" operator="in"/><feGaussianBlur stdDeviation="4" result="h"/><feMerge><feMergeNode in="h"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
    } else if (light === 'spot-lit') {
      back = dim(face, 0.6);
    } else if (light === 'unlit') {
      back = dim(face, 0.3);
      markGround = dim(brand.palette.paper, 0.3);
      textFill = dim(letters, 0.4);
    }
    // 'face-lit' and 'backlit' keep their day colours: the face is the light.
  }

  if (contrastRatio(textFill, back) < SIGN_CONTRAST_FLOOR) {
    const options = [brand.palette.paper, brand.palette.ink, '#ffffff', '#000000'];
    textFill = options.reduce((best, next) =>
      contrastRatio(next, back) > contrastRatio(best, back) + 0.5 ? next : best,
    );
  }
  return { back, markGround, textFill, glow };
}

/**
 * The sign face as SVG, `SIGN_FACE` in size: the mark on the left, the name
 * beside it in the brand's lettering.
 *
 * By night the face follows the brand's `signage.light`, and the glow is an
 * SVG blur, so bloom in the renderer has something bright to catch without
 * a white wall ever glowing.
 */
export function signSvg(brand: Brand, time: SignTime): string {
  const { width, height } = SIGN_FACE;
  const style = LETTERING[brand.signage.lettering];
  const text = escapeXml(signText(brand));
  const markSize = height * 0.72;
  const pad = (height - markSize) / 2;
  const textX = pad * 2 + markSize;
  const room = width - textX - pad;
  // Shrink long names to fit rather than letting them run off the face, and
  // pin the drawn length to the room as a last guard against a wide face.
  const length = Math.max(signText(brand).length, 1);
  const fontSize = Math.min(height * 0.42, (room / length - style.spacing) / style.width);
  const estimate = length * (fontSize * style.width + style.spacing);
  const fit = estimate > room ? ` textLength="${n(room)}" lengthAdjust="spacingAndGlyphs"` : '';
  const { back, markGround, textFill, glow } = signColours(brand, time);
  const filterAttr = glow === '' ? '' : ' filter="url(#g)"';
  const light = brand.signage.light;
  const spot =
    time === 'night' && light === 'spot-lit'
      ? `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4d6" stop-opacity="0.35"/><stop offset="1" stop-color="#fff4d6" stop-opacity="0"/></linearGradient></defs><rect width="${width}" height="${height}" fill="url(#s)"/>`
      : '';
  const mark = `<g transform="translate(${n(pad)} ${n(pad)}) scale(${n(markSize / 100)})"><rect width="100" height="100" rx="14" fill="${markGround}"/>${markShapes(brand)}</g>`;
  const name = `<text x="${n(textX)}" y="${n(height / 2)}" dominant-baseline="central" font-family="${style.family}" font-weight="${style.weight}" font-size="${n(fontSize)}" letter-spacing="${style.spacing}" fill="${textFill}"${filterAttr}${fit}>${text}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeXml(brand.name)}"><defs>${glow}</defs><rect width="${width}" height="${height}" fill="${back}"/>${spot}${mark}${name}</svg>`;
}

// ---------------------------------------------------------------------------
// The atlas
// ---------------------------------------------------------------------------

/** One sign's place in the atlas, in pixels and in 0..1 texture coordinates. */
export interface AtlasCell {
  readonly brandId: string;
  readonly x: number;
  readonly y: number;
  readonly u0: number;
  readonly v0: number;
  readonly u1: number;
  readonly v1: number;
}

export interface SignAtlas {
  readonly width: number;
  readonly height: number;
  readonly cells: readonly AtlasCell[];
}

/**
 * Where each brand's sign sits in one texture.
 *
 * The same layout serves the day atlas and the night atlas, so a sign swaps
 * from one to the other by changing the texture, never the geometry. Faces
 * are stacked in columns, in the order given, inside a square-ish power-of-two
 * texture no wider than `maxSize`. The order is the caller's, so a district
 * atlas holds only the brands on its streets.
 */
export function signAtlas(brands: readonly Brand[], maxSize = 2048): SignAtlas {
  const { width: cellW, height: cellH } = SIGN_FACE;
  const columns = Math.max(1, Math.floor(maxSize / cellW));
  const rowsNeeded = Math.ceil(brands.length / columns);
  const usedColumns = Math.min(columns, Math.max(1, brands.length));
  const pow2 = (value: number): number => 2 ** Math.ceil(Math.log2(Math.max(1, value)));
  const width = pow2(usedColumns * cellW);
  const height = pow2(rowsNeeded * cellH);
  if (height > maxSize) {
    throw new Error(`${brands.length} signs do not fit a ${maxSize} atlas; split it by district.`);
  }
  const cells = brands.map((brand, index) => {
    const x = (index % columns) * cellW;
    const y = Math.floor(index / columns) * cellH;
    return {
      brandId: brand.id,
      x,
      y,
      u0: x / width,
      v0: 1 - (y + cellH) / height,
      u1: (x + cellW) / width,
      v1: 1 - y / height,
    };
  });
  return { width, height, cells };
}
