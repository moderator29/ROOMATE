/** The things that stand about on the mall's floors (`content/mall/hallPieces.ts`), in its shared materials. */

import {
  HALL_PIECES,
  HALL_PIECE_SIZE,
  MALL_CUT,
  mallLevelY,
  type HallPiece,
  type HallPieceKind,
  type MallLevelId,
} from '@roomate/content';
import { rgb, type Rgb } from './fitKit.ts';
import type { MallBuilder } from './mallGeometry.ts';
import type { MallMaterialKey } from './mallMaterials.ts';

type Builder = MallBuilder<MallMaterialKey>;

const C = {
  green: rgb('#2f7f5f'),
  greenDark: rgb('#1d4a3a'),
  yellow: rgb('#f0b23a'),
  red: rgb('#c8402f'),
  cream: rgb('#f3e6cf'),
  blue: rgb('#2f5f96'),
  blueDark: rgb('#1d3a5c'),
  ink: rgb('#232326'),
  corn: rgb('#f7dc8a'),
  oak: rgb('#a8763f'),
} as const;

/** One piece's own frame: `u` to its right, `v` the way it faces, turned a quarter at a time. */
class Frame {
  constructor(
    private readonly b: Builder,
    private readonly piece: HallPiece,
    private readonly floor: number,
  ) {}

  private at(u: number, v: number): readonly [number, number] {
    const turn = (this.piece.facing * Math.PI) / 180;
    const [s, c] = [Math.round(Math.sin(turn)), Math.round(Math.cos(turn))];
    return [this.piece.x + u * c + v * s, this.piece.z - u * s + v * c];
  }

  box(
    key: MallMaterialKey,
    u: number,
    y: number,
    v: number,
    su: number,
    sy: number,
    sv: number,
    colour?: Rgb,
    soft = 0,
  ): void {
    const [x, z] = this.at(u, v);
    const sideways = this.piece.facing === 90 || this.piece.facing === 270;
    const [sx, sz] = sideways ? [sv, su] : [su, sv];
    const options = colour === undefined ? {} : { colour };
    if (soft > 0) this.b.softBox(key, x, this.floor + y, z, sx, sy, sz, soft, options);
    else this.b.box(key, x, this.floor + y, z, sx, sy, sz, options);
  }

  post(
    key: MallMaterialKey,
    u: number,
    y: number,
    v: number,
    r: number,
    h: number,
    colour?: Rgb,
  ): void {
    const [x, z] = this.at(u, v);
    this.b.cylinder(key, x, this.floor + y, z, r, h, 12, colour === undefined ? {} : { colour });
  }

  ball(u: number, y: number, v: number, r: number, colour: Rgb): void {
    const [x, z] = this.at(u, v);
    this.b.blob('goods', x, this.floor + y, z, r, 0.85, 0, colour, 1);
  }

  /** The light it throws on the floor round it. */
  pool(radius: number, colour: Rgb): void {
    const { x, z } = this.piece;
    const across = radius * 2;
    this.b.card('warmPool', x, this.floor + 0.02, z, across, across, 0, -Math.PI / 2, { colour });
  }
}

/** A bin lorry small enough to ride, on its sprung post over a box with a coin slot. */
function ride(f: Frame): void {
  f.box('goods', 0, 0.09, 0, 0.72, 0.18, 1.1, C.ink, 0.04);
  f.box('goods', 0, 0.185, 0, 0.6, 0.02, 0.98, C.yellow);
  f.post('steel', 0, 0.18, 0, 0.09, 0.16);
  f.box('goods', 0, 0.4, 0, 0.44, 0.12, 1.12, C.greenDark, 0.03);
  /* The body with its open back, the cab with its window, the seat between. */
  f.box('goods', 0, 0.62, -0.36, 0.46, 0.38, 0.4, C.green, 0.05);
  f.box('goods', 0, 0.6, -0.57, 0.36, 0.26, 0.03, C.ink);
  f.box('goods', 0, 0.49, -0.02, 0.36, 0.07, 0.28, C.ink, 0.03);
  f.box('goods', 0, 0.56, 0.4, 0.46, 0.26, 0.28, C.cream, 0.05);
  f.box('goods', 0, 0.74, 0.36, 0.42, 0.14, 0.2, C.cream, 0.04);
  f.box('goods', 0, 0.74, 0.465, 0.34, 0.1, 0.02, C.blueDark);
  for (const u of [-0.15, 0.15]) f.box('goodsGlow', u, 0.52, 0.55, 0.08, 0.07, 0.02, C.corn);
  f.box('goodsGlow', 0, 0.84, 0.34, 0.12, 0.05, 0.08, C.yellow);
  f.box('steel', 0, 0.66, 0.18, 0.3, 0.03, 0.03);
  for (const v of [-0.34, 0.36])
    for (const u of [-0.24, 0.24]) f.box('goods', u, 0.36, v, 0.07, 0.2, 0.2, C.ink, 0.06);
  /* The pay box on its own leg. */
  f.box('goods', 0.29, 0.38, 0.56, 0.12, 0.42, 0.1, C.red, 0.02);
  f.box('goodsGlow', 0.29, 0.52, 0.615, 0.07, 0.03, 0.01, C.corn);
  f.pool(1.1, [0.34, 0.27, 0.16]);
}

/** The cleaner's ride-on machine: tank, seat, wheel, brushes, and the mop he does not trust it with. */
function scrubber(f: Frame): void {
  f.box('goods', 0, 0.32, -0.22, 0.56, 0.34, 0.62, C.blue, 0.06);
  f.box('goods', 0, 0.52, -0.42, 0.46, 0.08, 0.26, C.ink, 0.03);
  f.box('goods', 0, 0.68, -0.56, 0.42, 0.3, 0.07, C.ink, 0.03);
  f.box('goods', 0, 0.36, 0.34, 0.5, 0.36, 0.34, C.blueDark, 0.06);
  f.post('darkMetal', 0, 0.5, 0.24, 0.03, 0.24);
  f.box('darkMetal', 0, 0.75, 0.2, 0.32, 0.035, 0.05);
  f.box('steel', 0, 0.1, 0.5, 0.66, 0.1, 0.16);
  for (const u of [-0.18, 0.18]) f.post('goods', u, 0, 0.5, 0.16, 0.06, C.yellow);
  for (const u of [-0.26, 0.26]) f.box('goods', u, 0.13, -0.28, 0.09, 0.26, 0.26, C.ink, 0.06);
  f.box('goodsGlow', 0, 0.45, 0.515, 0.3, 0.04, 0.01, C.yellow);
  f.box('goods', 0.3, 0.52, -0.1, 0.03, 0.9, 0.03, C.oak);
  f.box('goods', 0.3, 0.98, -0.1, 0.2, 0.1, 0.08, C.cream, 0.03);
}

/** What missed the bag, on the floor in front of the cart. */
const DROPPED = [
  [0.3, 0.44],
  [0.12, 0.52],
  [-0.24, 0.4],
  [0.42, 0.62],
  [-0.05, 0.7],
] as const;

/** The popcorn cart: red, glazed, lit, on two big wheels. */
function popcorn(f: Frame): void {
  f.box('goods', 0, 0.46, 0, 0.9, 0.4, 0.5, C.red, 0.03);
  f.box('brass', 0, 0.67, 0, 0.94, 0.03, 0.54);
  f.box('goodsGlow', 0, 0.8, 0, 0.78, 0.22, 0.38, C.corn);
  for (let i = 0; i < 9; i += 1)
    f.ball(-0.32 + (i % 5) * 0.16, 0.93, i < 5 ? -0.08 : 0.08, 0.085, C.corn);
  f.box('glass', 0, 0.93, 0.25, 0.86, 0.5, 0.02);
  for (const u of [-0.43, 0.43])
    for (const v of [-0.24, 0.24]) f.box('brass', u, 0.94, v, 0.03, 0.54, 0.03);
  for (let i = 0; i < 6; i += 1)
    f.box('goods', -0.4 + i * 0.16, 1.27, 0, 0.16, 0.12, 0.62, i % 2 === 0 ? C.red : C.cream);
  f.box('goods', 0, 1.38, 0, 0.6, 0.1, 0.4, C.red, 0.04);
  f.box('goodsGlow', 0, 0.48, 0.255, 0.5, 0.16, 0.01, C.cream);
  for (const u of [-0.47, 0.47]) f.box('goods', u, 0.22, 0, 0.04, 0.42, 0.42, C.ink, 0.02);
  for (const [u, v] of DROPPED) f.ball(u, 0.03, v, 0.035, C.corn);
  f.pool(1.2, [0.42, 0.32, 0.17]);
}

/** The claw machine: a lit box with one thing in it. */
function claw(f: Frame): void {
  f.box('goods', 0, 0.3, 0, 0.78, 0.6, 0.56, C.blueDark, 0.03);
  f.box('goodsGlow', 0, 0.3, 0.285, 0.5, 0.18, 0.01, C.yellow);
  f.box('goods', 0, 0.61, 0.2, 0.72, 0.04, 0.24, C.ink, 0.015);
  f.post('goods', -0.16, 0.63, 0.22, 0.015, 0.09, C.ink);
  f.ball(-0.16, 0.74, 0.22, 0.035, C.red);
  f.post('goodsGlow', 0.14, 0.63, 0.22, 0.04, 0.02, C.red);
  f.box('goodsGlow', 0, 0.98, -0.26, 0.7, 0.7, 0.01, [0.24, 0.42, 0.62]);
  f.box('glass', 0, 0.98, 0.26, 0.72, 0.7, 0.015);
  for (const u of [-0.375, 0.375])
    for (const v of [-0.26, 0.26]) f.box('steel', u, 0.98, v, 0.03, 0.72, 0.03);
  /* The claw, down over the prize, which is another. */
  f.post('steel', 0.05, 1.12, 0, 0.012, 0.22);
  for (const u of [-0.02, 0.12]) f.box('steel', u, 1.06, 0, 0.02, 0.13, 0.03);
  f.box('goods', 0.05, 0.68, 0, 0.16, 0.1, 0.12, C.yellow, 0.02);
  for (const u of [-0.01, 0.11]) f.box('goods', u, 0.78, 0, 0.025, 0.12, 0.03, C.yellow);
  f.box('goods', 0, 1.45, 0, 0.8, 0.26, 0.58, C.red, 0.04);
  f.box('goodsGlow', 0, 1.45, 0.295, 0.62, 0.14, 0.01, C.corn);
  f.pool(1.1, [0.2, 0.28, 0.36]);
}

/** A slatted oak seat with a back and an iron frame, at a raccoon's height. */
function seat(f: Frame): void {
  const y = MALL_CUT.seat;
  const { width } = HALL_PIECE_SIZE.seat;
  for (const v of [-0.12, 0.02, 0.16])
    f.box('goods', 0, y - 0.025, v, width, 0.05, 0.12, C.oak, 0.015);
  for (const h of [0.16, 0.31]) f.box('goods', 0, y + h, -0.25, width, 0.11, 0.04, C.oak, 0.015);
  for (const u of [-width / 2 + 0.14, width / 2 - 0.14]) {
    f.box('darkMetal', u, (y - 0.05) / 2, 0.16, 0.06, y - 0.05, 0.05);
    f.box('darkMetal', u, (y + 0.36) / 2, -0.22, 0.06, y + 0.36, 0.05);
    f.box('darkMetal', u, y + 0.16, 0, 0.05, 0.04, 0.44);
  }
  /* Somebody's shopping, left while they are only a minute. */
  f.box('goods', width / 2 - 0.42, y + 0.13, 0.02, 0.22, 0.26, 0.14, C.cream, 0.01);
  f.box('goods', width / 2 - 0.42, y + 0.16, 0.095, 0.12, 0.08, 0.005, C.red);
}

const BUILD: Readonly<Record<HallPieceKind, (f: Frame) => void>> = {
  ride,
  scrubber,
  popcorn,
  claw,
  seat,
};

export function buildHallPieces(b: Builder, level: MallLevelId): void {
  for (const piece of HALL_PIECES)
    if (piece.level === level) BUILD[piece.kind](new Frame(b, piece, mallLevelY(level)));
}
