/**
 * The cabin's painted surfaces: the seat-back flight map (FLY-013), what a
 * window shows (the field on the ground or cloud in the air), the seatbelt
 * sign, the EXIT signs, the row placards, and ROOMATE's own brand on the
 * forward bulkhead and the business headrests' small crown.
 */

import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import {
  AIRLINER_CABIN,
  ROOMATE_AIRLINE_NAME,
  ROOMATE_CABIN_BRAND as CABIN_BRAND,
  ROOMATE_LIVERY_COLOURS,
} from '@roomate/content';
import {
  paintCrown,
  paintRingMark,
  paintWordmark,
  whenBrandFaceLoads,
  wordmarkWidth,
} from '../brand/roomateMark.ts';

const SANS = '"Inter", "Helvetica Neue", Arial, sans-serif';

function canvas(width: number, height: number): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c.getContext('2d');
}

function finish(g: CanvasRenderingContext2D): Texture {
  const made = new CanvasTexture(g.canvas);
  made.colorSpace = SRGBColorSpace;
  return made;
}

/** The moving map: sea, two coasts, a dotted arc, the little plane on it. */
export function flightMapTexture(): Texture | null {
  const g = canvas(256, 160);
  if (g === null) return null;
  g.fillStyle = '#16324a';
  g.fillRect(0, 0, 256, 160);
  g.fillStyle = '#2f5a4a';
  g.beginPath();
  g.moveTo(0, 30);
  g.bezierCurveTo(50, 50, 60, 110, 20, 160);
  g.lineTo(0, 160);
  g.fill();
  g.beginPath();
  g.moveTo(256, 10);
  g.bezierCurveTo(200, 40, 190, 120, 256, 150);
  g.fill();
  g.strokeStyle = '#f2c75c';
  g.lineWidth = 3;
  g.setLineDash([6, 6]);
  g.beginPath();
  g.moveTo(34, 112);
  g.quadraticCurveTo(128, 20, 224, 80);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(120, 52, 6, 0, Math.PI * 2);
  g.fill();
  g.font = `600 14px ${SANS}`;
  g.fillText('1 h 42 to go', 12, 148);
  /* The airline's bar across the top: the ring mark and the flight. */
  g.fillStyle = ROOMATE_LIVERY_COLOURS.indigoDeep;
  g.fillRect(0, 0, 256, 24);
  g.fillStyle = CABIN_BRAND.bulkheadGold;
  g.fillRect(0, 24, 256, 2);
  paintRingMark(g, 14, 13, 14, CABIN_BRAND.bulkheadGold, ROOMATE_LIVERY_COLOURS.indigoDeep);
  g.fillStyle = ROOMATE_LIVERY_COLOURS.pearl;
  g.font = `700 12px ${SANS}`;
  g.fillText(`${ROOMATE_AIRLINE_NAME} 214`, 28, 17);
  g.textAlign = 'right';
  g.font = `600 11px ${SANS}`;
  g.fillText('11 000 m  ·  840 km/h', 248, 17);
  g.textAlign = 'left';
  return finish(g);
}

/** A soft cloud: overlapping puffs, lit from above, grey underneath. */
function cloud(g: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  const puffs: readonly (readonly [number, number, number])[] = [
    [0, 0, 1],
    [-0.9, 0.25, 0.7],
    [0.95, 0.2, 0.75],
    [-0.35, -0.45, 0.65],
    [0.45, -0.4, 0.6],
    [1.7, 0.4, 0.5],
    [-1.6, 0.45, 0.45],
  ];
  for (const [dx, dy, r] of puffs) {
    const cx = x + dx * size;
    const cy = y + dy * size;
    const radius = r * size;
    const shade = g.createRadialGradient(cx, cy - radius * 0.4, radius * 0.1, cx, cy, radius);
    shade.addColorStop(0, 'rgba(255,255,255,1)');
    shade.addColorStop(0.7, 'rgba(244,247,250,0.95)');
    shade.addColorStop(1, 'rgba(214,224,234,0)');
    g.fillStyle = shade;
    g.beginPath();
    g.arc(cx, cy, radius, 0, Math.PI * 2);
    g.fill();
  }
}

/**
 * The view through a window: the field from the ground, or from above the
 * weather a deep blue sky over a floor of bright cumulus. Painted darker than
 * it reads, since the pane glows: kept below white, a window is a view and
 * not a lamp.
 */
export function windowTexture(airborne: boolean): Texture | null {
  const g = canvas(128, 192);
  if (g === null) return null;
  const sky = g.createLinearGradient(0, 0, 0, 192);
  if (airborne) {
    sky.addColorStop(0, '#2f6fae');
    sky.addColorStop(0.45, '#6fa6d6');
    sky.addColorStop(0.6, '#b9d5ea');
    sky.addColorStop(1, '#dfe9f1');
  } else {
    sky.addColorStop(0, '#6f9ec6');
    sky.addColorStop(0.5, '#b8cfe0');
    sky.addColorStop(0.56, '#7f8f72');
    sky.addColorStop(0.64, '#5c6166');
    sky.addColorStop(1, '#6d7276');
  }
  g.fillStyle = sky;
  g.fillRect(0, 0, 128, 192);
  if (airborne) {
    /* A thin high streak, then the deck of cloud below the wing line. */
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(10, 40, 70, 3);
    cloud(g, 36, 120, 16);
    cloud(g, 100, 132, 20);
    cloud(g, 60, 158, 24);
    cloud(g, 10, 170, 22);
    cloud(g, 118, 176, 18);
  } else {
    cloud(g, 40, 50, 9);
    cloud(g, 104, 38, 7);
  }
  return finish(g);
}

/**
 * The seatbelt sign: a seated figure with the belt across its lap, the
 * picture every passenger knows in any language. White on a dark pane, so
 * the sign glows only where the figure is drawn.
 */
export function seatbeltSignTexture(): Texture | null {
  const g = canvas(192, 96);
  if (g === null) return null;
  g.fillStyle = '#000000';
  g.fillRect(0, 0, 192, 96);
  g.fillStyle = '#ffffff';
  g.strokeStyle = '#ffffff';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  /* The head, the back, the thigh and the shin: sat down, facing right. */
  g.beginPath();
  g.arc(84, 22, 9, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 12;
  g.beginPath();
  g.moveTo(80, 38);
  g.lineTo(76, 62);
  g.lineTo(104, 62);
  g.lineTo(108, 84);
  g.stroke();
  /* The seat behind him. */
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(64, 30);
  g.lineTo(62, 72);
  g.lineTo(100, 72);
  g.stroke();
  /* The belt over the lap, with its buckle. */
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(70, 50);
  g.lineTo(98, 58);
  g.stroke();
  g.fillRect(84, 48, 10, 10);
  return finish(g);
}

/** The brand sheet's size, and where its two pictures sit in it, as texture coordinates. */
const BRAND_W = 512;
const BRAND_H = 640;
const COVER_PX = { top: 0, bottom: 204 } as const;
const BULKHEAD_PX = { top: 224, bottom: 630 } as const;

/** A picture's rectangle in the brand sheet: u across, v up (the canvas is flipped). */
export interface UvRect {
  readonly u0: number;
  readonly u1: number;
  readonly v0: number;
  readonly v1: number;
}

const rectOf = (px: { top: number; bottom: number }): UvRect => ({
  u0: 0,
  u1: 1,
  v0: 1 - px.bottom / BRAND_H,
  v1: 1 - px.top / BRAND_H,
});

export const COVER_UV = rectOf(COVER_PX);
export const BULKHEAD_UV = rectOf(BULKHEAD_PX);

/**
 * The business headrest's mark: the small crown alone, gold on the cream
 * leather. The only mark on any seat; economy covers are plain cloth.
 */
function paintCover(g: CanvasRenderingContext2D): void {
  const { top, bottom } = COVER_PX;
  const h = bottom - top;
  g.fillStyle = CABIN_BRAND.coverCloth;
  g.fillRect(0, top, BRAND_W, h);
  paintCrown(g, BRAND_W / 2, top + h * 0.82, BRAND_W * 0.62, CABIN_BRAND.coverGold);
}

/** The bulkhead panel: night indigo, a gold rule round it, the ring mark over the name in gold. */
function paintBulkhead(g: CanvasRenderingContext2D): void {
  const { top, bottom } = BULKHEAD_PX;
  const h = bottom - top;
  const shade = g.createLinearGradient(0, top, 0, bottom);
  shade.addColorStop(0, ROOMATE_LIVERY_COLOURS.indigo);
  shade.addColorStop(1, ROOMATE_LIVERY_COLOURS.indigoDeep);
  g.fillStyle = shade;
  g.fillRect(0, top, BRAND_W, h);
  g.strokeStyle = CABIN_BRAND.bulkheadGold;
  g.lineWidth = 4;
  g.strokeRect(18, top + 18, BRAND_W - 36, h - 36);
  paintRingMark(
    g,
    BRAND_W / 2,
    top + h * 0.46,
    h * 0.36,
    CABIN_BRAND.bulkheadGold,
    ROOMATE_LIVERY_COLOURS.indigo,
    ROOMATE_LIVERY_COLOURS.pearl,
  );
  const paint = {
    height: h * 0.12,
    fill: CABIN_BRAND.bulkheadGold,
    deep: ROOMATE_LIVERY_COLOURS.goldDeep,
  };
  const width = wordmarkWidth(g, ROOMATE_AIRLINE_NAME, paint);
  paintWordmark(g, ROOMATE_AIRLINE_NAME, (BRAND_W - width) / 2, top + h * 0.8, paint);
}

/**
 * ROOMATE's cabin sheet: the headrest cover and the bulkhead panel on one
 * texture, so the whole cabin's brand is one material. Repainted once the
 * brand face loads.
 */
export function cabinBrandTexture(): Texture | null {
  const g = canvas(BRAND_W, BRAND_H);
  if (g === null) return null;
  const made = finish(g);
  made.anisotropy = 4;
  const paint = (): void => {
    g.clearRect(0, 0, BRAND_W, BRAND_H);
    paintCover(g);
    paintBulkhead(g);
    made.needsUpdate = true;
  };
  paint();
  whenBrandFaceLoads(paint);
  return made;
}

/** The placard sheet: two columns (A B C, D E F) by one cell a row. */
const PLACARD_W = 256;
const PLACARD_H = 48;

/** A row placard's cell in the placard sheet, for one row (0 first) and side (+1: A B C). */
export function placardCell(row: number, side: 1 | -1): UvRect {
  const rows = AIRLINER_CABIN.rows;
  const col = side === 1 ? 0 : 1;
  return {
    u0: col / 2,
    u1: (col + 1) / 2,
    v0: 1 - (row + 1) / rows,
    v1: 1 - row / rows,
  };
}

/**
 * Every row's placard, as a passenger looks for it: the row number large,
 * its three seat letters beside it, lit white on the dark bar. Row 1 is the
 * first row; A to C on the left of the aisle facing the nose, D to F on the
 * right.
 */
export function rowPlacardTexture(): Texture | null {
  const rows = AIRLINER_CABIN.rows;
  const g = canvas(PLACARD_W * 2, PLACARD_H * rows);
  if (g === null) return null;
  g.fillStyle = '#000000';
  g.fillRect(0, 0, PLACARD_W * 2, PLACARD_H * rows);
  g.textBaseline = 'middle';
  for (let r = 0; r < rows; r += 1) {
    for (const col of [0, 1]) {
      const x = col * PLACARD_W;
      const y = r * PLACARD_H + PLACARD_H / 2;
      g.fillStyle = '#ffffff';
      g.font = `700 30px ${SANS}`;
      g.textAlign = 'right';
      g.fillText(String(r + 1), x + 78, y + 1);
      g.fillStyle = '#9aa3ad';
      g.fillRect(x + 92, r * PLACARD_H + 10, 2, PLACARD_H - 20);
      g.fillStyle = '#ffffff';
      g.font = `600 24px ${SANS}`;
      g.textAlign = 'left';
      g.fillText(col === 0 ? 'A  B  C' : 'D  E  F', x + 108, y + 1);
    }
  }
  const made = finish(g);
  made.anisotropy = 4;
  return made;
}

/** The EXIT sign: the word in white and a running figure through a doorway, on green. */
export function exitSignTexture(): Texture | null {
  const g = canvas(256, 80);
  if (g === null) return null;
  g.fillStyle = '#1f9a5a';
  g.fillRect(0, 0, 256, 80);
  g.strokeStyle = '#ffffff';
  g.fillStyle = '#ffffff';
  g.lineWidth = 4;
  g.strokeRect(14, 12, 44, 56);
  g.lineCap = 'round';
  g.lineWidth = 7;
  g.beginPath();
  g.arc(40, 26, 5, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(37, 36);
  g.lineTo(32, 50);
  g.lineTo(24, 62);
  g.moveTo(32, 50);
  g.lineTo(42, 60);
  g.moveTo(36, 40);
  g.lineTo(46, 46);
  g.stroke();
  g.font = `800 44px ${SANS}`;
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.fillText('EXIT', 82, 42);
  return finish(g);
}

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

function tiled(g: CanvasRenderingContext2D): Texture {
  const made = finish(g);
  made.wrapS = RepeatWrapping;
  made.wrapT = RepeatWrapping;
  made.anisotropy = 4;
  return made;
}

/**
 * Seat cloth: a heathered twill with a small woven diamond every few
 * centimetres, near white so each class's colour shows through.
 */
export function seatFabricTexture(): Texture | null {
  const size = 128;
  const g = canvas(size, size);
  if (g === null) return null;
  const rand = seeded(31);
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const twill = ((x >> 1) + (y >> 1)) % 4 < 2;
      const v = (twill ? 240 : 214) + (rand() - 0.5) * 22;
      g.fillStyle = `rgb(${String(v)},${String(v)},${String(v)})`;
      g.fillRect(x, y, 2, 2);
    }
  }
  g.fillStyle = 'rgba(255,255,255,0.55)';
  for (const [cx, cy] of [
    [32, 32],
    [96, 96],
  ] as const) {
    g.beginPath();
    g.moveTo(cx, cy - 7);
    g.lineTo(cx + 7, cy);
    g.lineTo(cx, cy + 7);
    g.lineTo(cx - 7, cy);
    g.closePath();
    g.fill();
  }
  return tiled(g);
}

/** Cabin carpet: a fine loop pile with a quiet repeating geometric figure. */
export function carpetTexture(): Texture | null {
  const size = 128;
  const g = canvas(size, size);
  if (g === null) return null;
  const rand = seeded(17);
  g.fillStyle = '#e2e2e2';
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 2200; i += 1) {
    const v = 190 + rand() * 60;
    g.fillStyle = `rgb(${String(v)},${String(v)},${String(v)})`;
    g.fillRect(rand() * size, rand() * size, 1.5, 1.5);
  }
  g.strokeStyle = 'rgba(255,255,255,0.5)';
  g.lineWidth = 3;
  for (const [cx, cy] of [
    [0, 0],
    [64, 64],
    [128, 0],
    [0, 128],
    [128, 128],
  ] as const) {
    g.beginPath();
    g.arc(cx, cy, 22, 0, Math.PI * 2);
    g.stroke();
  }
  return tiled(g);
}

/**
 * Lining panels: one tile a panel, with its seam round the edge and a soft
 * sheen down the middle, so the sidewalls and ceiling read as fitted panels.
 */
export function panelTexture(): Texture | null {
  const size = 128;
  const g = canvas(size, size);
  if (g === null) return null;
  const sheen = g.createLinearGradient(0, 0, size, 0);
  sheen.addColorStop(0, '#e9e9e9');
  sheen.addColorStop(0.5, '#ffffff');
  sheen.addColorStop(1, '#e9e9e9');
  g.fillStyle = sheen;
  g.fillRect(0, 0, size, size);
  g.fillStyle = '#9a9a9a';
  g.fillRect(0, 0, 2, size);
  g.fillStyle = '#c4c4c4';
  g.fillRect(2, 0, 1, size);
  return tiled(g);
}

/** A soft round pool of light, white at the middle and gone at the rim. */
export function lightPoolTexture(): Texture | null {
  const size = 128;
  const g = canvas(size, size);
  if (g === null) return null;
  const glow = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = '#000000';
  g.fillRect(0, 0, size, size);
  g.fillStyle = glow;
  g.fillRect(0, 0, size, size);
  return finish(g);
}
