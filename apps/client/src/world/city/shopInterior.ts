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
 * Every bay is a trade of its own (16 December, the founder's order: a
 * shoe shop with wall shelves of shoes, a gym with raccoons working out, a
 * bakery, a phone shop, a salon, a bookshop, a cafe, a laundromat), so a
 * street of shopfronts reads as a street of different shops.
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

/** The trades a shop bay can be, one per bay across the painted tile. */
export const SHOP_TRADES = [
  'shoes',
  'gym',
  'bakery',
  'phones',
  'salon',
  'books',
  'cafe',
  'laundry',
] as const;
export type ShopTrade = (typeof SHOP_TRADES)[number];

export function tradeOfBay(bay: number): ShopTrade {
  return (
    SHOP_TRADES[((bay % SHOP_TRADES.length) + SHOP_TRADES.length) % SHOP_TRADES.length] ?? 'shoes'
  );
}

/** Each trade's own light: a gym and a phone shop are cool, a bakery and a cafe warm. */
const TRADE_TONE: Readonly<Record<ShopTrade, Rgb>> = {
  shoes: [240, 232, 220],
  gym: [206, 222, 236],
  bakery: [252, 220, 172],
  phones: [232, 240, 248],
  salon: [250, 222, 214],
  books: [246, 216, 170],
  cafe: [240, 200, 150],
  laundry: [224, 236, 240],
};

/**
 * Each trade's room: how much of the pane its back wall fills (a deep
 * laundromat shows a small far wall, a shallow phone shop a big one) and
 * the eye height the room is drawn from.
 */
const ROOM_SHAPE: Readonly<Record<ShopTrade, { readonly back: number; readonly eye: number }>> = {
  shoes: { back: 0.32, eye: 0.47 },
  gym: { back: 0.24, eye: 0.5 },
  bakery: { back: 0.34, eye: 0.45 },
  phones: { back: 0.36, eye: 0.48 },
  salon: { back: 0.27, eye: 0.47 },
  books: { back: 0.3, eye: 0.47 },
  cafe: { back: 0.26, eye: 0.46 },
  laundry: { back: 0.22, eye: 0.5 },
};

const WOOD: Rgb = [132, 92, 60];
const DARK: Rgb = [40, 42, 46];
const BREAD: Rgb = [206, 146, 82];
const SCREEN: Rgb = [150, 214, 255];
const CHALK: Rgb = [226, 224, 212];
const MIRROR: Rgb = [196, 214, 226];
/** Window posters: a sale card, a new line, an opening-hours card. */
const POSTERS: readonly Rgb[] = [
  [214, 58, 52],
  [244, 196, 64],
  [40, 112, 170],
  [236, 236, 228],
];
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
  const trade = tradeOfBay(bay);
  const tone = mix(TRADE_TONE[trade], pick(SHOP_TONES, hash(bay, 0, 21)), 0.25);
  /* A poster stuck on the inside of the glass, low on one side, in some bays. */
  const poster = hash(bay, 4, 71);
  if (poster < 0.6) {
    const left = poster < 0.3;
    const pu = left ? u - 0.06 : 0.94 - u;
    if (pu > 0 && pu < 0.2 && v > 0.1 && v < 0.4) {
      const card = pick(POSTERS, hash(bay, 5, 73));
      /* A band of lettering across the top third, a mark below. */
      if (v > 0.31 && v < 0.35 && pu > 0.03 && pu < 0.17) return scale(card, 0.35);
      if (Math.hypot(pu - 0.1, v - 0.2) < 0.05) return mix(card, [255, 255, 255], 0.6);
      return card;
    }
  }
  const x = u * wide;
  const y = v * tall;
  /* The vanishing point: eye height, nudged per bay so the row is not stamped. */
  const shape = ROOM_SHAPE[trade];
  const cx = wide * (0.5 + (hash(bay, 1, 41) - 0.5) * 0.24);
  const cy = tall * shape.eye;
  /* A deep room shows a small back wall; a shallow one, a big one. */
  const hw = wide * shape.back;
  const hh = tall * shape.back * 0.9;

  /* Shoppers first: whoever stands in front of a wall hides it. */
  const people = shoppersOf(bay, cx, cy, hw, hh, trade === 'gym' ? 2 : -1);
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

  if (reach <= 1) return backWall(bay, trade, tone, dx / hw, dy / hh);

  /* 1 at the back wall, falling toward the glass. */
  const depth = 1 / reach;
  if (ax >= ay) return sideWall(bay, trade, tone, dy / (hh * ax), depth, dx < 0 ? 0 : 1);
  if (dy < 0) return floorAt(trade === 'gym' ? scale(tone, 0.6) : tone, dx / (hw * ay), depth);
  return ceilingAt(tone, dx / (hw * ay), depth);
}

/** The back wall: bright, a counter along the bottom, and the trade's own wall above it. */
function backWall(bay: number, trade: ShopTrade, tone: Rgb, lx: number, ly: number): Rgb {
  /* Spots wash the wall from above: brightest in the middle, toward the top. */
  const wash = scale(tone, Math.min(1.12, 1.08 - Math.abs(lx) * 0.18 + ly * 0.06));
  /* The counter stands to one side or the other, bay by bay. */
  const cl = hash(bay, 6, 89) < 0.5 ? lx : -lx;
  const counter = ly < -0.42 && cl > -0.92 && cl < 0.35;
  switch (trade) {
    case 'shoes':
    case 'books':
    case 'bakery':
      if (counter && trade !== 'shoes') return counterAt(tone, ly);
      return shelfWall(bay, trade, tone, lx, ly, 1.05);
    case 'gym': {
      /* A mirror wall, a rack of weights, and the machines in front of it. */
      if (ly < -0.35 && Math.abs(lx) < 0.9) {
        const machine = Math.floor((lx + 0.9) / 0.45);
        const mx = (lx + 0.9) / 0.45 - machine;
        if (mx > 0.15 && mx < 0.85 && ly < -0.35 - (mx - 0.15) * 0.4) return DARK;
      }
      if (ly > -0.35 && ly < 0.75 && Math.abs(lx) < 0.92) return mix(MIRROR, tone, 0.3);
      return scale(tone, 0.8);
    }
    case 'phones': {
      if (counter) return counterAt([236, 238, 240], ly);
      /* A wall of lit screens, phones and tablets, in a grid. */
      const gx = (lx + 1) * 4;
      const gy = (ly + 0.3) * 3.2;
      if (
        ly > -0.3 &&
        ly < 0.75 &&
        gx % 1 > 0.2 &&
        gx % 1 < 0.8 &&
        gy % 1 > 0.12 &&
        gy % 1 < 0.88
      ) {
        return mix(SCREEN, pick(GOODS, hash(Math.floor(gx), Math.floor(gy), 77)), 0.25);
      }
      return wash;
    }
    case 'salon': {
      /* Mirrors in a row, each ringed by bulbs, a chair dark in front. */
      const mx = (lx + 1) * 2;
      const local = mx % 1;
      if (ly < -0.45 && local > 0.3 && local < 0.7) return [62, 40, 44];
      if (ly > -0.35 && ly < 0.6 && local > 0.18 && local < 0.82) {
        const rim = local < 0.23 || local > 0.77 || ly > 0.55;
        return rim ? [255, 244, 214] : mix(MIRROR, tone, 0.4);
      }
      return wash;
    }
    case 'cafe': {
      if (counter) return counterAt(WOOD, ly);
      /* A dark menu board high up, chalk lines on it. */
      if (ly > 0.15 && ly < 0.75 && Math.abs(lx) < 0.7) {
        const line = ((ly - 0.15) * 14) % 1;
        return line < 0.22 && Math.abs(lx) < 0.6 ? CHALK : [46, 50, 48];
      }
      return mix(wash, WOOD, 0.3);
    }
    case 'laundry': {
      /* Two rows of machines, each a round door with a bright rim. */
      const col = (lx + 1) * 2.5;
      const row = ly < -0.15 ? 0 : ly < 0.55 ? 1 : 2;
      if (row < 2) {
        const cyy = row === 0 ? -0.55 : 0.2;
        const r = Math.hypot(((col % 1) - 0.5) * 0.4, (ly - cyy) * 0.5);
        if (r < 0.15) return r > 0.12 ? [230, 232, 236] : [86, 110, 132];
        return [238, 240, 242];
      }
      return wash;
    }
  }
}

function counterAt(top: Rgb, ly: number): Rgb {
  /* The counter: a lit top edge over a darker front. */
  if (ly > -0.5) return scale(top, 1.05);
  return mix(scale(top, 0.42), [120, 86, 60], 0.4);
}

/** Shelves of the trade's goods: shoes in pairs, bread in loaves, books in spines. */
function shelfWall(
  bay: number,
  trade: ShopTrade,
  tone: Rgb,
  wx: number,
  wy: number,
  light: number,
): Rgb {
  if (wy > 0.75 || wy < -0.85) return scale(tone, 0.8 * light);
  const rows = (wy + 0.85) / 0.32;
  const row = Math.floor(rows);
  const up = rows - row;
  if (up > 0.82) return scale(trade === 'shoes' ? tone : WOOD, 0.95 * light);
  const pitch = trade === 'books' ? 22 : trade === 'shoes' ? 7 : 5;
  const along = (wx + 1) * pitch;
  const slot = Math.floor(along);
  const across = along - slot;
  const good = pick(GOODS, hash(bay * 31 + slot, row, 23));
  switch (trade) {
    case 'books': {
      const height = 0.45 + hash(bay + slot, row, 37) * 0.35;
      if (up > height || across > 0.86) return scale(tone, 0.45 * light);
      return scale(good, (0.75 + hash(slot, row, 29) * 0.25) * light);
    }
    case 'bakery': {
      const loaf = Math.hypot((across - 0.5) * 1.4, (up - 0.25) * 2.2);
      if (loaf < 0.42) return scale(BREAD, (1.05 - loaf * 0.6) * light);
      return scale(tone, 0.95 * light);
    }
    default: {
      /* A shoe: a low wedge, toe to one side. */
      if (up < 0.34 && across > 0.12 && across < 0.88 && up < 0.34 - (across - 0.12) * 0.25) {
        return scale(good, 0.95 * light);
      }
      return scale(tone, light);
    }
  }
}

/** A side wall: the trade's shelves from the knees to above the head, or a plain wall. */
function sideWall(
  bay: number,
  trade: ShopTrade,
  tone: Rgb,
  wy: number,
  depth: number,
  side: number,
): Rgb {
  const light = 0.62 + depth * 0.32;
  if (trade === 'shoes' || trade === 'books' || trade === 'bakery') {
    return shelfWall(bay + side * 3, trade, tone, depth * 2 - 1, wy, light * 0.9);
  }
  if (trade === 'gym' || trade === 'salon' || trade === 'laundry') {
    /* Plain walls with a poster or two on them. */
    const frame = Math.floor(depth * 4);
    if (wy > -0.1 && wy < 0.4 && (depth * 4) % 1 > 0.3 && hash(bay, frame + side, 81) > 0.5) {
      return scale(pick(GOODS, hash(bay, frame, 83)), light);
    }
    return scale(tone, 0.78 * light);
  }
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
function shoppersOf(
  bay: number,
  cx: number,
  cy: number,
  hw: number,
  hh: number,
  atLeast: number,
): Shopper[] {
  const roll = hash(bay, 3, 51);
  const count = Math.max(atLeast, roll < 0.25 ? 0 : roll < 0.75 ? 1 : 2);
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
