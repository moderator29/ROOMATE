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
import { DINING_FRONTAGE, FRONTAGE } from '@roomate/content';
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

function crates(p: Parts, pick: number, winter: boolean): void {
  const c = FRONTAGE.crates;
  const stacks = 2 + Math.floor(pick * 2);
  for (let i = 0; i < stacks; i += 1) {
    const x = (i - (stacks - 1) / 2) * (c.sizeM + 0.04);
    const high = 1 + ((Math.floor(pick * 97) >> i) & 1);
    for (let k = 0; k < high; k += 1) {
      const y = k * c.heightM;
      p.box(
        pickFrom(c.colours, (pick * 7 + i * 0.37) % 1),
        [x, y + c.heightM / 2, 0],
        [c.sizeM, c.heightM, c.sizeM * 0.8],
      );
    }
    const top = high * c.heightM;
    if (winter && i % 2 === 0)
      p.box(SNOW, [x, top + 0.02, 0], [c.sizeM * 0.92, 0.04, c.sizeM * 0.72]);
    else
      p.box(
        pickFrom(c.fruit, (pick * 13 + i * 0.29) % 1),
        [x, top - 0.03, 0],
        [c.sizeM * 0.86, 0.08, c.sizeM * 0.68],
      );
  }
}

function planters(p: Parts, winter: boolean): void {
  const c = FRONTAGE.planters;
  for (const side of [-0.55, 0.55]) {
    p.put(new CylinderGeometry(c.potR, c.potR * 0.8, c.potH, 10), c.pot, [side, c.potH / 2, 0]);
    p.put(new IcosahedronGeometry(c.shrubR, 1), c.leaf, [side, c.potH + c.shrubR * 0.8, 0]);
    if (winter)
      p.put(new IcosahedronGeometry(c.shrubR * 0.72, 1), SNOW, [
        side,
        c.potH + c.shrubR * 1.25,
        0.02,
      ]);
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

function bike(p: Parts, pick: number, winter: boolean): void {
  const r = FRONTAGE.bikes.wheelR;
  const frame = pickFrom(FRONTAGE.bikes.frame, pick);
  const wheel = (z: number): void => {
    p.put(new TorusGeometry(r, 0.022, 6, 18), '#1d1f22', [0, r, z], [0, Math.PI / 2, 0]);
    p.put(new CylinderGeometry(0.02, 0.02, 0.06, 6), STEEL, [0, r, z], [0, 0, Math.PI / 2]);
  };
  wheel(-0.5);
  wheel(0.5);
  const tube = (a: Vec3, b: Vec3, rad = 0.018): void => {
    const from = new Vector3(...a);
    const to = new Vector3(...b);
    const length = from.distanceTo(to);
    const g = new CylinderGeometry(rad, rad, length, 6);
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

/**
 * A terrace table laid for two (`DINING_FRONTAGE`): a plate of food at each
 * place, a glass beside it, a candle jar between, and on some a bottle.
 * Sized a little over life so it reads from across the street.
 */
function tableware(p: Parts, pick: number, winter: boolean): void {
  const d = DINING_FRONTAGE;
  const top = d.tableTopM;
  for (const [s, salt] of [
    [-1, 0.31],
    [1, 0.67],
  ] as const) {
    const x = s * 0.15;
    p.put(new CylinderGeometry(0.105, 0.085, 0.018, 16), d.plate, [x, top + 0.009, 0.02]);
    const food = pickFrom(d.food, (pick * 7 + salt) % 1);
    p.put(new IcosahedronGeometry(0.06, 1).scale(1, 0.45, 1), food, [x, top + 0.03, 0.02]);
    const glassAt: Vec3 = [x + s * 0.02, top + 0.06, -0.13];
    p.put(new CylinderGeometry(0.032, 0.026, 0.12, 10), d.glass, glassAt);
    if ((pick + salt) % 1 > 0.45)
      p.put(new CylinderGeometry(0.028, 0.024, 0.06, 10), d.wine, [
        glassAt[0],
        top + 0.035,
        glassAt[2],
      ]);
  }
  /* The candle jar, lit, and a bottle on every other table. */
  p.put(
    new CylinderGeometry(0.035, 0.035, 0.07, 10),
    d.candle,
    [0, top + 0.035, 0.11],
    [0, 0, 0],
    true,
  );
  if (pick > 0.5) {
    p.post('#2f4a32', [0, top, -0.04], 0.035, 0.2, 10);
    p.post('#2f4a32', [0, top + 0.2, -0.04], 0.014, 0.09, 8);
  }
  if (winter) p.put(new CylinderGeometry(0.05, 0.05, 0.004, 10), SNOW, [0.2, top + 0.002, 0.2]);
}

/**
 * The festoon along the terrace's front edge: a pole at each end, a wire
 * between them sagging a little, and warm bulbs hung along it.
 */
function festoon(p: Parts, span: number): void {
  const d = DINING_FRONTAGE;
  const ends = span / 2;
  for (const s of [-1, 1]) p.post(d.wire, [s * ends, 0, 0], 0.025, d.festoonY + 0.15);
  const bulbs = Math.max(2, Math.round(span / d.bulbM));
  const sag = (t: number): number => d.festoonY + 0.12 - 0.22 * (1 - (2 * t - 1) ** 2);
  for (let k = 0; k < bulbs; k += 1) {
    const t0 = k / bulbs;
    const t1 = (k + 1) / bulbs;
    const a: Vec3 = [-ends + t0 * span, sag(t0), 0];
    const b: Vec3 = [-ends + t1 * span, sag(t1), 0];
    const run = Math.hypot(b[0] - a[0], b[1] - a[1]);
    p.put(
      new CylinderGeometry(0.006, 0.006, run, 4),
      d.wire,
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0],
      [0, 0, Math.PI / 2 + Math.atan2(b[1] - a[1], b[0] - a[0])],
    );
    const t = (k + 0.5) / bulbs;
    p.put(
      new IcosahedronGeometry(0.045, 1),
      d.bulb,
      [-ends + t * span, sag(t) - 0.07, 0],
      [0, 0, 0],
      true,
    );
  }
}

/** The whole street's built pieces, merged: one mesh for the solid, one for the glow. */
export function frontageGeometry(
  built: readonly BuiltPlace[],
  surfaceY: number,
  winter: boolean,
): { readonly solid: BufferGeometry | null; readonly glow: BufferGeometry | null } {
  const solid: BufferGeometry[] = [];
  const glow: BufferGeometry[] = [];
  const place = new Matrix4();
  for (const b of built) {
    const p = new Parts();
    if (b.kind === 'parasol') parasol(p, b.pick, winter);
    else if (b.kind === 'heater') heater(p, winter);
    else if (b.kind === 'crates') crates(p, b.pick, winter);
    else if (b.kind === 'planters') planters(p, winter);
    else if (b.kind === 'lockers') lockers(p, winter);
    else if (b.kind === 'tableware') tableware(p, b.pick, winter);
    else if (b.kind === 'festoon') festoon(p, b.span ?? 4);
    else bike(p, b.pick, winter);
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
  const merge = (list: BufferGeometry[]): BufferGeometry | null => {
    if (list.length === 0) return null;
    const merged = mergeGeometries(list);
    for (const g of list) g.dispose();
    merged.computeBoundingSphere();
    return merged;
  };
  return { solid: merge(solid), glow: merge(glow) };
}
