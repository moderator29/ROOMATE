/**
 * The cabin's surfaces, painted in code: woven seat cloth, grained plastic,
 * carpet, the instrument dials, the map screen and the taxi sign.
 *
 * Every texture is near white where it is plain, so the vertex colour of the
 * part it lies on sets the shade and one texture serves every part of a
 * material. Painted once per tab and shared.
 */

import {
  CanvasTexture,
  ClampToEdgeWrapping,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three';
import { DRIVER_DIALS } from '@roomate/content';

/** A small seeded generator, so the weave is the same on every load. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(
  width: number,
  height: number,
): {
  c: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
} {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d');
  if (g === null) throw new Error('no 2d context');
  return { c, g };
}

function finish(c: HTMLCanvasElement, repeat: boolean, colour = true): Texture {
  const texture = new CanvasTexture(c);
  texture.wrapS = repeat ? RepeatWrapping : ClampToEdgeWrapping;
  texture.wrapT = repeat ? RepeatWrapping : ClampToEdgeWrapping;
  if (colour) texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Light noise over a near-white ground: the base of every grain. */
function speckle(g: CanvasRenderingContext2D, size: number, seed: number, amount: number): void {
  const rand = seeded(seed);
  const image = g.getImageData(0, 0, size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const d = (rand() - 0.5) * amount;
    image.data[i] = Math.max(0, Math.min(255, (image.data[i] ?? 0) + d));
    image.data[i + 1] = Math.max(0, Math.min(255, (image.data[i + 1] ?? 0) + d));
    image.data[i + 2] = Math.max(0, Math.min(255, (image.data[i + 2] ?? 0) + d));
  }
  g.putImageData(image, 0, 0);
}

/** Seat cloth: a fine twill with a heathered yarn. */
function paintFabric(): Texture {
  const size = 256;
  const { c, g } = canvas(size, size);
  g.fillStyle = '#e4e4e4';
  g.fillRect(0, 0, size, size);
  const rand = seeded(11);
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const twill = ((x >> 1) + (y >> 1)) % 4 < 2;
      const v = (twill ? 238 : 206) + (rand() - 0.5) * 26;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(x, y, 2, 2);
    }
  }
  return finish(c, true);
}

/** Moulded plastic and vinyl: a soft leather-like grain. */
function paintGrain(): Texture {
  const size = 256;
  const { c, g } = canvas(size, size);
  g.fillStyle = '#efefef';
  g.fillRect(0, 0, size, size);
  const rand = seeded(23);
  for (let i = 0; i < 2600; i += 1) {
    const v = 214 + rand() * 30;
    g.fillStyle = `rgba(${v},${v},${v},0.6)`;
    g.beginPath();
    g.arc(rand() * size, rand() * size, 0.8 + rand() * 1.8, 0, Math.PI * 2);
    g.fill();
  }
  speckle(g, size, 5, 10);
  return finish(c, true);
}

/** Carpet: a dense loop pile. */
function paintCarpet(): Texture {
  const size = 256;
  const { c, g } = canvas(size, size);
  g.fillStyle = '#d8d8d8';
  g.fillRect(0, 0, size, size);
  speckle(g, size, 7, 70);
  return finish(c, true);
}

/**
 * The cluster's face, in pixels, as his picture has it: two big dials side
 * by side with a small one out at each end, and over them the speed in
 * figures and the gear (tens, units, gear). `cluster.ts` lays the needles by it.
 */
export const DIALS_FACE = {
  width: 1024,
  height: 440,
  radius: 158,
  /** Revs, then speed. */
  dials: [
    [348, 272],
    [676, 272],
  ] as const,
  /** Warmth and charge, out at the ends: painted, needles and all. */
  small: {
    radius: 74,
    at: [
      [112, 262],
      [912, 262],
    ] as const,
  },
  figures: [
    { x: 462, y: 58, tall: 104 },
    { x: 526, y: 58, tall: 104 },
    { x: 706, y: 62, tall: 72 },
  ] as const,
} as const;

/** The strip of figures: one cell each, and a blank first. */
export const FIGURES = { order: ' 0123456789PDR', cell: [92, 150] as const } as const;

/** The cluster: a rev dial and a speed dial in warm white on near black, lit. */
function paintDials(): Texture {
  const { width: w, height: h, radius: r } = DIALS_FACE;
  const { c, g } = canvas(w, h);
  g.fillStyle = '#07090c';
  g.fillRect(0, 0, w, h);
  const from = Math.PI * 0.75;
  const { sweep } = DRIVER_DIALS;
  const dial = (
    [cx, cy]: readonly [number, number],
    most: number,
    step: number,
    red: number,
    label: (v: number) => string,
  ): void => {
    const lit = g.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
    lit.addColorStop(0, '#0c1014');
    lit.addColorStop(0.82, '#141b21');
    lit.addColorStop(1, '#090b0e');
    g.fillStyle = lit;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#5b6066';
    g.lineWidth = 3;
    g.stroke();
    g.strokeStyle = '#d99a3e';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(cx, cy, r - 12, from, from + sweep * Math.min(1, red / most));
    g.stroke();
    if (red < most) {
      g.strokeStyle = '#d8482f';
      g.beginPath();
      g.arc(cx, cy, r - 12, from + (red / most) * sweep, from + sweep);
      g.stroke();
    }
    for (let v = 0; v <= most; v += step / 2) {
      const a = from + (v / most) * sweep;
      const major = v % step === 0;
      const inner = r - (major ? 44 : 32);
      g.strokeStyle = v >= red ? '#ee6a50' : '#f6efe0';
      g.lineWidth = major ? 6 : 3;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      g.lineTo(cx + Math.cos(a) * (r - 20), cy + Math.sin(a) * (r - 20));
      g.stroke();
      if (!major) continue;
      g.fillStyle = '#f6efe0';
      g.font = '600 36px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(label(v), cx + Math.cos(a) * (r - 74), cy + Math.sin(a) * (r - 74));
    }
    g.fillStyle = '#23292f';
    g.beginPath();
    g.arc(cx, cy, 20, 0, Math.PI * 2);
    g.fill();
  };
  const [revs, speed] = DIALS_FACE.dials;
  dial(revs, 8, 2, 6.5, String);
  dial(speed, DRIVER_DIALS.kphMost, 20, Number.POSITIVE_INFINITY, String);
  for (const [cx, cy] of DIALS_FACE.small.at) {
    const s = DIALS_FACE.small.radius;
    g.fillStyle = '#10161b';
    g.strokeStyle = '#5b6066';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx, cy, s, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    for (let i = 0; i <= 4; i += 1) {
      const a = Math.PI * (1.1 + 0.2 * i);
      g.strokeStyle = i === 0 ? '#ee6a50' : '#f6efe0';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * s * 0.62, cy + Math.sin(a) * s * 0.62);
      g.lineTo(cx + Math.cos(a) * s * 0.86, cy + Math.sin(a) * s * 0.86);
      g.stroke();
    }
    g.strokeStyle = '#ff8a3c';
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(Math.PI * 1.58) * s * 0.7, cy + Math.sin(Math.PI * 1.58) * s * 0.7);
    g.stroke();
  }
  g.fillStyle = '#b9b2a2';
  g.font = '600 34px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('km/h', 616, 70);
  return finish(c, false);
}

/** The figures the speed and the gear are written in. */
function paintFigures(): Texture {
  const [cw, ch] = FIGURES.cell;
  const { c, g } = canvas(cw * FIGURES.order.length, ch);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${String(ch * 0.94)}px system-ui, sans-serif`;
  [...FIGURES.order].forEach((figure, i) => {
    g.fillStyle = i > 10 ? '#ffb35c' : '#fff6e4';
    g.fillText(figure, (i + 0.5) * cw, ch * 0.54);
  });
  return finish(c, false);
}

/** The middle screen: a map of invented streets, the route in gold. No words. */
function paintScreen(): Texture {
  const w = 320;
  const h = 200;
  const { c, g } = canvas(w, h);
  g.fillStyle = '#1b2731';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#22343f';
  for (let i = 0; i < 9; i += 1) g.fillRect(18 + i * 34, 14 + ((i * 37) % 60), 26, 40);
  g.fillStyle = '#2b5a4a';
  g.beginPath();
  g.ellipse(250, 150, 46, 26, 0.3, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#3d4f5c';
  g.lineWidth = 7;
  for (const [x0, y0, x1, y1] of [
    [0, 60, 320, 84],
    [0, 140, 320, 118],
    [90, 0, 120, 200],
    [210, 0, 186, 200],
  ] as const) {
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  }
  g.strokeStyle = '#e8b84a';
  g.lineWidth = 6;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(160, 196);
  g.lineTo(150, 130);
  g.lineTo(196, 122);
  g.lineTo(204, 72);
  g.lineTo(300, 82);
  g.stroke();
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(160, 160);
  g.lineTo(150, 184);
  g.lineTo(160, 178);
  g.lineTo(170, 184);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.08)';
  g.fillRect(0, 0, w, 24);
  return finish(c, false);
}

/** The roof sign, lit from inside. The one word a taxi has everywhere. */
function paintSign(): Texture {
  const w = 256;
  const h = 72;
  const { c, g } = canvas(w, h);
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#fff6d8');
  grad.addColorStop(1, '#f3d27a');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#2a2116';
  g.font = '800 46px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('TAXI', w / 2, h / 2 + 2);
  return finish(c, false);
}

const DAY_FRONTS = ['#8d7a68', '#7f8a92', '#a08d76', '#6d7780'];
const NIGHT_FRONTS = ['#2b2630', '#232a36', '#332c33', '#1e2531'];

/** What the mirror shows: the street behind, soft, as a small glass has it. Repeats sideways. */
function paintBehind(night: boolean): Texture {
  const w = 512;
  const h = 96;
  const { c, g } = canvas(w, h);
  const rand = seeded(41);
  const sky = g.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, night ? '#0c1730' : '#8fb2d2');
  sky.addColorStop(1, night ? '#2a3350' : '#dbe6ec');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  /* Two rows of fronts, taller at the sides of each street that runs away from him. */
  for (let x = 0; x < w; x += 16) {
    const open = Math.abs(((x + 8) % 256) - 128) / 128;
    const tall = h * (0.1 + 0.62 * open + rand() * 0.08);
    const fronts = night ? NIGHT_FRONTS : DAY_FRONTS;
    g.fillStyle = fronts[Math.floor(rand() * 4)] ?? '#7f8a92';
    g.fillRect(x, h * 0.62 - tall, 17, tall);
    g.fillStyle = night ? 'rgba(255, 205, 130, 0.85)' : 'rgba(255, 232, 190, 0.5)';
    for (let y = h * 0.62 - tall + 6, row = 0; y < h * 0.52; y += 9, row += 1) {
      /* At night not everybody is in. */
      if (!night || (x / 16 + row * 2) % 5 < 2) g.fillRect(x + 4, y, 8, 4);
    }
  }
  const road = g.createLinearGradient(0, h * 0.62, 0, h);
  road.addColorStop(0, night ? '#3a3a42' : '#767a7e');
  road.addColorStop(1, night ? '#15171d' : '#4b4f54');
  g.fillStyle = road;
  g.fillRect(0, h * 0.62, w, h * 0.38);
  g.fillStyle = night ? '#6d6c6a' : '#d8d8d2';
  for (const mid of [0, 256, 512]) {
    g.beginPath();
    g.moveTo(mid + 128, h * 0.62);
    g.lineTo(mid + 134, h);
    g.lineTo(mid + 122, h);
    g.fill();
  }
  return finish(c, true);
}

export interface CabinTextures {
  readonly fabric: Texture;
  readonly grain: Texture;
  readonly carpet: Texture;
  readonly dials: Texture;
  readonly figures: Texture;
  readonly screen: Texture;
  readonly sign: Texture;
  readonly behind: Texture;
  readonly behindNight: Texture;
}

let painted: CabinTextures | null = null;

/** The cabin's textures, painted on first use and shared by every hero car. */
export function cabinTextures(): CabinTextures {
  painted ??= {
    fabric: paintFabric(),
    grain: paintGrain(),
    carpet: paintCarpet(),
    dials: paintDials(),
    figures: paintFigures(),
    screen: paintScreen(),
    sign: paintSign(),
    behind: paintBehind(false),
    behindNight: paintBehind(true),
  };
  return painted;
}
