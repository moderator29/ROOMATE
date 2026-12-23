/**
 * What stands behind each front's glass: goods on a low bench in the window
 * and on the shelves down the back, by what the brand sells. Pure data, two
 * shapes (a box and a round), so a whole plaza of stock is two draws.
 */

import type { Brand, BrandCategory, UnitSlot } from '@roomate/content';
import { yaw } from './finish.ts';

export interface Good {
  readonly shape: 'box' | 'round';
  /** The middle of its foot, on the plaza's own plan. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly width: number;
  readonly height: number;
  readonly depth: number;
  readonly turn: number;
  readonly colour: string;
}

/** A piece in its own frame: from the middle of its place, front towards +z. */
type Piece = Omit<Good, 'turn'>;

const box = (
  colour: string,
  [x, y, z]: readonly [number, number, number],
  [width, height, depth]: readonly [number, number, number],
): Piece => ({ shape: 'box', x, y, z, width, height, depth, colour });
const round = (
  colour: string,
  [x, y, z]: readonly [number, number, number],
  wide: number,
  height: number,
): Piece => ({ shape: 'round', x, y, z, width: wide, height, depth: wide, colour });

/** Shelves down the back, and the bench in the window: shared with what draws them. */
export const SHOP_SHELVES = { heights: [0.9, 1.6, 2.3], share: 0.8, back: 0.47 } as const;
/** The run on the floor of a shop at least this wide. */
export const SHOP_AISLE = { from: 12, z: 0.5, heights: [0.35, 0.8, 1.25] } as const;
export const SHOP_BENCH = { height: 0.42, depth: 0.7, back: 0.75, side: 0.5, door: 2.1 } as const;

function chance(a: number, b: number): number {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return s - Math.floor(s);
}
const oneOf = (from: readonly string[], r: number): string =>
  from[Math.min(from.length - 1, Math.floor(r * from.length))] ?? '#ffffff';

const PRODUCE = ['#d9542f', '#e8a33a', '#6f9a3c', '#c8c04a', '#7d3f56'];
const CARD = '#c89f6c';
const LEAF = '#4d7a43';

type Show = (r: number, r2: number, brand: Brand) => readonly Piece[];

const bottles: Show = (r, r2, { palette: p }) =>
  [-0.12, 0.02, 0.15].map((x, i) =>
    round(
      oneOf([p.primary, p.accent, p.secondary, p.paper], (r + i * 0.37) % 1),
      [x, 0, (i % 2) * 0.09],
      0.1,
      0.16 + ((r2 + i * 0.41) % 1) * 0.16,
    ),
  );
const cartons: Show = (r, r2, { palette: p }) => [
  box(
    oneOf([p.primary, p.accent, p.secondary, p.paper], r),
    [0, 0, 0],
    [0.34, 0.2 + r2 * 0.18, 0.26],
  ),
];
const shoes: Show = (r, _r2, { palette: p }) => {
  const shoe = oneOf([p.accent, p.primary, '#ffffff'], r);
  return [
    box(p.primary, [0, 0, 0], [0.4, 0.13, 0.28]),
    box(shoe, [0.02, 0.15, 0], [0.32, 0.07, 0.12]),
    box(shoe, [-0.08, 0.2, 0], [0.13, 0.1, 0.11]),
    box('#ffffff', [0.02, 0.13, 0], [0.34, 0.025, 0.13]),
  ];
};

/** What one place in the window holds. */
const WINDOW: Readonly<Partial<Record<BrandCategory, Show>>> = {
  electronics: (r, _r2, { palette: p }) => [
    box('#1b1f24', [0, 0, 0], [0.2, 0.05, 0.18]),
    box('#1b1f24', [0, 0.05, 0], [0.56, 0.38, 0.04]),
    box(oneOf([p.secondary, p.accent, '#e6f0ff'], r), [0, 0.08, 0.022], [0.5, 0.32, 0.01]),
  ],
  sportswear: shoes,
  /* What it lends at, on a card, or something green. */
  bank: (r, _r2, { palette: p }) =>
    r < 0.7
      ? [
          box(p.paper, [0, 0, 0], [0.36, 0.46, 0.03]),
          box(p.primary, [0, 0.3, 0.016], [0.36, 0.16, 0.012]),
          box(p.secondary, [-0.06, 0.12, 0.016], [0.16, 0.07, 0.012]),
        ]
      : [round('#8a6a4a', [0, 0, 0], 0.26, 0.24), round(LEAF, [0, 0.2, 0], 0.42, 0.44)],
  coffee: (r, r2, brand) =>
    r < 0.5
      ? [box(oneOf([brand.palette.primary, CARD], r2), [0, 0, 0], [0.22, 0.34, 0.14])]
      : [
          round('#f6eee4', [0, 0, 0], 0.36, 0.03),
          round('#b9793f', [-0.07, 0.03, 0.03], 0.14, 0.09),
          round('#a9662f', [0.08, 0.03, -0.02], 0.14, 0.09),
        ],
  supermarket: (r, r2) => [
    box(CARD, [0, 0, 0], [0.5, 0.18, 0.5]),
    ...[-0.14, 0.02, 0.16].flatMap((x, i) =>
      [-0.13, 0.12].map((z) =>
        round(oneOf(PRODUCE, r), [x, 0.12 + ((r2 + i * 0.3) % 1) * 0.05, z], 0.19, 0.16),
      ),
    ),
  ],
  fashion: (r, r2, { palette: p }) => {
    const cloth = oneOf([p.accent, '#3b4a63', '#8f9a7a', p.primary], r);
    return r2 < 0.45
      ? []
      : [
          round('#d8d0c4', [0, 0, 0], 0.3, 0.03),
          round('#3a3a3c', [0, 0.03, 0], 0.05, 0.42),
          round(cloth, [0, 0.4, 0], 0.42, 0.66),
          round('#d8c8b4', [0, 1.02, 0], 0.09, 0.12),
        ];
  },
  beauty: bottles,
  pharmacy: (r, r2, brand) => (r2 < 0.5 ? bottles : cartons)(r, r2, brand),
  barber: bottles,
};

/** What one place on a shelf holds. */
const SHELF: Readonly<Partial<Record<BrandCategory, Show>>> = {
  sportswear: (r, r2, { palette: p }) =>
    r2 < 0.5
      ? [
          box(p.primary, [0, 0, 0], [0.32, 0.12, 0.26]),
          box(p.accent, [0, 0.13, 0], [0.32, 0.12, 0.26]),
        ]
      : shoes(r, r2, { palette: p } as Brand),
  bank: (r, _r2, { palette: p }) =>
    [-0.13, -0.04, 0.05].map((x, i) =>
      box(
        oneOf([p.primary, p.secondary, p.accent], (r + i * 0.4) % 1),
        [x, 0, 0],
        [0.08, 0.32, 0.24],
      ),
    ),
  supermarket: (r, r2, { palette: p }) =>
    r < 0.5
      ? [-0.1, 0.06].map((x, i) =>
          round(oneOf([...PRODUCE, p.secondary], (r * 2 + i * 0.3) % 1), [x, 0, 0], 0.13, 0.2),
        )
      : [
          box(
            oneOf([...PRODUCE, p.primary, p.secondary], r2),
            [0, 0, 0],
            [0.3, 0.24 + r2 * 0.16, 0.2],
          ),
        ],
  fashion: (r, _r2, { palette: p }) =>
    [0, 1, 2].map((i) =>
      box(
        oneOf([p.accent, '#3b4a63', p.primary, '#8f9a7a'], (r + i * 0.29) % 1),
        [0, i * 0.07, 0],
        [0.34, 0.065, 0.28],
      ),
    ),
  beauty: bottles,
  pharmacy: bottles,
  barber: bottles,
  coffee: bottles,
};

function placed(
  pieces: readonly Piece[],
  slot: UnitSlot,
  floor: number,
  at: readonly [number, number, number],
): Good[] {
  const turn = yaw(slot.facing);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return pieces.map((piece) => {
    const [x, z] = [at[0] + piece.x, at[2] + piece.z];
    return {
      ...piece,
      x: slot.x + x * c + z * s,
      y: floor + at[1] + piece.y,
      z: slot.z - x * s + z * c,
      turn,
    };
  });
}

/** What the goods stand on: the window's bench, the shelves, a big shop's own run, a counter where served. */
function fittings(slot: UnitSlot, brand: Brand, floor: number): Good[] {
  const { width: W, depth: D } = slot;
  const shelf = (y: number, z: number, colour: string): Piece =>
    box(colour, [0, y - 0.025, z], [W * SHOP_SHELVES.share, 0.05, 0.4]);
  const { height, depth, back, side, door } = SHOP_BENCH;
  const served = brand.sector === 'food' || brand.category === 'bank';
  return placed(
    [
      box('#b58a5c', [(side - door) / 2, 0, D / 2 - back], [W - side - door, height, depth]),
      ...SHOP_SHELVES.heights.map((y) => shelf(y, -D / 2 + SHOP_SHELVES.back, '#8a6a4a')),
      ...(W < SHOP_AISLE.from
        ? []
        : [
            box('#5d6468', [0, 0, SHOP_AISLE.z - 0.18], [W * SHOP_SHELVES.share, 1.6, 0.06]),
            ...SHOP_AISLE.heights.map((y) => shelf(y, SHOP_AISLE.z, '#d9d3c7')),
          ]),
      ...(served ? [box(brand.palette.primary, [0, 0, -0.4], [W * 0.55, 1.0, 0.7])] : []),
    ],
    slot,
    floor,
    [0, 0, 0],
  );
}

/** Up on the gallery nobody comes near enough to tell a bottle from a box. */
const plain = (goods: readonly Good[]): readonly Good[] =>
  goods.map((good) =>
    good.shape === 'box' ? good : { ...good, shape: 'box', width: good.width * 0.8 },
  );

/** Everything one front has on show, with its floor at `floor`. */
export function goodsOf(slot: UnitSlot, brand: Brand, floor: number): readonly Good[] {
  const { width: W, depth: D } = slot;
  const salt = slot.x + slot.width * 3;
  const out: Good[] = fittings(slot, brand, floor);
  const show = WINDOW[brand.category] ?? cartons;
  const stock = SHELF[brand.category] ?? cartons;
  const from = -W / 2 + SHOP_BENCH.side + 0.35;
  const to = W / 2 - SHOP_BENCH.door - 0.25;
  const windowPitch = 0.66;
  for (let i = 0; from + i * windowPitch <= to; i += 1) {
    const pieces = show(chance(i, salt), chance(i + 40, salt), brand);
    const z = D / 2 - SHOP_BENCH.back;
    out.push(...placed(pieces, slot, floor, [from + i * windowPitch, SHOP_BENCH.height, z]));
  }
  const half = (W * SHOP_SHELVES.share) / 2 - 0.25;
  /* The gallery is seen from below and from afar: fewer, further apart. */
  const pitch = floor > 0 ? 0.75 : 0.5;
  const shelves = [
    ...SHOP_SHELVES.heights.map((y) => [y, -D / 2 + SHOP_SHELVES.back] as const),
    ...(W < SHOP_AISLE.from ? [] : SHOP_AISLE.heights.map((y) => [y, SHOP_AISLE.z] as const)),
  ];
  shelves.forEach(([y, z], row) => {
    for (let x = -half; x <= half; x += pitch) {
      const r = chance(x * 7.3 + row * 19, salt);
      /* A gap here and there: a shop that sells something. */
      if (r > 0.86) continue;
      const pieces = stock(r / 0.86, chance(x * 3.1 + row, salt + 5), brand);
      out.push(...placed(pieces, slot, floor, [x, y + 0.025, z]));
    }
  });
  return floor > 0 ? plain(out) : out;
}
