/**
 * What is seen through a shopfront's glass, painted: a room in one-point
 * perspective rather than a flat card of shelves.
 *
 * The back wall is the brightest thing in the bay, lit by its own spots,
 * with a graphic panel over a counter. Shelves of goods run down both side
 * walls toward it, the floor is tiled and catches the light, pendant lamps
 * hang from the ceiling, and one or two shoppers stand at a depth, backlit.
 * From the pavement it reads as a lit shop with somewhere inside to go.
 *
 * Pure: every value is a hash of the bay, so every device paints the same
 * street, and a test can read any pixel.
 */

import { paintHash as hash } from './paintHash.ts';

export type Rgb = readonly [number, number, number];

/** The shop's own light, by bay: warm mostly, one cool. */
const SHOP_TONES: readonly Rgb[] = [
  [244, 214, 168],
  [238, 226, 206],
  [252, 222, 180],
  [226, 232, 236],
];
/** Goods on the shelves: colour, never a test card, so it is calmed toward the light. */
const GOODS: readonly Rgb[] = [
  [196, 88, 64],
  [64, 118, 150],
  [222, 178, 72],
  [92, 140, 96],
  [176, 92, 140],
  [230, 230, 222],
];
/** Clothes on the shoppers. */
const CLOTHES: readonly Rgb[] = [
  [70, 82, 110],
  [150, 70, 60],
  [60, 96, 80],
  [120, 104, 86],
  [44, 44, 52],
  [170, 140, 90],
];

const FALLBACK: Rgb = [244, 214, 168];
/** A raccoon's head, backlit. */
const FUR: Rgb = [104, 100, 96];

function pick(table: readonly Rgb[], at: number): Rgb {
  return table[Math.floor(at * table.length)] ?? FALLBACK;
}

const scale = (c: Rgb, k: number): Rgb => [
  Math.min(255, c[0] * k),
  Math.min(255, c[1] * k),
  Math.min(255, c[2] * k),
];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

interface Shopper {
  /** Screen position of the feet, in the glass's metres. */
  readonly x: number;
  readonly y: number;
  readonly height: number;
  /** 1 at the back wall, smaller toward the glass: nearer wins. */
  readonly depth: number;
  readonly clothes: Rgb;
}

/**
 * The colour through the glass at (u, v), 0..1 across and up the pane, for
 * a pane `wide` by `tall` metres in bay `bay`.
 */
export function shopInterior(bay: number, u: number, v: number, wide: number, tall: number): Rgb {
  const tone = pick(SHOP_TONES, hash(bay, 0, 21));
  const x = u * wide;
  const y = v * tall;
  /* The vanishing point: eye height, nudged per bay so the row is not stamped. */
  const cx = wide * (0.5 + (hash(bay, 1, 41) - 0.5) * 0.24);
  const cy = tall * 0.47;
  const hw = wide * 0.3;
  const hh = tall * 0.27;

  /* Shoppers first: whoever stands in front of a wall hides it. */
  const people = shoppersOf(bay, cx, cy, hw, hh);
  let nearest: Shopper | null = null;
  for (const person of people) {
    if (!onShopper(person, x, y)) continue;
    if (nearest === null || person.depth < nearest.depth) nearest = person;
  }
  if (nearest !== null) {
    /* Backlit by the wall behind: a grey-furred head, the clothes dimmed, a warm rim. */
    if (y - nearest.y > nearest.height * 0.78) return mix(FUR, tone, 0.15);
    const rim = Math.abs(x - nearest.x) > nearest.height * 0.11 ? 0.25 : 0;
    return mix(scale(nearest.clothes, 0.6), tone, rim);
  }

  const dx = x - cx;
  const dy = y - cy;
  const ax = Math.abs(dx) / hw;
  const ay = Math.abs(dy) / hh;
  const reach = Math.max(ax, ay);

  if (reach <= 1) return backWall(bay, tone, dx / hw, dy / hh);

  /* 1 at the back wall, falling toward the glass. */
  const depth = 1 / reach;
  if (ax >= ay) return sideWall(bay, tone, dy / (hh * ax), depth, dx < 0 ? 0 : 1);
  if (dy < 0) return floorAt(tone, dx / (hw * ay), depth);
  return ceilingAt(tone, dx / (hw * ay), depth);
}

/** The back wall: bright, a graphic panel high up, a counter along the bottom. */
function backWall(bay: number, tone: Rgb, lx: number, ly: number): Rgb {
  /* Spots wash the wall from above: brightest in the middle, toward the top. */
  const wash = 1.08 - Math.abs(lx) * 0.18 + ly * 0.06;
  if (ly < -0.42 && lx > -0.92 && lx < 0.35) {
    /* The counter: a lit top edge over a darker front. */
    if (ly > -0.5) return scale(tone, 1.05);
    return mix(scale(tone, 0.42), [120, 86, 60], 0.4);
  }
  if (ly > 0.18 && ly < 0.72 && Math.abs(lx) < 0.55) {
    const panel = pick(GOODS, hash(bay, 2, 43));
    return mix(panel, tone, 0.35);
  }
  return scale(tone, Math.min(1.12, wash));
}

/** A side wall: shelves of goods from the knees to above the head. */
function sideWall(bay: number, tone: Rgb, wy: number, depth: number, side: number): Rgb {
  const light = 0.62 + depth * 0.32;
  if (wy > 0.45) return scale(tone, 0.72 * light);
  if (wy < -0.85) return scale(tone, 0.5 * light);
  const rows = (wy + 0.85) / 0.33;
  const row = Math.floor(rows);
  if (rows - row > 0.78) return scale(tone, 0.95 * light);
  const slot = Math.floor(depth * 14);
  const good = pick(GOODS, hash(bay * 31 + side * 7 + slot, row, 23));
  const shade = 0.78 + hash(bay * 31 + slot, row + side * 5, 29) * 0.22;
  return scale(mix(good, tone, 0.5), shade * light);
}

/** The floor: tiles receding, the back wall's light pooled toward it. */
function floorAt(tone: Rgb, lateral: number, depth: number): Rgb {
  const across = (lateral + 1) * 3;
  const along = (1 / depth) * 2.2;
  const seam = across % 1 < 0.04 || along % 1 < 0.06;
  const pool = 0.36 + depth * depth * 0.3;
  return scale(tone, seam ? pool * 0.82 : pool);
}

/** The ceiling: dim, with pendant lamps hung down the middle. */
function ceilingAt(tone: Rgb, lateral: number, depth: number): Rgb {
  const along = (1 / depth) * 1.6;
  const lamp = Math.abs(lateral) < 0.16 && along % 1 > 0.42 && along % 1 < 0.58;
  if (lamp) return [255, 248, 228];
  return scale(tone, 0.55 + depth * 0.2);
}

/** None, one or two shoppers in a bay, standing on the floor at a depth. */
function shoppersOf(bay: number, cx: number, cy: number, hw: number, hh: number): Shopper[] {
  const roll = hash(bay, 3, 51);
  const count = roll < 0.25 ? 0 : roll < 0.75 ? 1 : 2;
  const people: Shopper[] = [];
  for (let i = 0; i < count; i += 1) {
    const depth = 0.42 + hash(bay, 10 + i, 53) * 0.4;
    const spread = 1 / depth;
    const lateral = (hash(bay, 20 + i, 57) - 0.5) * 1.3;
    people.push({
      x: cx + lateral * hw * spread,
      y: cy - hh * spread,
      /* The room is about twice a raccoon's height; a shopper is half the wall. */
      height: hh * 2 * spread * (0.4 + hash(bay, 30 + i, 59) * 0.08),
      depth,
      clothes: pick(CLOTHES, hash(bay, 40 + i, 61)),
    });
  }
  return people;
}

/** Whether (x, y) is on a shopper: a raccoon's head and ears, a body, two legs. */
function onShopper(person: Shopper, x: number, y: number): boolean {
  const h = person.height;
  const up = y - person.y;
  const off = x - person.x;
  if (up < 0 || up > h) return false;
  const headR = h * 0.11;
  const headY = h * 0.86;
  if (Math.hypot(off, up - headY) < headR) return true;
  /* The ears, two nubs on top of the head. */
  for (const side of [-1, 1]) {
    if (Math.hypot(off - side * headR * 0.7, up - (headY + headR * 0.85)) < headR * 0.35) {
      return true;
    }
  }
  if (up > h * 0.76) return false;
  if (up > h * 0.4) return Math.abs(off) < h * 0.15 - (up - h * 0.4) * 0.1;
  /* Two legs with a gap between. */
  return Math.abs(off) < h * 0.12 && Math.abs(off) > h * 0.02;
}
