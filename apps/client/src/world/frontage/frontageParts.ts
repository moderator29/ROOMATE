/**
 * The frontage's own-built pieces as geometry (`plan.ts` says where): café
 * parasols with snow on the canopy, patio heaters, stacked crates of fruit,
 * clipped evergreens in pots, banks of parcel lockers and bikes leant on the
 * hoops. Every piece carries its colour in its vertices, so the whole street
 * of them is one merged mesh in one material, plus a second for what glows
 * (the heaters' mantles and the lockers' screens).
 */

import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  TorusGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FRONTAGE } from '@roomate/content';
import type { LevelTile } from '../../render/levelTiles.ts';
import { cart } from './cart.ts';
import type { BuiltPlace } from './plan.ts';

const SNOW = '#eef2f6';
const METAL = '#3a3f44';
const STEEL = '#8c9298';

type Vec3 = readonly [number, number, number];

/** One piece's parts, in its own frame: x along the front, z out to the road, y up. Shared with the Deep End's front. */
export class Parts {
  readonly solid: BufferGeometry[] = [];
  readonly glow: BufferGeometry[] = [];

  put(g: BufferGeometry, colour: string, at: Vec3, turn: Vec3 = [0, 0, 0], glow = false): this {
    const flat = g.index === null ? g : g.toNonIndexed();
    if (flat !== g) g.dispose();
    flat.deleteAttribute('uv');
    const c = new Color(colour);
    const count = flat.getAttribute('position').count;
    const rgb = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) rgb.set([c.r, c.g, c.b], i * 3);
    flat.setAttribute('color', new Float32BufferAttribute(rgb, 3));
    flat.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]);
    flat.translate(at[0], at[1], at[2]);
    (glow ? this.glow : this.solid).push(flat);
    return this;
  }

  box(colour: string, at: Vec3, size: Vec3, glow = false): this {
    return this.put(new BoxGeometry(size[0], size[1], size[2]), colour, at, [0, 0, 0], glow);
  }

  /** An upright cylinder standing on `base`. */
  post(colour: string, base: Vec3, r: number, h: number, sides = 8): this {
    return this.put(new CylinderGeometry(r, r, h, sides), colour, [
      base[0],
      base[1] + h / 2,
      base[2],
    ]);
  }
}

function pickFrom<T>(list: readonly T[], pick: number): T {
  const item = list[Math.min(list.length - 1, Math.floor(pick * list.length))];
  /* Safe: the index is clamped inside a list the content file gives at least one entry. */
  return item as T;
}

function parasol(p: Parts, pick: number, winter: boolean): void {
  const t = FRONTAGE.terrace;
  p.post(METAL, [0, 0, 0], 0.025, t.parasolH);
  p.post(METAL, [0, 0, 0], 0.22, 0.05, 12);
  p.put(new ConeGeometry(t.parasolR, 0.42, 8, 1, true), pickFrom(t.parasol, pick), [
    0,
    t.parasolH,
    0,
  ]);
  p.put(new ConeGeometry(t.parasolR, 0.02, 8), pickFrom(t.parasol, pick), [0, t.parasolH - 0.2, 0]);
  if (winter) p.put(new ConeGeometry(t.parasolR * 0.86, 0.34, 8), SNOW, [0, t.parasolH + 0.07, 0]);
}

function heater(p: Parts, winter: boolean): void {
  const h = FRONTAGE.terrace.heaterH;
  p.post(STEEL, [0, 0, 0], 0.2, 0.06, 12);
  p.post(STEEL, [0, 0.06, 0], 0.035, h - 0.3);
  p.put(
    new CylinderGeometry(0.07, 0.07, 0.3, 10),
    FRONTAGE.terrace.heaterGlow,
    [0, h - 0.27, 0],
    [0, 0, 0],
    true,
  );
  p.put(new ConeGeometry(0.36, 0.2, 12, 1, true), STEEL, [0, h - 0.04, 0], [Math.PI, 0, 0]);
  if (winter) p.put(new CylinderGeometry(0.3, 0.34, 0.05, 12), SNOW, [0, h + 0.07, 0]);
}

/** A slatted wooden crate, open at the top, its foot at `y`. */
function crate(
  p: Parts,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  wood: string,
  fine: boolean,
): void {
  const d = w * 0.8;
  if (!fine) {
    p.box(wood, [x, y + h / 2, z], [w, h, d]);
    return;
  }
  p.box('#5d4630', [x, y + 0.015, z], [w - 0.02, 0.03, d - 0.02]);
  const slats = 3;
  const sh = h / slats;
  for (let k = 0; k < slats; k += 1) {
    const sy = y + (k + 0.5) * sh;
    p.box(wood, [x, sy, z + d / 2 - 0.01], [w, sh - 0.02, 0.02]);
    p.box(wood, [x, sy, z - d / 2 + 0.01], [w, sh - 0.02, 0.02]);
    p.box(wood, [x + w / 2 - 0.01, sy, z], [0.02, sh - 0.02, d]);
    p.box(wood, [x - w / 2 + 0.01, sy, z], [0.02, sh - 0.02, d]);
  }
  for (const [sx, sz] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ] as const)
    p.box(wood, [x + sx * (w / 2 - 0.03), y + h / 2, z + sz * (d / 2 - 0.03)], [0.035, h, 0.035]);
}

function crates(p: Parts, pick: number, winter: boolean, fine: boolean): void {
  const c = FRONTAGE.crates;
  const stacks = 2 + Math.floor(pick * 2);
  for (let i = 0; i < stacks; i += 1) {
    const x = (i - (stacks - 1) / 2) * (c.sizeM + 0.04);
    const high = 1 + ((Math.floor(pick * 97) >> i) & 1);
    const wood = pickFrom(c.colours, (pick * 7 + i * 0.37) % 1);
    for (let k = 0; k < high; k += 1)
      crate(p, x, k * c.heightM, 0, c.sizeM, c.heightM - 0.01, wood, fine);
    const top = high * c.heightM;
    /* Heaped with one fruit, no two the same shade; snow caught between them. */
    const fruit = new Color(pickFrom(c.fruit, (pick * 13 + i * 0.29) % 1));
    const across = 4;
    const deep = 3;
    for (let k = 0; k < across * deep; k += 1) {
      const u = (k % across) - (across - 1) / 2 + (Math.floor(k / across) % 2) * 0.24 - 0.12;
      const v = Math.floor(k / across) - (deep - 1) / 2;
      const tone = 0.84 + ((k * 7 + i * 3) % 5) * 0.07;
      p.put(
        new IcosahedronGeometry(0.058, fine ? 1 : 0),
        `#${fruit.clone().multiplyScalar(tone).getHexString()}`,
        [x + u * 0.095, top - 0.015 + (k % 3) * 0.012, v * 0.095],
      );
      if (winter && fine && k % 5 === 2)
        p.put(new IcosahedronGeometry(0.036, 0), SNOW, [x + u * 0.095, top + 0.035, v * 0.095]);
    }
  }
}

function planters(p: Parts, winter: boolean, fine: boolean): void {
  const c = FRONTAGE.planters;
  for (const side of [-0.55, 0.55]) {
    p.put(new CylinderGeometry(c.potR, c.potR * 0.78, c.potH, 14), c.pot, [side, c.potH / 2, 0]);
    p.put(new CylinderGeometry(c.potR * 1.1, c.potR * 1.1, 0.06, 14), c.pot, [
      side,
      c.potH - 0.03,
      0,
    ]);
    p.put(new CylinderGeometry(c.potR * 0.92, c.potR * 0.92, 0.02, 12), '#3b2c21', [
      side,
      c.potH + 0.005,
      0,
    ]);
    /* A clipped bush: close to, sprigs standing out of a dark heart; far off, a few tufts. */
    const leaf = new Color(c.leaf);
    const middle = c.potH + c.shrubR * 0.86;
    const shade = (k: number): string =>
      `#${leaf
        .clone()
        .multiplyScalar(0.72 + ((k * 5) % 7) * 0.1)
        .getHexString()}`;
    if (fine) p.put(new IcosahedronGeometry(c.shrubR * 0.8, 1), shade(0), [side, middle, 0]);
    const sprigs = fine ? 150 : 9;
    for (let k = 0; k < sprigs; k += 1) {
      const y = 1 - ((k + 0.5) / sprigs) * 1.75;
      const ring = Math.sqrt(Math.max(0, 1 - y * y));
      const turn = k * 2.39996;
      const reach = c.shrubR * 0.74;
      const at: Vec3 = [
        side + Math.cos(turn) * ring * reach,
        middle + y * reach,
        Math.sin(turn) * ring * reach,
      ];
      if (fine) {
        const long = c.shrubR * 0.42;
        const sprig = new ConeGeometry(0.032, long, 4, 1, true).translate(0, long / 2, 0);
        sprig.applyQuaternion(
          new Quaternion().setFromUnitVectors(
            new Vector3(0, 1, 0),
            new Vector3(Math.cos(turn) * ring, y + 0.35, Math.sin(turn) * ring).normalize(),
          ),
        );
        p.put(sprig, shade(k), at);
      } else p.put(new IcosahedronGeometry(c.shrubR * 0.52, 0), shade(k), at, [turn, k, 0]);
      if (winter && y > 0.3 && (fine ? k % 3 === 0 : true))
        p.put(new IcosahedronGeometry(c.shrubR * (fine ? 0.13 : 0.3), 0), SNOW, [
          at[0],
          at[1] + c.shrubR * 0.2,
          at[2],
        ]);
    }
  }
}

function lockers(p: Parts, winter: boolean): void {
  const c = FRONTAGE.lockers;
  const w = c.columns * c.cellM;
  const h = c.rows * c.cellM + 0.2;
  p.box(c.body, [0, h / 2, 0], [w + 0.08, h, c.depthM]);
  for (let col = 0; col < c.columns; col += 1) {
    for (let row = 0; row < c.rows; row += 1) {
      const x = (col - (c.columns - 1) / 2) * c.cellM;
      const y = 0.2 + (row + 0.5) * c.cellM;
      if (col === 1 && row === 2) {
        p.box(c.screen, [x, y, c.depthM / 2 + 0.012], [c.cellM * 0.7, c.cellM * 0.5, 0.02], true);
        continue;
      }
      p.box(c.door, [x, y, c.depthM / 2 + 0.01], [c.cellM - 0.03, c.cellM - 0.03, 0.02]);
    }
  }
  if (winter) p.box(SNOW, [0, h + 0.04, 0], [w + 0.06, 0.08, c.depthM * 0.9]);
}

function bike(p: Parts, pick: number, winter: boolean, fine: boolean): void {
  const r = FRONTAGE.bikes.wheelR;
  const frame = pickFrom(FRONTAGE.bikes.frame, pick);
  const wheel = (z: number): void => {
    p.put(
      new TorusGeometry(r, 0.022, fine ? 6 : 3, fine ? 18 : 10),
      '#1d1f22',
      [0, r, z],
      [0, Math.PI / 2, 0],
    );
    p.put(new CylinderGeometry(0.02, 0.02, 0.06, 6), STEEL, [0, r, z], [0, 0, Math.PI / 2]);
  };
  wheel(-0.5);
  wheel(0.5);
  const tube = (a: Vec3, b: Vec3, rad = 0.018): void => {
    const from = new Vector3(...a);
    const to = new Vector3(...b);
    const length = from.distanceTo(to);
    const g = new CylinderGeometry(rad, rad, length, fine ? 6 : 3);
    const q = new Quaternion().setFromUnitVectors(
      new Vector3(0, 1, 0),
      to.clone().sub(from).normalize(),
    );
    g.applyMatrix4(new Matrix4().makeRotationFromQuaternion(q));
    const mid = from.add(to).multiplyScalar(0.5);
    p.put(g, frame, [mid.x, mid.y, mid.z]);
  };
  const crank: Vec3 = [0, r, -0.02];
  const seat: Vec3 = [0, r + 0.5, -0.16];
  const head: Vec3 = [0, r + 0.48, 0.36];
  tube([0, r, -0.5], crank);
  tube(crank, seat);
  tube(seat, head);
  tube(crank, head, 0.022);
  tube([0, r, -0.5], seat);
  tube(head, [0, r, 0.5]);
  tube(head, [0, r + 0.64, 0.32], 0.016);
  p.put(
    new CylinderGeometry(0.014, 0.014, 0.46, 6),
    '#1d1f22',
    [0, r + 0.64, 0.32],
    [0, 0, Math.PI / 2],
  );
  p.box('#1d1f22', [0, r + 0.55, -0.18], [0.1, 0.04, 0.22]);
  if (winter && pick > 0.4) p.box(SNOW, [0, r + 0.585, -0.18], [0.09, 0.035, 0.2]);
}

/** Pieces are gathered in squares this far across (`render/levelTiles.ts`). */
const LEVEL_TILE_M = 12;

/** The street's built pieces, merged by the square they stand in, as built and plain. */
export function frontageGeometry(
  built: readonly BuiltPlace[],
  surfaceY: number,
  winter: boolean,
): { readonly solid: readonly LevelTile[]; readonly glow: BufferGeometry | null } {
  const squares = new Map<string, BuiltPlace[]>();
  for (const b of built) {
    const key = `${String(Math.floor(b.x / LEVEL_TILE_M))}:${String(Math.floor(b.z / LEVEL_TILE_M))}`;
    squares.set(key, [...(squares.get(key) ?? []), b]);
  }
  const glow: BufferGeometry[] = [];
  const solid = [...squares.values()].map((places): LevelTile => {
    const near = placed(places, surfaceY, winter, true);
    const far = placed(places, surfaceY, winter, false);
    glow.push(...near.glow);
    for (const g of far.glow) g.dispose();
    return { near: merge(near.solid), far: merge(far.solid) };
  });
  return { solid, glow: glow.length === 0 ? null : merge(glow) };
}

function placed(
  places: readonly BuiltPlace[],
  surfaceY: number,
  winter: boolean,
  fine: boolean,
): { readonly solid: BufferGeometry[]; readonly glow: BufferGeometry[] } {
  const solid: BufferGeometry[] = [];
  const glow: BufferGeometry[] = [];
  const place = new Matrix4();
  for (const b of places) {
    const p = new Parts();
    if (b.kind === 'parasol') parasol(p, b.pick, winter);
    else if (b.kind === 'heater') heater(p, winter);
    else if (b.kind === 'crates') crates(p, b.pick, winter, fine);
    else if (b.kind === 'planters') planters(p, winter, fine);
    else if (b.kind === 'lockers') lockers(p, winter);
    else if (b.cart !== undefined) cart(p, b.cart, winter, fine);
    else bike(p, b.pick, winter, fine);
    /* A bike leans a little on its hoop; everything else stands upright. */
    const lean =
      b.kind === 'bike' ? new Matrix4().makeRotationZ((b.pick - 0.5) * 0.12) : new Matrix4();
    place
      .makeRotationY(b.facing)
      .premultiply(new Matrix4().makeTranslation(b.x, surfaceY, b.z))
      .multiply(lean);
    for (const g of p.solid) solid.push(g.applyMatrix4(place));
    for (const g of p.glow) glow.push(g.applyMatrix4(place));
  }
  return { solid, glow };
}

/** One geometry of many, with an index for the batch it goes into. */
function merge(list: readonly BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries([...list]);
  for (const g of list) g.dispose();
  merged.setIndex([...Array(merged.getAttribute('position').count).keys()]);
  merged.computeBoundingSphere();
  return merged;
}
