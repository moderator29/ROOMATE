/**
 * Every restaurant's own menu, on the back wall over its counter, and its
 * own tableware, on its own tables. A menu is built against the wall facing
 * the room, `width` wide; its lines of writing are short bars at reading
 * size, in the board's own ink. Tableware is built on a table's top, laid
 * along the table's `length`.
 */

import type { DiningMenuKind, TablewareKind } from '@roomate/content';
import { rgb, type Rgb } from '../fitKit.ts';
import { N, type Cols } from './cols.ts';
import type { Place } from './place.ts';
import type { RoomPrint } from './print/roomPrint.ts';

export type MenuPiece = (p: Place, c: Cols, width: number, r: RoomPrint) => void;
export type TablewarePiece = (p: Place, c: Cols, top: number, length: number) => void;

/**
 * Rows of the menu, left-aligned from `x`, `width` long, the first row's
 * middle at `y` and `gap` apart: the brand's own dishes and prices, printed
 * (`print/roomPrint.ts`), from dish `start` on.
 */
function writing(
  p: Place,
  r: RoomPrint,
  x: number,
  y: number,
  z: number,
  width: number,
  rows: number,
  gap: number,
  ink: Rgb,
  start = 0,
): void {
  const rect = r.menu(rows, start, width, rows * gap, ink);
  p.print(x + width / 2, y - ((rows - 1) * gap) / 2, z + 0.002, width, rows * gap, rect);
}

const MENU_Y = 2.75;

/** The diner: a black-framed lightbox with black letters slotted in rows. */
const letterLightbox: MenuPiece = (p, c, width, r) => {
  p.box('darkMetal', 0, MENU_Y, 0.03, width, 1.15, 0.08);
  p.box('goodsGlow', 0, MENU_Y, 0.075, width - 0.1, 1.05, 0.01, c.glow);
  p.box('goodsGlow', 0, MENU_Y + 0.42, 0.083, width - 0.1, 0.18, 0.006, c.wallTrim);
  for (const s of [-1, 1])
    writing(
      p,
      r,
      s < 0 ? -width / 2 + 0.15 : 0.1,
      MENU_Y + 0.18,
      0.085,
      width / 2 - 0.25,
      5,
      0.12,
      N.black,
      s < 0 ? 0 : 5,
    );
};

/** The noodle bar: timber tags on a rail, one dish to a tag, hung on cords. */
const woodenTags: MenuPiece = (p, c, width, r) => {
  p.box('timber', 0, MENU_Y + 0.55, 0.06, width, 0.05, 0.05);
  const n = Math.max(6, Math.floor(width / 0.32));
  for (let i = 0; i < n; i += 1) {
    const x = -width / 2 + (i + 0.5) * (width / n);
    const h = 0.7 + (i % 3) * 0.08;
    p.box('darkMetal', x, MENU_Y + 0.5, 0.06, 0.006, 0.1, 0.006);
    p.box(
      'goods',
      x,
      MENU_Y + 0.45 - h / 2,
      0.06,
      0.22,
      h,
      0.02,
      i % 4 === 0 ? c.wallTrim : c.wood,
    );
    const ink = i % 4 === 0 ? N.white : N.black;
    p.print(x, MENU_Y + 0.45 - h / 2, 0.072, 0.2, h - 0.08, r.dish(i, 0.2, h - 0.08, ink));
  }
};

/** The pizzeria: a painted plaque, mustard border, cream lettering, a painted pie in the middle. */
const paintedPlaque: MenuPiece = (p, c, width, r) => {
  p.box('goods', 0, MENU_Y, 0.03, width, 1.2, 0.05, c.glow);
  p.box('goods', 0, MENU_Y, 0.06, width - 0.12, 1.08, 0.01, c.seatTrim);
  p.panel('goods', 0, MENU_Y, 0.07, 0.5, 0.5, 0.01, N.bread, 9);
  p.panel('goods', 0, MENU_Y, 0.075, 0.42, 0.42, 0.01, N.red, 9);
  for (const [x, y] of [
    [-0.08, 0.06],
    [0.1, -0.04],
    [-0.04, -0.12],
    [0.06, 0.12],
  ] as const)
    p.panel('goods', x, MENU_Y + y, 0.08, 0.07, 0.07, 0.006, N.white, 5);
  writing(p, r, -width / 2 + 0.2, MENU_Y + 0.34, 0.068, width / 2 - 0.55, 4, 0.17, N.linen);
  writing(p, r, 0.35, MENU_Y + 0.34, 0.068, width / 2 - 0.55, 4, 0.17, N.linen, 4);
};

/** The cafe: a chalk board in a timber frame, the hand-drawn cup in the corner. */
const chalkBoard: MenuPiece = (p, c, width, r) => {
  p.box('goods', 0, MENU_Y, 0.03, width, 1.3, 0.05, c.wood);
  p.box('goods', 0, MENU_Y, 0.058, width - 0.1, 1.2, 0.01, rgb('#2b302c'));
  writing(p, r, -width / 2 + 0.15, MENU_Y + 0.45, 0.066, width * 0.6, 8, 0.115, N.linen);
  p.hoop('goods', width / 2 - 0.45, MENU_Y - 0.2, 0.07, 0.14, 0.008, N.linen);
  p.box('goods', width / 2 - 0.45, MENU_Y + 0.12, 0.066, 0.34, 0.012, 0.004, c.wallTrim);
  for (let i = 0; i < 3; i += 1)
    p.box(
      'goods',
      width / 2 - 0.52 + i * 0.07,
      MENU_Y + 0.05 + i * 0.03,
      0.066,
      0.01,
      0.12,
      0.004,
      N.linen,
    );
};

/** The bistro: three small cards in brass frames, lit from a picture light above each. */
const framedCard: MenuPiece = (p, c, _width, r) => {
  for (const x of [-0.8, 0, 0.8]) {
    p.box('brass', x, MENU_Y - 0.1, 0.02, 0.5, 0.68, 0.03);
    p.box('goods', x, MENU_Y - 0.1, 0.04, 0.42, 0.6, 0.006, N.linen);
    writing(p, r, x - 0.16, MENU_Y + 0.08, 0.045, 0.32, 6, 0.07, c.wall);
    p.box('brass', x, MENU_Y + 0.34, 0.08, 0.3, 0.03, 0.04);
    p.box('goodsGlow', x, MENU_Y + 0.32, 0.09, 0.26, 0.01, 0.02, c.glow);
  }
};

/** The espresso bar: a felt letter board on the pegboard, white letters pushed in. */
const pegboardLetters: MenuPiece = (p, c, width, r) => {
  const w = Math.min(width, 2.4);
  p.box('timber', 0, MENU_Y, 0.04, w, 1.0, 0.04);
  p.box('goods', 0, MENU_Y, 0.065, w - 0.08, 0.92, 0.01, N.black);
  writing(p, r, -w / 2 + 0.12, MENU_Y + 0.34, 0.072, w - 0.24, 7, 0.11, N.white);
  p.box('goods', -w / 2 + 0.3, MENU_Y + 0.34, 0.074, 0.3, 0.06, 0.004, c.wallTrim);
};

/** The bakery: a roll of kraft paper on a bar, the day's bakes written down it in marker. */
const kraftRoll: MenuPiece = (p, c, width, r) => {
  const w = Math.min(width, 1.6);
  p.cyl('timber', 0, MENU_Y + 0.66, 0.08, 0.05, 0.02);
  p.box('darkMetal', 0, MENU_Y + 0.68, 0.08, w + 0.2, 0.03, 0.03);
  p.box('goods', 0, MENU_Y + 0.68, 0.08, w, 0.1, 0.1, rgb('#b88c5a'));
  p.box('goods', 0, MENU_Y - 0.1, 0.06, w, 1.5, 0.006, rgb('#c9a06d'));
  writing(p, r, -w / 2 + 0.12, MENU_Y + 0.45, 0.065, w - 0.24, 9, 0.12, N.black);
  p.box('goods', -w / 2 + 0.3, MENU_Y + 0.55, 0.066, 0.4, 0.05, 0.004, c.wallTrim);
};

/** The chicken shop: a row of three menu screens, lit, a meal on each and its price in a stripe. */
const screenRow: MenuPiece = (p, c, width, r) => {
  const n = 3;
  const sw = Math.min(1.3, (width - 0.2) / n - 0.08);
  for (let i = 0; i < n; i += 1) {
    const x = (i - 1) * (sw + 0.08);
    p.box('darkMetal', x, MENU_Y, 0.04, sw + 0.04, sw * 0.6, 0.05);
    p.box('goodsGlow', x, MENU_Y, 0.068, sw, sw * 0.56, 0.006, i === 1 ? c.seatTrim : c.wall);
    p.panel(
      'goodsGlow',
      x - sw * 0.15,
      MENU_Y + 0.02,
      0.073,
      sw * 0.42,
      sw * 0.3,
      0.004,
      N.bread,
      7,
    );
    p.box(
      'goodsGlow',
      x - sw * 0.15,
      MENU_Y - sw * 0.04,
      0.076,
      sw * 0.2,
      sw * 0.06,
      0.004,
      N.crust,
    );
    p.print(
      x + sw * 0.28,
      MENU_Y + sw * 0.08,
      0.075,
      sw * 0.38,
      sw * 0.3,
      r.dish(i, sw * 0.38, sw * 0.3, N.white),
      true,
    );
    p.box('goodsGlow', x, MENU_Y - sw * 0.22, 0.074, sw, sw * 0.1, 0.004, c.wallTrim);
  }
};

/** The burger grill: a cork board of pinned cards and a burger drawing, a strip of tickets beneath. */
const pinBoard: MenuPiece = (p, c, width, r) => {
  p.box('goods', 0, MENU_Y, 0.03, width, 1.2, 0.04, rgb('#b38b5e'));
  const n = Math.max(4, Math.floor(width / 0.6));
  for (let i = 0; i < n; i += 1) {
    const x = -width / 2 + (i + 0.5) * (width / n);
    const tilt = ((i * 5) % 3) * 0.03;
    p.box(
      'goods',
      x,
      MENU_Y + 0.15 + tilt,
      0.056,
      0.42,
      0.52,
      0.004,
      i % 3 === 1 ? c.wallTrim : N.linen,
    );
    writing(p, r, x - 0.16, MENU_Y + 0.32 + tilt, 0.06, 0.32, 4, 0.09, N.black, i * 4);
    p.ball('goods', x, MENU_Y + 0.4 + tilt, 0.064, 0.02, 1, N.red);
  }
  for (let i = 0; i < n * 2; i += 1)
    p.box(
      'goods',
      -width / 2 + 0.2 + i * ((width - 0.4) / (n * 2)),
      MENU_Y - 0.38,
      0.056,
      0.18,
      0.24,
      0.004,
      N.white,
    );
};

/** The bubble tea bar: lit square tiles, a drink to each, its tea colour filling the tile. */
const menuTiles: MenuPiece = (p, c, width, r) => {
  const teas: readonly Rgb[] = [
    rgb('#c9a27c'),
    rgb('#7cc6a4'),
    rgb('#f2c9b9'),
    rgb('#e8b04a'),
    rgb('#b48ad0'),
  ];
  const cols = Math.max(4, Math.floor(width / 0.5));
  for (let row = 0; row < 2; row += 1)
    for (let k = 0; k < cols; k += 1) {
      const x = -width / 2 + (k + 0.5) * (width / cols);
      const y = MENU_Y + 0.28 - row * 0.58;
      p.box('goods', x, y, 0.03, 0.44, 0.52, 0.03, c.wallTrim);
      p.box('goodsGlow', x, y + 0.04, 0.05, 0.4, 0.38, 0.006, N.white);
      p.box(
        'goodsGlow',
        x,
        y + 0.02,
        0.056,
        0.12,
        0.24,
        0.004,
        teas[(row * 3 + k) % teas.length] ?? N.white,
      );
      p.print(x, y - 0.19, 0.052, 0.4, 0.1, r.dish(row * cols + k, 0.4, 0.1, N.white));
    }
};

/** The juice bar: clipboards on hooks, a printed list on each, a fruit sticker in the corner. */
const clipboards: MenuPiece = (p, c, width, r) => {
  const n = Math.max(4, Math.floor(width / 0.5));
  for (let i = 0; i < n; i += 1) {
    const x = -width / 2 + (i + 0.5) * (width / n);
    p.box('goods', x, MENU_Y, 0.03, 0.34, 0.48, 0.015, c.wood);
    p.box('goods', x, MENU_Y - 0.02, 0.04, 0.3, 0.4, 0.004, N.white);
    p.box('steel', x, MENU_Y + 0.22, 0.045, 0.14, 0.05, 0.02);
    writing(p, r, x - 0.12, MENU_Y + 0.12, 0.044, 0.24, 5, 0.06, N.black, i * 5);
    p.panel(
      'goods',
      x + 0.09,
      MENU_Y - 0.16,
      0.045,
      0.07,
      0.07,
      0.004,
      i % 2 === 0 ? c.wallTrim : c.shade,
      5,
    );
  }
};

/** The parlour: a board of flavour circles, one scoop colour each, the name in a ribbon under it. */
const scoopBoard: MenuPiece = (p, c, width, r) => {
  const flavours: readonly Rgb[] = [
    rgb('#f7a8b8'),
    rgb('#9ed9cf'),
    rgb('#f3e3c3'),
    rgb('#6b3e2a'),
    rgb('#b48ad0'),
    rgb('#f9e04b'),
  ];
  p.box('goods', 0, MENU_Y, 0.03, width, 1.2, 0.04, c.wall);
  p.box('goods', 0, MENU_Y + 0.5, 0.054, width - 0.1, 0.14, 0.006, c.wood);
  const n = Math.max(5, Math.floor(width / 0.55));
  for (let row = 0; row < 2; row += 1)
    for (let i = 0; i < n; i += 1) {
      const x = -width / 2 + (i + 0.5) * (width / n);
      const y = MENU_Y + 0.15 - row * 0.48;
      p.panel(
        'goods',
        x,
        y,
        0.056,
        0.26,
        0.26,
        0.006,
        flavours[(i + row * 2) % flavours.length] ?? N.white,
        9,
      );
      p.box('goods', x, y - 0.19, 0.056, 0.34, 0.09, 0.004, c.wallTrim);
      p.print(x, y - 0.19, 0.06, 0.32, 0.08, r.dish(row * n + i, 0.32, 0.08, N.white));
    }
};

export const MENUS: Readonly<Record<DiningMenuKind, MenuPiece>> = {
  'letter-lightbox': letterLightbox,
  'wooden-tags': woodenTags,
  'painted-plaque': paintedPlaque,
  'chalk-board': chalkBoard,
  'framed-card': framedCard,
  'pegboard-letters': pegboardLetters,
  'kraft-roll': kraftRoll,
  'screen-row': screenRow,
  'pin-board': pinBoard,
  'menu-tiles': menuTiles,
  clipboards,
  'scoop-board': scoopBoard,
};

/** Where the place settings go along a table: one per seat, half a metre or more apart. */
function settings(length: number): number[] {
  const n = Math.max(1, Math.floor(length / 0.6));
  return Array.from({ length: n }, (_, i) => -length / 2 + (i + 0.5) * (length / n));
}

/** A steel napkin holder, the paper fanned out of it. */
function napkins(p: Place, x: number, y: number, z: number): void {
  p.box('steel', x, y + 0.05, z, 0.1, 0.1, 0.05);
  p.box('goods', x, y + 0.11, z, 0.09, 0.03, 0.04, N.white);
}

/** A folded menu card standing on the table, the room's colour on its face. */
function tentCard(p: Place, x: number, y: number, z: number, colour: Rgb): void {
  p.box('goods', x, y + 0.07, z, 0.12, 0.14, 0.04, N.white);
  p.card('goods', x, y + 0.08, z + 0.021, 0.1, 0.1, colour);
}

/** A tumbler of water, the water a pale band inside the glass. */
function water(p: Place, x: number, y: number, z: number): void {
  p.cyl('glass', x, y, z, 0.032, 0.11, undefined, 0.036);
  p.cyl('goods', x, y + 0.005, z, 0.029, 0.07, rgb('#cfe3e6'), 0.032);
}

/** A cup of fizz with its lid and straw. */
function fizz(p: Place, x: number, y: number, z: number, cup: Rgb): void {
  p.cyl('goods', x, y, z, 0.035, 0.13, cup, 0.042);
  p.cyl('goods', x, y + 0.13, z, 0.043, 0.01, N.white);
  p.cyl('goods', x + 0.01, y + 0.13, z, 0.005, 0.1, N.red);
}

/**
 * Steam off a hot dish: two small puffs just over the bowl. Kept small, so
 * near the lens they read as steam and never as a grey shape over a diner.
 */
function steamOff(p: Place, x: number, y: number, z: number): void {
  for (let i = 0; i < 2; i += 1)
    p.ball('glass', x + i * 0.015, y + 0.04 + i * 0.05, z, 0.018 + i * 0.008, 0.8);
}

const condimentCaddy: TablewarePiece = (p, _c, top) => {
  p.box('steel', 0, top + 0.05, 0, 0.18, 0.1, 0.1);
  p.cyl('goods', -0.04, top + 0.02, 0, 0.025, 0.16, N.red, 0.012);
  p.cyl('goods', 0.04, top + 0.02, 0, 0.025, 0.16, N.mustard, 0.012);
  p.box('goods', 0, top + 0.12, 0.03, 0.08, 0.06, 0.02, N.white);
  for (const z of [-0.22, 0.22]) {
    p.cyl('goods', 0.3, top, z, 0.12, 0.012, N.white, 0.13);
    p.ball('goods', 0.3, top + 0.04, z, 0.06, 0.5, N.bread);
  }
  /* A shake with its straw, and the folded menu. */
  p.cyl('glass', -0.3, top, 0.12, 0.045, 0.2, undefined, 0.055);
  p.cyl('goods', -0.3, top + 0.005, 0.12, 0.042, 0.16, N.white, 0.05);
  p.ball('goods', -0.3, top + 0.2, 0.12, 0.045, 0.7, N.linen);
  p.cyl('goods', -0.28, top + 0.2, 0.12, 0.006, 0.12, N.red);
  tentCard(p, -0.12, top, -0.02, N.red);
};

const bowlsAndSticks: TablewarePiece = (p, c, top, length) => {
  for (const x of settings(length)) {
    p.cyl('goods', x, top, 0.02, 0.05, 0.08, c.seatTrim, 0.1, 14);
    p.cyl('goods', x, top + 0.07, 0.02, 0.09, 0.006, rgb('#d8a35a'));
    p.box('timber', x + 0.14, top + 0.01, 0.02, 0.012, 0.01, 0.22);
    p.box('timber', x + 0.16, top + 0.01, 0.02, 0.012, 0.01, 0.22);
    p.cyl('glass', x - 0.16, top, -0.06, 0.03, 0.09);
  }
  for (const x of settings(length)) steamOff(p, x, top + 0.08, 0.02);
  napkins(p, 0, top, -0.12);
};

const oilAndChili: TablewarePiece = (p, c, top) => {
  /* The oil and the chili flakes by the edge. */
  p.cyl('glass', -0.3, top, -0.3, 0.03, 0.18, undefined, 0.012);
  p.cyl('goods', -0.3, top, -0.3, 0.026, 0.1, rgb('#b8a32a'));
  p.cyl('glass', -0.22, top, -0.32, 0.025, 0.08);
  p.cyl('goods', -0.22, top, -0.32, 0.022, 0.05, N.red);
  /* The whole pie on its board in the middle, slices cut, toppings scattered. */
  p.cyl('timber', 0, top, 0, 0.22, 0.02);
  p.cyl('goods', 0, top + 0.02, 0, 0.19, 0.016, N.bread);
  p.cyl('goods', 0, top + 0.03, 0, 0.165, 0.012, rgb('#c8392b'));
  for (const [x, z, col] of [
    [0.06, 0.05, N.white],
    [-0.08, 0.03, N.white],
    [0.02, -0.09, N.white],
    [-0.05, -0.06, N.green],
    [0.1, -0.03, N.green],
    [-0.1, 0.08, rgb('#7a2e2a')],
    [0.07, 0.1, rgb('#7a2e2a')],
  ] as const)
    p.ball('goods', x, top + 0.043, z, 0.022, 0.4, col);
  /* A slice on each plate, a glass of water, the napkin holder and the folded menu. */
  for (const z of [-0.3, 0.3]) {
    p.cyl('goods', 0.24, top, z, 0.1, 0.012, N.white, 0.11);
    p.box('goods', 0.24, top + 0.02, z, 0.1, 0.014, 0.08, rgb('#c8392b'));
    p.cyl('glass', 0.05, top, z * 1.05, 0.03, 0.11);
  }
  napkins(p, -0.28, top, 0.28);
  tentCard(p, -0.32, top, 0.1, c.seatTrim);
};

const cupAndSaucer: TablewarePiece = (p, c, top) => {
  for (const [x, z] of [
    [-0.18, -0.16],
    [0.18, 0.16],
  ] as const) {
    p.cyl('goods', x, top, z, 0.08, 0.012, N.white, 0.08);
    p.cyl('goods', x, top + 0.012, z, 0.04, 0.07, x < 0 ? N.white : c.seatTrim, 0.048);
    p.cyl('goods', x, top + 0.074, z, 0.042, 0.004, N.coffee);
  }
  p.cyl('goods', 0, top, 0, 0.07, 0.012, N.white);
  p.ball('goods', 0, top + 0.04, 0, 0.05, 0.6, N.bread);
  napkins(p, 0.0, top, -0.25);
  /* The water carafe the cafe leaves on every table, and two glasses. */
  p.cyl('glass', 0.2, top, -0.14, 0.05, 0.22, undefined, 0.03);
  p.cyl('goods', 0.2, top + 0.005, -0.14, 0.046, 0.14, rgb('#cfe3e6'), 0.04);
  water(p, -0.22, top, 0.1);
  water(p, 0.08, top, 0.24);
};

const candleAndWine: TablewarePiece = (p, c, top) => {
  p.cyl('glass', 0, top, 0, 0.04, 0.08);
  p.cyl('goods', 0, top, 0, 0.025, 0.06, N.linen);
  p.ball('goodsGlow', 0, top + 0.08, 0, 0.012, 1.6, c.glow);
  /* The bottle: dark green glass, a cream label, a gold foil neck. */
  p.cyl('goods', 0.18, top, -0.06, 0.04, 0.2, rgb('#1f4a2e'), 0.04);
  p.cyl('goods', 0.18, top + 0.2, -0.06, 0.04, 0.03, rgb('#1f4a2e'), 0.014);
  p.cyl('goods', 0.18, top + 0.23, -0.06, 0.015, 0.06, c.wallTrim);
  p.cyl('goods', 0.18, top + 0.06, -0.06, 0.0405, 0.07, N.linen);
  for (const [x, z] of [
    [-0.2, 0.26],
    [0.2, -0.26],
    [-0.26, -0.18],
    [0.26, 0.2],
  ] as const) {
    p.cyl('goods', x, top, z, 0.13, 0.01, N.white);
    p.cyl('glass', x * 0.75, top, z * 0.75 + 0.08, 0.03, 0.12);
    p.ball('glass', x * 0.75, top + 0.17, z * 0.75 + 0.08, 0.045, 1.2);
    p.ball('goods', x * 0.75, top + 0.155, z * 0.75 + 0.08, 0.034, 0.7, rgb('#7a1426'));
  }
  for (const [x, z] of [
    [-0.2, 0.26],
    [0.2, -0.26],
    [-0.26, -0.18],
    [0.26, 0.2],
  ] as const)
    p.ball('goods', x, top + 0.03, z, 0.05, 0.45, x < 0 ? N.crust : N.green);
};

const takeawayCups: TablewarePiece = (p, c, top, length) => {
  for (const x of settings(length)) {
    p.cyl('goods', x, top, 0.04, 0.035, 0.11, N.white, 0.042);
    p.cyl('goods', x, top + 0.11, 0.04, 0.044, 0.012, N.black);
    p.cyl('goods', x, top + 0.04, 0.04, 0.0395, 0.03, c.wallTrim, 0.041);
    p.box('goods', x + 0.15, top + 0.004, 0.0, 0.12, 0.008, 0.08, N.white);
  }
  napkins(p, length / 2 - 0.2, top, -0.08);
};

const pastryPlates: TablewarePiece = (p, c, top) => {
  for (const [x, z] of [
    [-0.14, 0.12],
    [0.16, -0.1],
  ] as const) {
    p.cyl('goods', x, top, z, 0.1, 0.012, N.white);
    p.ball('goods', x, top + 0.035, z, 0.06, 0.55, N.bread);
    p.ball('goods', x + 0.05, top + 0.03, z, 0.035, 0.6, N.crust);
  }
  p.cyl('goods', 0.0, top, 0.0, 0.035, 0.08, c.shade, 0.04);
  napkins(p, -0.22, top, -0.2);
  tentCard(p, 0.2, top, 0.2, c.wallTrim);
  /* A milky coffee in a glass and a pot of tea for the second sitter. */
  p.cyl('glass', -0.2, top, 0.02, 0.035, 0.12);
  p.cyl('goods', -0.2, top + 0.005, 0.02, 0.032, 0.1, rgb('#d9b48a'));
  p.ball('goods', 0.06, top + 0.07, -0.2, 0.065, 0.85, c.shade);
  p.cyl('goods', 0.13, top + 0.08, -0.2, 0.008, 0.06, c.shade);
};

const traysAndBoxes: TablewarePiece = (p, c, top) => {
  for (const z of [-0.18, 0.18]) {
    p.box('goods', 0, top + 0.01, z, 0.42, 0.02, 0.3, c.seat);
    p.box('goods', -0.08, top + 0.07, z, 0.16, 0.1, 0.14, c.wallTrim);
    for (let i = 0; i < 3; i += 1)
      p.ball('goods', -0.1 + i * 0.03, top + 0.13, z, 0.03, 0.7, N.bread);
    p.cyl('goods', 0.11, top + 0.02, z, 0.035, 0.14, N.red, 0.04);
    p.box('goods', 0.11, top + 0.03, z + 0.09, 0.08, 0.04, 0.04, N.mustard);
  }
  napkins(p, 0.3, top, 0);
};

const paperBaskets: TablewarePiece = (p, c, top, length) => {
  for (const x of settings(length)) {
    for (const z of [-0.22, 0.22]) {
      p.box('goods', x, top + 0.03, z, 0.22, 0.06, 0.16, c.wallTrim);
      p.box('goods', x, top + 0.065, z, 0.2, 0.01, 0.14, N.linen);
      p.ball('goods', x - 0.03, top + 0.1, z, 0.06, 0.75, N.bread);
      for (let i = 0; i < 4; i += 1)
        p.box('goods', x + 0.05 + i * 0.012, top + 0.09, z, 0.01, 0.06, 0.08, N.mustard);
    }
  }
  p.cyl('goods', 0, top, 0, 0.03, 0.17, N.red, 0.015);
  p.cyl('goods', 0.08, top, 0, 0.03, 0.17, N.mustard, 0.015);
  /* A fizz for every basket, in the grill's own cups. */
  for (const x of settings(length))
    for (const z of [-0.36, 0.36]) fizz(p, x + 0.16, top, z, c.wallTrim);
};

const cupsWithStraws: TablewarePiece = (p, c, top) => {
  for (const [x, z, tea] of [
    [-0.1, 0.08, c.seat],
    [0.1, -0.06, c.shade],
  ] as const) {
    p.cyl('glass', x, top, z, 0.04, 0.15, undefined, 0.046);
    p.cyl('goods', x, top + 0.005, z, 0.036, 0.1, tea, 0.04);
    for (let i = 0; i < 4; i += 1)
      p.ball(
        'goods',
        x - 0.015 + (i % 2) * 0.03,
        top + 0.02,
        z + (i > 1 ? 0.012 : -0.012),
        0.01,
        1,
        N.coffee,
      );
    p.cyl('goods', x + 0.01, top + 0.1, z, 0.006, 0.13, c.wallTrim);
  }
  napkins(p, 0.0, top, -0.2);
  tentCard(p, 0.18, top, 0.16, c.wallTrim);
};

const fruitBowls: TablewarePiece = (p, c, top, length) => {
  for (const x of settings(length)) {
    p.cyl('goods', x, top, 0.04, 0.05, 0.05, c.wood, 0.09, 14);
    p.cyl('goods', x, top + 0.05, 0.04, 0.085, 0.006, rgb('#b04a7a'));
    for (const [dx, col] of [
      [-0.03, N.mustard],
      [0.03, rgb('#f28c28')],
      [0, N.green],
    ] as const)
      p.ball('goods', x + dx, top + 0.065, 0.04 + dx, 0.022, 0.5, col);
    p.cyl('glass', x + 0.16, top, -0.08, 0.035, 0.14);
    p.cyl(
      'goods',
      x + 0.16,
      top + 0.005,
      -0.08,
      0.031,
      0.11,
      x < 0 ? rgb('#f28c28') : rgb('#6ba539'),
    );
  }
};

const sundaeGlasses: TablewarePiece = (p, c, top) => {
  for (const [x, z] of [
    [-0.1, 0.06],
    [0.1, -0.06],
  ] as const) {
    p.cyl('glass', x, top, z, 0.04, 0.01);
    p.cyl('glass', x, top + 0.01, z, 0.008, 0.08);
    p.cyl('glass', x, top + 0.09, z, 0.03, 0.12, undefined, 0.06);
    p.ball('goods', x, top + 0.23, z, 0.045, 0.85, c.seat);
    p.ball('goods', x, top + 0.29, z, 0.04, 0.85, c.wallTrim);
    p.ball('goods', x, top + 0.33, z, 0.014, 1, N.red);
    p.cyl('steel', x + 0.03, top + 0.2, z, 0.004, 0.16);
  }
  napkins(p, 0, top, 0.2);
};

export const TABLEWARE: Readonly<Record<TablewareKind, TablewarePiece>> = {
  'condiment-caddy': condimentCaddy,
  'bowls-and-sticks': bowlsAndSticks,
  'oil-and-chili': oilAndChili,
  'cup-and-saucer': cupAndSaucer,
  'candle-and-wine': candleAndWine,
  'takeaway-cups': takeawayCups,
  'pastry-plates': pastryPlates,
  'trays-and-boxes': traysAndBoxes,
  'paper-baskets': paperBaskets,
  'cups-with-straws': cupsWithStraws,
  'fruit-bowls': fruitBowls,
  'sundae-glasses': sundaeGlasses,
};
