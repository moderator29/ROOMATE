/**
 * The fit-out kit: placing pieces inside a shop unit by its own coordinates
 * (`u` along the front, `d` in from the glass), leaving marks for the people
 * who work and shop there, and the pieces every shop is built from: shelving
 * with goods, rails of garments, folded-stack tables, window figures, the
 * sales counter with its till, lit back boards and cafe tables.
 *
 * The fits themselves are `shopFit.ts` (the everyday categories) and
 * `shopFitSpecial.ts` (the specialists and the anchors).
 */
import { Color } from 'three';
import { CAFE_SET_MADE, MALL_CUT, type Brand, type UnitContract } from '@roomate/content';
import type { MallBuilder } from './mallGeometry.ts';
import type { MallMaterialKey } from './mallMaterials.ts';

export type Builder = MallBuilder<MallMaterialKey>;
export type Rgb = readonly [number, number, number];
/** A cell of a texture atlas: `[u0, v0, u1, v1]`. */
export type UvRect = readonly [number, number, number, number];

export function rgb(hex: string): Rgb {
  const colour = new Color(hex);
  return [colour.r, colour.g, colour.b];
}

/** Neutrals that sit between a brand's own colours on a rail or a shelf. */
const NEUTRALS: readonly Rgb[] = [
  '#2b2b2d',
  '#e8e2d6',
  '#8c7b6a',
  '#4a5a6a',
  '#b9aa95',
  '#f4f1ea',
].map(rgb);

/** What a spot in a shop is for: who the crowd puts there (`people/shopPeople.ts`). */
export type FitMarkKind = 'till' | 'staff' | 'cook' | 'browse' | 'queue' | 'seat';

/**
 * A spot a fit leaves for a person, unit-local like `put`: `(du, dd)` is the
 * way they face, except for `queue`, where it is the way the line grows
 * from the customer being served, who faces `(faceU, faceD)`.
 */
export interface FitMark {
  readonly kind: FitMarkKind;
  readonly u: number;
  readonly d: number;
  readonly du: number;
  readonly dd: number;
  /** For a seat: the seat's height. */
  readonly seatY?: number;
  /** For a queue: the way the customer being served faces. */
  readonly faceU?: number;
  readonly faceD?: number;
}

/**
 * A real model from the approved gallery, unit-local like `put`: it stands at
 * `(u, d)`, `y` above the floor, with its front (+z in the file) turned the
 * way `(du, dd)` points. Drawn instanced by `MallDressing.tsx`.
 */
export interface FitModel {
  readonly asset: string;
  readonly part: string;
  readonly level: 0 | 1 | 2;
  readonly u: number;
  readonly d: number;
  readonly y?: number;
  readonly du: number;
  readonly dd: number;
  readonly scale?: number;
  /** Height alone, as a share of `scale` (`MallPlacement`). */
  readonly rise?: number;
}

/** A gallery model placed in the world: what `fitModels` hands the dressing. */
export interface PlacedModel {
  readonly asset: string;
  readonly part: string;
  readonly level: 0 | 1 | 2;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly facing: number;
  readonly scale: number;
  readonly rise?: number;
}

/**
 * The floor a standing fit piece takes, in the world: what people walk round
 * (`mallUnitSpots`). Only pieces that reach down near the floor and up past
 * the ankles count; boards on the walls and tape on the floor do not.
 */
export interface FitFootprint {
  readonly x: number;
  readonly z: number;
  readonly halfX: number;
  readonly halfZ: number;
}

/** A piece counts as standing in the way when its foot is below this and its top above `STEP_OVER_M`. */
const STANDS_BELOW_M = 0.9;
const STEP_OVER_M = 0.1;
/** The floor a gallery model takes, half a side, at scale 1: chairs, tables, sofas alike. */
const MODEL_HALF_M = 0.45;

/** Unit-local placing: `u` along the front from its middle, `d` inward from the glass, `y` up from the floor. */
export interface Fitter {
  readonly w: number;
  readonly depth: number;
  readonly floor: number;
  put(
    key: MallMaterialKey,
    u: number,
    y: number,
    d: number,
    su: number,
    sy: number,
    sd: number,
    colour?: Rgb,
  ): void;
  /** A box with rounded edges, `radius` metres: a cushion, a padded back, a softened top. */
  soft(
    key: MallMaterialKey,
    u: number,
    y: number,
    d: number,
    su: number,
    sy: number,
    sd: number,
    radius: number,
    colour?: Rgb,
  ): void;
  /**
   * A printed card facing `(du, dd)`: a cell of the dining print atlas
   * (`dining/print/`), so writing and pictures are real, readable images.
   * `lit` draws it self-lit, for a menu lightbox or a neon line.
   */
  print(
    u: number,
    y: number,
    d: number,
    width: number,
    height: number,
    du: number,
    dd: number,
    rect: UvRect,
    lit?: boolean,
  ): void;
  /** A colour from the brand, cycling through its palette and the neutrals. */
  tone(index: number): Rgb;
  /** Leave a spot for a person. */
  mark(spot: FitMark): void;
  /** Stand a real model from the gallery. */
  model(piece: FitModel): void;
  /** An upright round piece standing on `y`: a table top, a stool, a shade (`top` tapers it). */
  cyl(
    key: MallMaterialKey,
    u: number,
    y: number,
    d: number,
    radius: number,
    height: number,
    colour?: Rgb,
    top?: number,
    segments?: number,
  ): void;
  /** A rounded lump centred on `y`: a lamp globe, a loaf, a scoop, a plant. */
  ball(
    key: MallMaterialKey,
    u: number,
    y: number,
    d: number,
    radius: number,
    squash?: number,
    colour?: Rgb,
  ): void;
  /** A flat printed card facing `(du, dd)` in the unit: a tile, a line of writing, a poster. Two triangles. */
  card(
    key: MallMaterialKey,
    u: number,
    y: number,
    d: number,
    width: number,
    height: number,
    du: number,
    dd: number,
    colour?: Rgb,
  ): void;
  /** A flat card lying face up at `y`: a floor tile, an inlay. Two triangles. */
  flat(
    key: MallMaterialKey,
    u: number,
    y: number,
    d: number,
    su: number,
    sd: number,
    colour?: Rgb,
  ): void;
  /** A level ring centred on `y`: a rim, a hoop, a lantern band. */
  hoop(
    key: MallMaterialKey,
    u: number,
    y: number,
    d: number,
    radius: number,
    tube: number,
    colour?: Rgb,
  ): void;
}

/**
 * A fitter over a unit's contract. Without a builder it lays nothing and
 * only collects the marks and the models: the crowd's and the dressing's way
 * of reading a fit.
 */
export function fitter(
  b: Builder | null,
  contract: UnitContract,
  brand?: Brand,
  marks?: FitMark[],
  models?: PlacedModel[],
  footprints?: FitFootprint[],
): Fitter {
  const { front, frontage, depth, floorY } = contract;
  const alongX = front.nz !== 0;
  const palette =
    brand === undefined
      ? []
      : [brand.palette.primary, brand.palette.secondary, brand.palette.accent].map(rgb);
  /** A piece that stands on the floor in the way, recorded for the people who walk round it. */
  const standing = (x: number, y: number, z: number, su: number, sy: number, sd: number): void => {
    if (footprints === undefined || y - sy / 2 >= STANDS_BELOW_M || y + sy / 2 <= STEP_OVER_M)
      return;
    const [ax, az] = alongX ? [su, sd] : [sd, su];
    footprints.push({ x, z, halfX: ax / 2, halfZ: az / 2 });
  };
  return {
    w: frontage,
    depth,
    floor: floorY,
    put(key, u, y, d, su, sy, sd, colour) {
      const x = front.x + (alongX ? u : 0) - front.nx * d;
      const z = front.z + (alongX ? 0 : u) - front.nz * d;
      standing(x, y, z, su, sy, sd);
      if (b === null) return;
      const options = colour === undefined ? {} : { colour };
      if (alongX) b.box(key, x, floorY + y, z, su, sy, sd, options);
      else b.box(key, x, floorY + y, z, sd, sy, su, options);
    },
    soft(key, u, y, d, su, sy, sd, radius, colour) {
      const x = front.x + (alongX ? u : 0) - front.nx * d;
      const z = front.z + (alongX ? 0 : u) - front.nz * d;
      standing(x, y, z, su, sy, sd);
      if (b === null) return;
      const options = colour === undefined ? {} : { colour };
      if (alongX) b.softBox(key, x, floorY + y, z, su, sy, sd, radius, options);
      else b.softBox(key, x, floorY + y, z, sd, sy, su, radius, options);
    },
    print(u, y, d, width, height, du, dd, rect, lit = false) {
      if (b === null) return;
      const x = front.x + (alongX ? u : 0) - front.nx * d;
      const z = front.z + (alongX ? 0 : u) - front.nz * d;
      const wx = (alongX ? du : 0) - front.nx * dd;
      const wz = (alongX ? 0 : du) - front.nz * dd;
      /* Always a colour, so every piece under the key carries one and they merge. */
      b.card(lit ? 'printGlow' : 'print', x, floorY + y, z, width, height, Math.atan2(wx, wz), 0, {
        colour: [1, 1, 1],
        uvRect: rect,
      });
    },
    cyl(key, u, y, d, radius, height, colour, top, segments = 16) {
      if (b === null) return;
      const x = front.x + (alongX ? u : 0) - front.nx * d;
      const z = front.z + (alongX ? 0 : u) - front.nz * d;
      b.cylinder(key, x, floorY + y, z, radius, height, segments, {
        ...(top === undefined ? {} : { radiusTop: top }),
        ...(colour === undefined ? {} : { colour }),
      });
    },
    ball(key, u, y, d, radius, squash = 1, colour) {
      if (b === null) return;
      const x = front.x + (alongX ? u : 0) - front.nx * d;
      const z = front.z + (alongX ? 0 : u) - front.nz * d;
      /* A small lump needs no more than the plain twenty faces. */
      b.blob(key, x, floorY + y, z, radius, squash, 0, colour, radius < 0.08 ? 0 : 1);
    },
    hoop(key, u, y, d, radius, tube, colour) {
      if (b === null) return;
      const x = front.x + (alongX ? u : 0) - front.nx * d;
      const z = front.z + (alongX ? 0 : u) - front.nz * d;
      b.ring(
        key,
        x,
        floorY + y,
        z,
        radius,
        tube,
        1,
        0,
        colour,
        Math.min(24, Math.max(8, Math.round(radius * 40))),
        4,
      );
    },
    card(key, u, y, d, width, height, du, dd, colour) {
      if (b === null) return;
      const x = front.x + (alongX ? u : 0) - front.nx * d;
      const z = front.z + (alongX ? 0 : u) - front.nz * d;
      const wx = (alongX ? du : 0) - front.nx * dd;
      const wz = (alongX ? 0 : du) - front.nz * dd;
      /* Painted light, shade and leaves stretch their picture over the card; every other surface tiles in metres. */
      const metric = key !== 'warmPool' && key !== 'dusk' && key !== 'leafCard';
      const options = colour === undefined ? { metric } : { colour, metric };
      b.card(key, x, floorY + y, z, width, height, Math.atan2(wx, wz), 0, options);
    },
    flat(key, u, y, d, su, sd, colour) {
      if (b === null) return;
      const x = front.x + (alongX ? u : 0) - front.nx * d;
      const z = front.z + (alongX ? 0 : u) - front.nz * d;
      /* Painted light and shade stretch their picture over the card; every other surface tiles in metres. */
      const metric = key !== 'warmPool' && key !== 'dusk';
      const options = colour === undefined ? { metric } : { colour, metric };
      if (alongX) b.card(key, x, floorY + y, z, su, sd, 0, -Math.PI / 2, options);
      else b.card(key, x, floorY + y, z, sd, su, 0, -Math.PI / 2, options);
    },
    tone(index) {
      const all = [...palette, ...NEUTRALS];
      return all[index % all.length] ?? [1, 1, 1];
    },
    mark(spot) {
      marks?.push(spot);
    },
    model(piece) {
      if (footprints !== undefined) {
        const half = MODEL_HALF_M * (piece.scale ?? 1);
        footprints.push({
          x: front.x + (alongX ? piece.u : 0) - front.nx * piece.d,
          z: front.z + (alongX ? 0 : piece.u) - front.nz * piece.d,
          halfX: half,
          halfZ: half,
        });
      }
      if (models === undefined) return;
      const wx = (alongX ? piece.du : 0) - front.nx * piece.dd;
      const wz = (alongX ? 0 : piece.du) - front.nz * piece.dd;
      models.push({
        asset: piece.asset,
        part: piece.part,
        level: piece.level,
        x: front.x + (alongX ? piece.u : 0) - front.nx * piece.d,
        y: floorY + (piece.y ?? 0),
        z: front.z + (alongX ? 0 : piece.u) - front.nz * piece.d,
        facing: Math.atan2(wx, wz),
        scale: piece.scale ?? 1,
        ...(piece.rise === undefined ? {} : { rise: piece.rise }),
      });
    },
  };
}

/** Rows of goods on a run of shelving: `rows` shelves, packed in brand and neutral colours. */
export function shelving(
  f: Fitter,
  u: number,
  d: number,
  length: number,
  alongU: boolean,
  rows: number,
  seed: number,
): void {
  const height = 0.4 + rows * 0.42;
  const deep = 0.45;
  /* A run along a side wall faces into the shop: away from the wall it stands on. */
  const into = u > 0 ? -1 : 1;
  for (const t of length > 3 ? [-length / 4, length / 4] : [0]) {
    if (alongU) f.mark({ kind: 'browse', u: u + t, d: d - deep - 0.45, du: 0, dd: 1 });
    else f.mark({ kind: 'browse', u: u + into * (deep + 0.45), d: d + t, du: -into, dd: 0 });
  }
  if (alongU) f.put('darkMetal', u, height / 2, d, length, height, 0.04);
  else f.put('darkMetal', u, height / 2, d, 0.04, height, length);
  for (let r = 0; r < rows; r += 1) {
    const y = 0.3 + r * 0.42;
    if (alongU) f.put('steel', u, y, d - deep / 2, length, 0.025, deep);
    else f.put('steel', u + (into * deep) / 2, y, d, deep, 0.025, length);
    const count = Math.floor(length / 0.22);
    for (let i = 0; i < count; i += 1) {
      const t = -length / 2 + 0.11 + i * 0.22;
      const h = 0.16 + ((i * 7 + r * 3 + seed) % 4) * 0.04;
      const colour = f.tone(i * 3 + r + seed);
      if (alongU) f.put('goods', u + t, y + h / 2 + 0.013, d - 0.22, 0.18, h, 0.26, colour);
      else f.put('goods', u + into * 0.22, y + h / 2 + 0.013, d + t, 0.26, h, 0.18, colour);
    }
  }
}

/** A rail of hanging garments, the garments in a run of colours. */
export function rail(
  f: Fitter,
  u: number,
  d: number,
  length: number,
  alongU: boolean,
  seed: number,
): void {
  const y = 1.55;
  const into = u > 0 ? -1 : 1;
  if (alongU) f.mark({ kind: 'browse', u, d: d - 0.7, du: 0, dd: 1 });
  else f.mark({ kind: 'browse', u: u + into * 0.75, d, du: -into, dd: 0 });
  if (alongU) f.put('steel', u, y, d, length, 0.03, 0.03);
  else f.put('steel', u, y, d, 0.03, 0.03, length);
  const count = Math.floor(length / 0.11);
  for (let i = 0; i < count; i += 1) {
    const t = -length / 2 + 0.06 + i * 0.11;
    const long = (i + seed) % 5 === 0 ? 1.1 : 0.85;
    const colour = f.tone(Math.floor((i + seed) / 3));
    if (alongU) f.put('goods', u + t, y - long / 2 - 0.04, d, 0.035, long, 0.46, colour);
    else f.put('goods', u, y - long / 2 - 0.04, d + t, 0.46, long, 0.035, colour);
  }
}

/** A low table with folded stacks on it. */
export function stackTable(f: Fitter, u: number, d: number, seed: number): void {
  f.mark({ kind: 'browse', u: u + 0.3, d: d - 0.85, du: 0, dd: 1 });
  f.put('timber', u, 0.76, d, 1.6, 0.05, 0.9);
  f.put('darkMetal', u, 0.37, d, 1.4, 0.74, 0.7);
  for (let i = 0; i < 6; i += 1) {
    const su = -0.55 + (i % 3) * 0.55;
    const sd = i < 3 ? -0.2 : 0.2;
    const h = 0.1 + ((i + seed) % 3) * 0.05;
    f.put('goods', u + su, 0.785 + h / 2, d + sd, 0.36, h, 0.28, f.tone(i + seed));
  }
}

/** A window figure on a plinth, dressed in the brand's colours. */
export function mannequin(f: Fitter, u: number, d: number, seed: number): void {
  f.put('stone', u, 0.08, d, 0.6, 0.16, 0.6);
  f.put('goods', u, 1.0, d, 0.36, 1.0, 0.22, f.tone(seed));
  f.put('goods', u, 1.62, d, 0.2, 0.24, 0.2, [0.92, 0.9, 0.86]);
  f.put('steel', u, 0.33, d, 0.03, 0.34, 0.03);
}

/** A sales counter with a till screen. */
export function counter(f: Fitter, u: number, d: number, length: number, brand: Brand): void {
  const till = u + length / 2 - 0.4;
  f.mark({ kind: 'till', u: till, d: d + 0.6, du: 0, dd: -1 });
  /* A queue for a counter deep in the shop runs back to the glass; near the glass, along it. */
  const along = d < 3;
  f.mark({
    kind: 'queue',
    u: till,
    d: d - 0.75,
    du: along ? (till > 0 ? -1 : 1) : 0,
    dd: along ? 0 : -1,
    faceU: 0,
    faceD: 1,
  });
  /* A pale marble top on a dark marble front, with the brand in one lit band, not a painted box. */
  f.put('marble', u, 1.0, d, length, 0.05, 0.7);
  f.put('marbleDark', u, 0.47, d, length, 0.94, 0.66);
  f.put('goods', u, 0.86, d - 0.335, length - 0.1, 0.08, 0.01, rgb(brand.palette.primary));
  f.put('darkMetal', u + length / 2 - 0.4, 1.2, d, 0.36, 0.26, 0.04);
  f.put('goodsGlow', u + length / 2 - 0.4, 1.2, d - 0.025, 0.32, 0.2, 0.01, [0.75, 0.85, 0.95]);
}

/** A wall of lit menu boards or screens across the back. */
export function backBoards(f: Fitter, count: number, brand: Brand, height = 0.75): void {
  const width = Math.min(1.3, (f.w - 1.2) / count - 0.15);
  for (let i = 0; i < count; i += 1) {
    const u = -((count - 1) * (width + 0.15)) / 2 + i * (width + 0.15);
    f.put('darkMetal', u, 2.6, f.depth - 0.18, width + 0.06, height + 0.06, 0.05);
    const colour = i % 2 === 0 ? rgb(brand.palette.primary) : rgb(brand.palette.paper);
    f.put('goodsGlow', u, 2.6, f.depth - 0.21, width, height, 0.01, colour);
  }
}

/** A cafe table with two chairs: the approved gallery set, with a seat mark on each chair. */
export function cafeTable(f: Fitter, u: number, d: number): void {
  for (const s of [-1, 1])
    f.mark({ kind: 'seat', u: u + s * 0.6, d, du: -s, dd: 0, seatY: MALL_CUT.seat });
  const set = 'ph-outdoor-table-chair-set-01';
  f.model({
    asset: set,
    part: 'outdoor_table_chair_set_01_table',
    level: 1,
    u,
    d,
    du: 0,
    dd: 1,
    rise: MALL_CUT.table / CAFE_SET_MADE.table,
  });
  for (const s of [-1, 1]) {
    /* The chair's front is its -z: turned so that -z looks at the table. */
    f.model({
      asset: set,
      part: 'outdoor_table_chair_set_01_chair_01',
      level: 1,
      u: u + s * 0.6,
      d,
      du: s,
      dd: 0,
      rise: MALL_CUT.seat / CAFE_SET_MADE.seat,
    });
  }
}

/** A fit: what stands in a unit, given the fitter, its brand and a seed for variety. */
export type Fit = (f: Fitter, brand: Brand, seed: number) => void;
