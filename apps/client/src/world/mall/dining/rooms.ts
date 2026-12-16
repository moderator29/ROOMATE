/**
 * Every restaurant's own walls and floor, laid over the whole unit: the
 * back wall, both side walls up to the dropped ceiling, and the floor from
 * just inside the glass to the back. Each finish is its own: tiles in
 * courses, slats, brick, panelling, pegboard, shelving, crates.
 *
 * Surfaces are printed cards facing into the room (two triangles each), and
 * a tiled wall is a tile-coloured field with its grout lines drawn over it,
 * not a box per tile, so a whole room stays a few thousand triangles.
 */

import type { DiningFloorKind, DiningWallKind } from '@roomate/content';
import type { MallMaterialKey } from '../mallMaterials.ts';
import { rgb, type Fitter, type Rgb, type UvRect } from '../fitKit.ts';
import { N, type Cols } from './cols.ts';
import type { RoomPrint } from './print/roomPrint.ts';

export type RoomPiece = (f: Fitter, c: Cols, top: number, print: RoomPrint) => void;

/** One wall of the room, addressed by `along` its face from its middle and `y` up. */
interface Wall {
  readonly length: number;
  /** A printed card on the wall, `inset` off it: a field, a stripe, a tile. */
  card(
    along: number,
    y: number,
    len: number,
    h: number,
    colour: Rgb,
    inset?: number,
    key?: MallMaterialKey,
  ): void;
  /** A printed cell of the dining print atlas on the wall, `inset` off it: a picture, a line. */
  print(along: number, y: number, len: number, h: number, rect: UvRect, inset?: number): void;
  /** Something standing proud of the wall, `depth` deep from `inset`: a shelf, a crate, a cup. */
  block(
    along: number,
    y: number,
    len: number,
    h: number,
    depth: number,
    colour: Rgb,
    inset?: number,
  ): void;
}

function walls(f: Fitter): readonly Wall[] {
  const backD = f.depth - 0.14;
  const back: Wall = {
    length: f.w - 0.5,
    card(along, y, len, h, colour, inset = 0, key = 'goods') {
      f.card(key, along, y, backD - inset - 0.004, len, h, 0, -1, colour);
    },
    print(along, y, len, h, rect, inset = 0) {
      f.print(along, y, backD - inset - 0.006, len, h, 0, -1, rect);
    },
    block(along, y, len, h, depth, colour, inset = 0) {
      f.put('goods', along, y, backD - inset - depth / 2, len, h, depth, colour);
    },
  };
  const side = (s: -1 | 1): Wall => {
    const u = s * (f.w / 2 - 0.23);
    const mid = f.depth / 2 + 0.4;
    return {
      length: f.depth - 1.2,
      card(along, y, len, h, colour, inset = 0, key = 'goods') {
        f.card(key, u - s * (inset + 0.004), y, mid + along, len, h, -s, 0, colour);
      },
      print(along, y, len, h, rect, inset = 0) {
        f.print(u - s * (inset + 0.006), y, mid + along, len, h, -s, 0, rect);
      },
      block(along, y, len, h, depth, colour, inset = 0) {
        f.put('goods', u - s * (inset + depth / 2), y, mid + along, depth, h, len, colour);
      },
    };
  };
  return [back, side(-1), side(1)];
}

/** A tiled band: the tile colour, then its grout lines, straight or in running courses. */
function tiles(
  w: Wall,
  y0: number,
  y1: number,
  tw: number,
  th: number,
  colour: Rgb,
  grout: Rgb,
  running: boolean,
): void {
  w.card(0, (y0 + y1) / 2, w.length, y1 - y0, colour);
  const rows = Math.round((y1 - y0) / th);
  for (let r = 0; r <= rows; r += 1) w.card(0, y0 + r * th, w.length, 0.008, grout, 0.002);
  const cols = Math.floor(w.length / tw);
  if (!running) {
    for (let k = 1; k < cols; k += 1)
      w.card(-w.length / 2 + k * tw, (y0 + y1) / 2, 0.008, y1 - y0, grout, 0.002);
    return;
  }
  for (let r = 0; r < rows; r += 1)
    for (let k = 1; k < cols; k += 1)
      w.card(
        -w.length / 2 + (k + (r % 2) * 0.5) * tw,
        y0 + (r + 0.5) * th,
        0.008,
        th,
        grout,
        0.002,
      );
}

/** The diner: white subway tile to the dado, a red band, a chrome rail, cream above. */
const subwayTile: RoomPiece = (f, c, top, print) => {
  let picture = 0;
  walls(f).forEach((w, i) => {
    tiles(w, 0, 1.35, 0.3, 0.15, c.wall, rgb('#c9c4ba'), true);
    w.block(0, 1.42, w.length, 0.14, 0.02, c.wallTrim);
    w.block(0, 1.51, w.length, 0.03, 0.04, rgb('#cfd3d6'));
    w.card(0, (1.53 + top) / 2, w.length, top - 1.53, rgb('#f6efe0'));
    /* Chrome-framed photos of plates and shakes in a row above the rail, a clock among them. */
    const n = Math.floor(w.length / 1.1);
    for (let k = 0; k < n; k += 1) {
      const along = -w.length / 2 + (k + 0.5) * (w.length / n);
      if (i === 0 && Math.abs(along) < 2.6) continue;
      if (k === Math.floor(n / 2) && i > 0) {
        w.block(along, 2.45, 0.46, 0.46, 0.05, rgb('#cfd3d6'));
        w.card(along, 2.45, 0.38, 0.38, N.white, 0.052);
        w.card(along, 2.52, 0.02, 0.14, N.black, 0.054);
        w.card(along + 0.05, 2.45, 0.1, 0.02, N.black, 0.054);
        continue;
      }
      w.block(along, 2.35, 0.62, 0.48, 0.03, rgb('#cfd3d6'));
      w.print(along, 2.35, 0.54, 0.4, print.art(picture, 0.54, 0.4), 0.032);
      picture += 1;
    }
  });
};

/** The noodle bar: warm vertical slats all round over a navy ground. */
const timberSlat: RoomPiece = (f, c, top) => {
  for (const w of walls(f)) {
    w.card(0, top / 2, w.length, top, c.wallTrim);
    const n = Math.floor(w.length / 0.12);
    for (let k = 0; k < n; k += 1)
      w.block(
        -w.length / 2 + 0.06 + k * 0.12,
        top / 2,
        0.07,
        top,
        0.03,
        k % 7 === 0 ? c.wood : c.wall,
        0.005,
      );
  }
};

/** The pizzeria: bare brick above with its mortar courses, mustard and plum tiles below. */
const brickAndTile: RoomPiece = (f, c, top) => {
  for (const w of walls(f)) {
    w.card(0, (1.2 + top) / 2, w.length, top - 1.2, c.wall);
    const rows = Math.floor((top - 1.2) / 0.075);
    for (let r = 0; r <= rows; r += 1)
      w.card(0, 1.2 + r * 0.075, w.length, 0.01, rgb('#d9c6ae'), 0.002);
    /* A few bricks fired darker, scattered, the way a real wall is never one colour. */
    for (let r = 0; r < rows; r += 3)
      for (let k = (r * 7) % 5; k < Math.floor(w.length / 0.23); k += 5)
        w.card(
          -w.length / 2 + (k + 0.5 + (r % 2) * 0.5) * 0.23,
          1.2 + (r + 0.5) * 0.075,
          0.21,
          0.064,
          rgb('#8a4632'),
          0.003,
        );
    w.card(0, 0.6, w.length, 1.2, c.wallTrim);
    for (let r = 0; r < 4; r += 1)
      for (let k = r % 2; k < Math.floor(w.length / 0.3); k += 2)
        w.card(-w.length / 2 + (k + 0.5) * 0.3, (r + 0.5) * 0.3, 0.3, 0.3, c.seatTrim, 0.002);
    w.block(0, 1.21, w.length, 0.04, 0.05, c.wood);
  }
};

/** The cafe: painted plaster, a green dado, frames hung salon-style. */
const galleryPlaster: RoomPiece = (f, c, top, print) => {
  let picture = 0;
  walls(f).forEach((w, i) => {
    w.card(0, top / 2, w.length, top, c.wall);
    w.card(0, 0.5, w.length, 1.0, c.wallTrim, 0.002);
    w.block(0, 1.02, w.length, 0.04, 0.03, c.wood);
    for (let k = 0; k < 6; k += 1) {
      const along = -w.length / 2 + 0.8 + k * ((w.length - 1.6) / 5);
      const y = 1.9 + ((k + i) % 3) * 0.32;
      const fw = 0.34 + ((k * 3 + i) % 3) * 0.12;
      const fh = 0.28 + ((k + i * 2) % 3) * 0.1;
      w.block(along, y, fw, fh, 0.025, N.black);
      w.card(along, y, fw - 0.06, fh - 0.06, N.linen, 0.026);
      w.print(along, y, fw - 0.1, fh - 0.1, print.art(picture, fw - 0.1, fh - 0.1), 0.027);
      picture += 1;
    }
  });
};

/** The bistro: dark panelled walls with brass beading, tall mirrors on the sides. */
const darkPanelling: RoomPiece = (f, c, top, print) => {
  let picture = 0;
  walls(f).forEach((w, i) => {
    w.card(0, top / 2, w.length, top, c.wall);
    const n = Math.max(2, Math.floor(w.length / 0.9));
    for (let k = 0; k < n; k += 1) {
      const along = -w.length / 2 + (k + 0.5) * (w.length / n);
      w.block(along, 0.55, w.length / n - 0.12, 0.8, 0.015, c.wood);
      if (i > 0 && k % 2 === 1)
        w.card(along, 2.1, w.length / n - 0.25, 1.9, rgb('#9aa6ae'), 0.01, 'steel');
      else {
        w.block(along, 2.1, w.length / n - 0.12, 1.9, 0.015, c.wood);
        if (i === 0) continue;
        /* A picture in a brass frame on the panel, lit from a brass bar above it. */
        w.block(along, 2.2, 0.56, 0.72, 0.03, c.wallTrim, 0.015);
        w.print(along, 2.2, 0.46, 0.62, print.art(picture, 0.46, 0.62), 0.046);
        w.block(along, 2.66, 0.32, 0.03, 0.06, c.wallTrim, 0.015);
        w.card(along, 2.635, 0.28, 0.012, c.glow, 0.08, 'goodsGlow');
        picture += 1;
      }
    }
    w.block(0, 1.02, w.length, 0.03, 0.03, c.wallTrim);
    w.block(0, top - 0.25, w.length, 0.04, 0.03, c.wallTrim);
  });
};

/** The espresso bar: raw concrete, the back wall a pegboard hung with cups and bags. */
const concretePegboard: RoomPiece = (f, c, top) => {
  const [back, ...sides] = walls(f);
  for (const w of sides) w.card(0, top / 2, w.length, top, c.wall, 0, 'concrete');
  if (back === undefined) return;
  back.card(0, top / 2, back.length, top, c.wood);
  for (let r = 0; r < 7; r += 1)
    for (let k = 0; k < Math.floor(back.length / 0.24); k += 1)
      back.card(-back.length / 2 + 0.12 + k * 0.24, 1.35 + r * 0.24, 0.02, 0.02, N.coffee, 0.002);
  for (const y of [1.6, 2.1, 2.6])
    for (let k = 0; k < 10; k += 1) {
      const along = -back.length / 2 + 0.5 + k * ((back.length - 1) / 9);
      back.block(
        along,
        y,
        0.18,
        0.22,
        0.08,
        k % 3 === 0 ? c.wallTrim : k % 3 === 1 ? N.white : c.seatTrim,
        0.02,
      );
    }
};

/** The bakery: flour-cream walls with open timber shelves of tins and baskets. */
const breadShelfWall: RoomPiece = (f, c, top) => {
  for (const w of walls(f)) {
    w.card(0, top / 2, w.length, top, c.wall);
    w.block(0, 0.06, w.length, 0.12, 0.015, c.wallTrim);
    for (const y of [2.0, 2.55]) {
      w.block(0, y, w.length - 0.6, 0.04, 0.26, c.wood);
      for (let k = 0; k < Math.floor((w.length - 0.8) / 0.4); k += 1)
        w.block(
          -w.length / 2 + 0.6 + k * 0.4,
          y + 0.11,
          0.26,
          0.18,
          0.2,
          k % 2 === 0 ? rgb('#c9a46a') : c.seat,
          0.03,
        );
    }
  }
};

/** The chicken shop: dark panels printed with the ochre crumb dots. */
const crumbDotPanels: RoomPiece = (f, c, top) => {
  for (const w of walls(f)) {
    w.card(0, top / 2, w.length, top, c.wall);
    for (let r = 0; r < Math.floor(top / 0.3); r += 1)
      for (let k = 0; k < Math.floor(w.length / 0.3); k += 1)
        if ((r * 5 + k * 3) % 4 === 0)
          w.card(
            -w.length / 2 + 0.15 + k * 0.3 + (r % 2) * 0.1,
            0.15 + r * 0.3,
            0.07,
            0.07,
            r % 3 === 0 ? c.seatTrim : c.wallTrim,
            0.002,
          );
    w.block(0, 1.0, w.length, 0.06, 0.012, c.wallTrim);
  }
};

/** The burger grill: square teal tiles floor to ceiling, a cream course at chair height. */
const tealTileGrid: RoomPiece = (f, c, top) => {
  for (const w of walls(f)) {
    tiles(w, 0, top, 0.2, 0.2, c.wall, c.wallTrim, false);
    w.card(0, 1.3, w.length, 0.2, c.wallTrim, 0.003);
  }
};

/** The bubble tea bar: milk-tea walls, the back wall a lit grid of coloured cups. */
const cupWall: RoomPiece = (f, c, top) => {
  const [back, ...sides] = walls(f);
  for (const w of sides) w.card(0, top / 2, w.length, top, c.wall);
  if (back === undefined) return;
  back.card(0, top / 2, back.length, top, c.wall);
  const teas: readonly Rgb[] = [
    rgb('#c9a27c'),
    rgb('#7cc6a4'),
    rgb('#f2c9b9'),
    rgb('#e8b04a'),
    rgb('#b48ad0'),
  ];
  for (let r = 0; r < 6; r += 1) {
    back.block(0, 1.58 + r * 0.27, back.length - 0.8, 0.02, 0.16, c.wallTrim);
    for (let k = 0; k < Math.floor((back.length - 1) / 0.22); k += 1)
      back.card(
        -back.length / 2 + 0.6 + k * 0.22,
        1.7 + r * 0.27,
        0.12,
        0.2,
        teas[(r + k) % teas.length] ?? N.white,
        0.08,
        'goodsGlow',
      );
  }
};

/** The juice bar: walls of stacked fruit crates, branded ends out. */
const crateWall: RoomPiece = (f, c, top) => {
  const fruit: readonly Rgb[] = [rgb('#f28c28'), rgb('#6ba539'), rgb('#f9e04b'), rgb('#d64545')];
  for (const w of walls(f)) {
    w.card(0, top / 2, w.length, top, c.wall);
    w.card(0, 2.6, w.length, 0.06, c.wallTrim, 0.002);
    for (let r = 0; r < 3; r += 1)
      for (let k = 0; k < Math.floor(w.length / 0.55); k += 1) {
        if ((r + k) % 4 === 3 && r > 0) continue;
        const along = -w.length / 2 + 0.3 + k * 0.55;
        const y = 0.2 + r * 0.38;
        w.block(along, y, 0.5, 0.34, 0.36, c.top);
        /* The fruit heaped in the crate, showing over its front slat, and the grower's stencil. */
        w.card(along, y + 0.12, 0.46, 0.09, fruit[(r * 3 + k) % fruit.length] ?? c.shade, 0.365);
        w.card(along, y - 0.04, 0.26, 0.08, (r + k) % 2 === 0 ? c.wallTrim : N.crust, 0.365);
      }
  }
};

/** The parlour: mint tiles over pink tiles, a scalloped trim between. */
const twoToneTile: RoomPiece = (f, c, top) => {
  for (const w of walls(f)) {
    tiles(w, 0, 1.3, 0.15, 0.15, c.wallTrim, N.white, false);
    tiles(w, 1.3, top, 0.3, 0.3, c.wall, N.white, false);
    w.block(0, 1.3, w.length, 0.05, 0.02, c.wood);
    for (let k = 0; k < Math.floor(w.length / 0.2); k += 1)
      w.card(-w.length / 2 + 0.1 + k * 0.2, 1.25, 0.14, 0.07, c.wood, 0.021);
  }
};

export const WALLS: Readonly<Record<DiningWallKind, RoomPiece>> = {
  'subway-tile': subwayTile,
  'timber-slat': timberSlat,
  'brick-and-tile': brickAndTile,
  'gallery-plaster': galleryPlaster,
  'dark-panelling': darkPanelling,
  'concrete-and-pegboard': concretePegboard,
  'bread-shelf-wall': breadShelfWall,
  'crumb-dot-panels': crumbDotPanels,
  'teal-tile-grid': tealTileGrid,
  'cup-wall': cupWall,
  'crate-wall': crateWall,
  'two-tone-tile': twoToneTile,
};

/** The floor's extent inside a unit: from just in the glass to the back wall. */
function extent(f: Fitter): { u0: number; d0: number; su: number; sd: number } {
  return { u0: -f.w / 2 + 0.25, d0: 0.3, su: f.w - 0.5, sd: f.depth - 0.45 };
}

/** The floor in one colour. */
function sheet(f: Fitter, colour: Rgb, key: MallMaterialKey = 'goods'): void {
  const e = extent(f);
  f.flat(key, e.u0 + e.su / 2, 0.01, e.d0 + e.sd / 2, e.su, e.sd, colour);
}

/** Squares of `module` over the floor, for each one the callback says to colour. */
function cells(
  f: Fitter,
  module: number,
  pick: (i: number, j: number) => Rgb | null,
  size = module,
): void {
  const e = extent(f);
  const nu = Math.floor(e.su / module);
  const nd = Math.floor(e.sd / module);
  for (let i = 0; i < nu; i += 1)
    for (let j = 0; j < nd; j += 1) {
      const colour = pick(i, j);
      if (colour !== null)
        f.flat(
          'goods',
          e.u0 + (i + 0.5) * module,
          0.013,
          e.d0 + (j + 0.5) * module,
          size,
          size,
          colour,
        );
    }
}

/** Grout lines over the floor, every `module` both ways. */
function grout(f: Fitter, module: number, colour: Rgb): void {
  const e = extent(f);
  for (let i = 1; i < e.su / module; i += 1)
    f.flat('goods', e.u0 + i * module, 0.016, e.d0 + e.sd / 2, 0.008, e.sd, colour);
  for (let j = 1; j < e.sd / module; j += 1)
    f.flat('goods', e.u0 + e.su / 2, 0.016, e.d0 + j * module, e.su, 0.008, colour);
}

export const FLOORS: Readonly<Record<DiningFloorKind, (f: Fitter, c: Cols) => void>> = {
  checkerboard: (f, c) => {
    sheet(f, c.floor);
    cells(f, 0.4, (i, j) => ((i + j) % 2 === 0 ? c.floorAlt : null));
  },
  'dark-slate': (f, c) => {
    sheet(f, c.floor);
    cells(f, 0.6, (i, j) => ((i * 7 + j * 3) % 4 === 0 ? c.floorAlt : null), 0.59);
    grout(f, 0.6, N.black);
  },
  terracotta: (f, c) => {
    sheet(f, c.floor);
    cells(f, 0.3, (i, j) => ((i + j * 2) % 5 === 0 ? c.floorAlt : null));
    grout(f, 0.3, rgb('#cbb8a2'));
  },
  herringbone: (f, c) => {
    sheet(f, c.floorAlt);
    const e = extent(f);
    for (let i = 0; i < Math.floor(e.su / 0.3); i += 1)
      for (let j = 0; j < Math.floor(e.sd / 0.3); j += 1) {
        const u = e.u0 + (i + 0.5) * 0.3;
        const d = e.d0 + (j + 0.5) * 0.3;
        if ((i + j) % 2 === 0) f.flat('goods', u, 0.013, d, 0.28, 0.09, c.floor);
        else f.flat('goods', u, 0.013, d, 0.09, 0.28, c.floor);
      }
  },
  'dark-carpet': (f, c) => {
    sheet(f, c.floor, 'carpet');
    cells(f, 0.5, (i, j) => ((i + j) % 2 === 0 ? c.wallTrim : null), 0.06);
  },
  'polished-concrete': (f, c) => {
    sheet(f, c.floor, 'concrete');
    grout(f, 1.2, c.floorAlt);
  },
  'hex-tile': (f, c) => {
    sheet(f, c.floor);
    cells(f, 0.2, (i, j) => ((i * 11 + j * 7) % 13 === 0 ? c.floorAlt : null), 0.18);
    grout(f, 0.4, rgb('#d8d2c6'));
  },
  'speckle-vinyl': (f, c) => {
    sheet(f, c.floor);
    cells(f, 0.25, (i, j) => ((i * 5 + j * 3) % 7 === 0 ? c.floorAlt : null), 0.05);
  },
  'quarry-tile': (f, c) => {
    sheet(f, c.floor);
    cells(f, 0.3, (i, j) => ((i + j) % 3 === 0 ? c.floorAlt : null), 0.29);
    grout(f, 0.3, rgb('#5a3a2c'));
  },
  'pale-oak': (f, c) => {
    sheet(f, c.floorAlt);
    const e = extent(f);
    for (let i = 0; i < Math.floor(e.su / 0.2); i += 1) {
      const offset = ((i * 3) % 5) * 0.2;
      for (let d = -offset; d < e.sd; d += 1.2) {
        const d0 = Math.max(0, d);
        const d1 = Math.min(e.sd, d + 1.2);
        if (i % 2 === 0)
          f.flat(
            'goods',
            e.u0 + (i + 0.5) * 0.2,
            0.013,
            e.d0 + (d0 + d1) / 2,
            0.19,
            d1 - d0 - 0.01,
            c.floor,
          );
      }
    }
  },
  'pale-boards': (f, c) => {
    sheet(f, c.floor);
    const e = extent(f);
    for (let i = 1; i < e.su / 0.15; i += 1) {
      f.flat('goods', e.u0 + i * 0.15, 0.016, e.d0 + e.sd / 2, 0.008, e.sd, c.floorAlt);
      /* Each board's end joint, staggered. */
      f.flat(
        'goods',
        e.u0 + (i - 0.5) * 0.15,
        0.016,
        e.d0 + ((i * 7) % 9) * 0.9 + 0.4,
        0.15,
        0.008,
        c.floorAlt,
      );
    }
  },
  'pastel-check': (f, c) => {
    sheet(f, c.floor);
    cells(f, 0.3, (i, j) => ((i + j) % 2 === 0 ? c.floorAlt : null));
  },
};
