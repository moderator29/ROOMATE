/**
 * Each restaurant's own room, laid out for the way people eat there: booths
 * and a counter row in the diner, wall ledges and window stools in the
 * noodle bar, four-tops under the cage lamps in the pizzeria, banquettes
 * and white rounds in the bistro. The pieces come from the restaurant's own
 * look (`RESTAURANT_LOOKS`), so no two rooms share a chair, a lamp or a
 * wall; the layout is the restaurant's own too.
 *
 * Every room keeps the walk from the doors to the counter clear (the middle
 * 1.8 m), stands its counter across the back with the menu over it, and
 * leaves seat, till, queue, staff and cook spots for the crowd.
 */

import { MALL_FRONT, type RestaurantLook, type SeatingKind } from '@roomate/content';
import type { Fit, Fitter } from '../fitKit.ts';
import { colsOf, type Cols } from './cols.ts';
import { COUNTERS } from './counters.ts';
import { LIGHTS } from './lights.ts';
import { MENUS, TABLEWARE } from './menus.ts';
import { ALONG_MINUS, ALONG_PLUS, INTO, OUT, Place, type Facing } from './place.ts';
import { FLOORS, WALLS } from './rooms.ts';
import { SEATING } from './seating.ts';
import { TABLE_LENGTH, TABLE_TOP, TABLES } from './tables.ts';

/** Half the clear walk down the middle, from the doors to the counter. */
const AISLE = 0.9;

interface Room {
  readonly f: Fitter;
  readonly c: Cols;
  readonly look: RestaurantLook;
  /** The underside of the dropped ceiling, where the lamps hang from. */
  readonly top: number;
  /** How far in the counter's middle stands. */
  readonly counterD: number;
  /** The counter's length, along the front. */
  readonly counterLength: number;
  /** The middle of each side's dining strip, across the front (negative, positive). */
  readonly side: number;
}

function room(f: Fitter, look: RestaurantLook): Room {
  return {
    f,
    c: colsOf(look.colours),
    look,
    top: MALL_FRONT.clearHeight - 0.05,
    counterD: f.depth - 1.55,
    counterLength: Math.min(f.w - 1.4, 5.6),
    side: (AISLE + f.w / 2 - 0.3) / 2,
  };
}

function sit(r: Room, kind: SeatingKind, u: number, d: number, face: Facing): void {
  SEATING[kind](new Place(r.f, u, d, face), r.c);
}

/** The room's table with its tableware on it. `face` turns its length: INTO lays it across the front. */
function table(r: Room, u: number, d: number, face: Facing = INTO): void {
  const p = new Place(r.f, u, d, face);
  TABLES[r.look.table](p, r.c);
  TABLEWARE[r.look.tableware](p, r.c, TABLE_TOP[r.look.table], TABLE_LENGTH[r.look.table]);
}

function lamp(r: Room, u: number, d: number, face: Facing = INTO): void {
  LIGHTS[r.look.light](new Place(r.f, u, d, face), r.c, r.top);
}

/** Two seats facing each other over a table, across the front (`'u'`) or into the room (`'d'`). */
function pair(
  r: Room,
  kind: SeatingKind,
  u: number,
  d: number,
  gap: number,
  axis: 'u' | 'd',
): void {
  if (axis === 'd') {
    sit(r, kind, u, d - gap, INTO);
    sit(r, kind, u, d + gap, OUT);
  } else {
    sit(r, kind, u - gap, d, ALONG_PLUS);
    sit(r, kind, u + gap, d, ALONG_MINUS);
  }
}

/** Facing the side wall on side `s`: the way a diner at a wall ledge looks. */
function toWall(s: number): Facing {
  return s < 0 ? ALONG_MINUS : ALONG_PLUS;
}

/** A row of seats along the counter's front, clear of the till end and its queue. */
function counterRow(r: Room, kind: SeatingKind, spacing: number): void {
  const half = r.counterLength / 2;
  const d = r.counterD - 0.78;
  for (let u = -half + 1.5; u <= half - 0.3; u += spacing) {
    if (Math.abs(u) < AISLE - 0.3) continue;
    sit(r, kind, u, d, INTO);
  }
}

type Layout = (r: Room) => void;

/** The diner: booth bays down both walls, swivel stools along the counter. */
const diner: Layout = (r) => {
  const u = r.f.w / 2 - 0.25 - 0.67;
  for (const s of [-1, 1])
    for (const d of [1.45, 3.55, 5.65]) {
      sit(r, 'diner-booth', s * u, d - 0.72, INTO);
      sit(r, 'diner-booth', s * u, d + 0.72, OUT);
      table(r, s * u, d);
      lamp(r, s * u, d);
    }
  counterRow(r, 'swivel-stool', 0.62);
  for (const u2 of [-1.6, 0, 1.6]) lamp(r, u2, r.counterD - 0.2);
};

/** The noodle bar: ledges down the walls and in the window, stools facing them; stools at the pass. */
const noodleBar: Layout = (r) => {
  const wallU = r.f.w / 2 - 0.25 - 0.18;
  for (const s of [-1, 1]) {
    for (const d of [2.0, 4.6]) {
      table(r, s * wallU, d, toWall(s));
      for (const k of [-0.8, 0, 0.8]) sit(r, 'timber-stool', s * (wallU - 0.6), d + k, toWall(s));
    }
    table(r, s * r.side, 0.45, OUT);
    for (const k of [-0.7, 0.7]) sit(r, 'timber-stool', s * r.side + k, 1.0, OUT);
    for (const d of [1.4, 3.3, 5.2]) lamp(r, s * (wallU - 0.4), d);
  }
  counterRow(r, 'timber-stool', 0.6);
  for (const u of [-1.2, 0.4, 2.0]) lamp(r, u, r.counterD - 0.3);
};

/** The pizzeria: square tables for four under a cage lamp each, three down each side. */
const pizzeria: Layout = (r) => {
  for (const s of [-1, 1])
    for (const d of [1.6, 3.5, 5.4]) {
      const u = s * r.side;
      table(r, u, d);
      pair(r, 'bentwood-chair', u, d, 0.62, 'u');
      pair(r, 'bentwood-chair', u, d, 0.62, 'd');
      lamp(r, u, d);
    }
};

/** The cafe: odd tables scattered loose, chairs in twos either way, bulbs in clusters. */
const looseCafe: Layout = (r) => {
  const spots: readonly (readonly [number, number, 'u' | 'd'])[] = [
    [1.9, 1.4, 'u'],
    [2.6, 3.1, 'd'],
    [1.8, 4.7, 'u'],
    [2.5, 6.3, 'u'],
  ];
  for (const s of [-1, 1])
    spots.forEach(([u, d, axis], i) => {
      /* The two sides are not mirror images: a loose room is never symmetrical. */
      const at = s * u + (i % 2) * 0.12;
      table(r, at, d);
      pair(r, 'mismatched-chairs', at, d, 0.58, axis);
    });
  for (const [u, d] of [
    [-2.2, 2.2],
    [2.2, 2.2],
    [-2.2, 5.4],
    [2.2, 5.4],
  ] as const)
    lamp(r, u, d);
};

/** The bistro: velvet banquettes along the walls, white rounds before them, armchairs opposite. */
const bistro: Layout = (r) => {
  const wallU = r.f.w / 2 - 0.25 - 0.3;
  for (const s of [-1, 1]) {
    const face = s < 0 ? ALONG_PLUS : ALONG_MINUS;
    const back = s < 0 ? ALONG_MINUS : ALONG_PLUS;
    for (const d of [2.0, 4.9]) {
      sit(r, 'velvet-banquette', s * wallU, d, face);
      for (const k of [-0.65, 0.65]) {
        const u = s * (wallU - 0.82);
        table(r, u, d + k);
        sit(r, 'dining-armchair', s * (wallU - 1.58), d + k, back);
        lamp(r, u, d + k);
      }
    }
  }
};

/** The espresso bar: standing ledges along the walls and in the window, high stools at them. */
const espressoBar: Layout = (r) => {
  const wallU = r.f.w / 2 - 0.25 - 0.21;
  for (const s of [-1, 1]) {
    for (const d of [2.1, 4.8]) {
      table(r, s * wallU, d, toWall(s));
      for (const k of [-0.75, 0.75])
        sit(r, 'steel-high-stool', s * (wallU - 0.55), d + k, toWall(s));
      lamp(r, s * (wallU - 0.3), d, ALONG_PLUS);
    }
    table(r, s * r.side, 0.5, OUT);
    for (const k of [-0.7, 0.7]) sit(r, 'steel-high-stool', s * r.side + k, 1.05, OUT);
  }
  lamp(r, 0, r.counterD - 0.3);
};

/** The bakery: little marble rounds in a row down each side, two wire chairs at each. */
const bakery: Layout = (r) => {
  for (const s of [-1, 1])
    for (const d of [1.4, 2.95, 4.5, 6.05]) {
      const u = s * (r.side + 0.05);
      table(r, u, d);
      pair(r, 'wire-chair', u, d, 0.52, 'u');
      lamp(r, u, d);
    }
};

/** The chicken shop: dark tables between bucket pods, in pairs down each side, tubes overhead. */
const chickenShop: Layout = (r) => {
  for (const s of [-1, 1]) {
    for (const d of [1.5, 3.4, 5.3]) {
      const u = s * r.side;
      table(r, u, d);
      pair(r, 'bucket-pod', u, d, 0.6, 'd');
    }
    lamp(r, s * r.side, 2.4, ALONG_PLUS);
    lamp(r, s * r.side, 4.6, ALONG_PLUS);
  }
};

/** The burger grill: two long shared tables down each side, benches both sides of each. */
const burgerHall: Layout = (r) => {
  for (const s of [-1, 1])
    for (const d of [2.1, 5.0]) {
      const u = s * r.side;
      table(r, u, d, ALONG_PLUS);
      sit(r, 'communal-bench', u - 0.62, d, ALONG_PLUS);
      sit(r, 'communal-bench', u + 0.62, d, ALONG_MINUS);
      for (const k of [-0.7, 0.7]) lamp(r, u, d + k);
    }
};

/** The bubble tea bar: tiny rounds in two staggered rows each side, cube stools either end. */
const teaBar: Layout = (r) => {
  for (const s of [-1, 1]) {
    for (const d of [1.4, 3.2, 5.0]) {
      table(r, s * 1.6, d);
      pair(r, 'cube-stool', s * 1.6, d, 0.5, 'd');
    }
    for (const d of [2.3, 4.1, 5.9]) {
      table(r, s * 2.85, d);
      pair(r, 'cube-stool', s * 2.85, d, 0.5, 'd');
    }
    for (const d of [2.2, 4.6]) lamp(r, s * 2.2, d);
  }
};

/** The juice bar: low crate tables down each side with crate stools both sides, a garland over. */
const juiceBar: Layout = (r) => {
  for (const s of [-1, 1]) {
    const u = s * r.side;
    for (const d of [2.0, 4.7]) {
      table(r, u, d, ALONG_PLUS);
      for (const k of [-0.8, 0, 0.8]) {
        sit(r, 'crate-stool', u - 0.6, d + k, ALONG_PLUS);
        sit(r, 'crate-stool', u + 0.6, d + k, ALONG_MINUS);
      }
    }
    lamp(r, u, 2.0, ALONG_PLUS);
    lamp(r, u, 4.7, ALONG_PLUS);
  }
  lamp(r, 0, 1.2);
};

/** The parlour: marble rounds set on the diagonal, two parlour chairs at each, scallop lamps over. */
const parlour: Layout = (r) => {
  for (const s of [-1, 1]) {
    for (const d of [1.4, 3.6, 5.8]) {
      table(r, s * 1.75, d);
      pair(r, 'parlour-chair', s * 1.75, d, 0.48, 'd');
      lamp(r, s * 1.75, d);
    }
    for (const d of [2.5, 4.7]) {
      table(r, s * 2.85, d);
      pair(r, 'parlour-chair', s * 2.85, d, 0.48, 'd');
      lamp(r, s * 2.85, d);
    }
  }
};

const LAYOUTS: Readonly<Record<string, Layout>> = {
  hotplate: diner,
  'long-pull': noodleBar,
  doughwheel: pizzeria,
  'slow-pour': looseCafe,
  'ninth-course': bistro,
  grindshift: espressoBar,
  'proof-hour': bakery,
  crumbcoat: chickenShop,
  bunline: burgerHall,
  pearlwell: teaBar,
  'pulp-mill': juiceBar,
  'drip-theory': parlour,
};

/** The restaurant's own fit-out: its walls and floor, its counter and menu, its room. */
export function restaurantFit(look: RestaurantLook): Fit {
  return (f) => {
    const r = room(f, look);
    WALLS[look.wall](f, r.c, r.top);
    FLOORS[look.floor](f, r.c);
    /* A lit cove where the back wall meets the ceiling, in the room's own lamp colour. */
    f.put('goodsGlow', 0, r.top - 0.06, f.depth - 0.18, f.w - 0.6, 0.04, 0.02, r.c.glow);
    MENUS[look.menu](new Place(f, 0, f.depth - 0.16, OUT), r.c, Math.min(f.w - 1.6, 4.6));
    COUNTERS[look.counter](new Place(f, 0, r.counterD, OUT), r.c, r.counterLength);
    (LAYOUTS[look.brandId] ?? pizzeria)(r);
  };
}
