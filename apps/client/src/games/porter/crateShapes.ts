/**
 * The crates and what is in them, as geometry built once.
 *
 * The box is one shape for every load; the goods are one coloured shape a
 * load, so every crate on screen is an instance and the whole bay's stock is
 * a handful of draws.
 */

import {
  BoxGeometry,
  BufferAttribute,
  Color,
  CylinderGeometry,
  SphereGeometry,
  type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PorterLoad } from '@roomate/content';
import { facedBox } from '../kit/index.ts';

export type CrateLoad = Exclude<PorterLoad, 'duck'>;
export const CRATE_LOADS: readonly CrateLoad[] = ['apples', 'lemons', 'bread', 'eggs', 'bricks'];

export const CRATE = { width: 0.62, depth: 0.44, height: 0.22 } as const;

/** A steady scatter, 0 to 1: the same crate every time it is built. */
function scatter(n: number): number {
  const s = Math.imul(n + 11, 0x9e3779b1) >>> 0;
  return ((s ^ (s >>> 15)) % 1000) / 1000;
}

function painted(geometry: BufferGeometry, colour: string, shade = 1): BufferGeometry {
  const flat = geometry.index === null ? geometry : geometry.toNonIndexed();
  const count = flat.getAttribute('position').count;
  const c = new Color(colour).multiplyScalar(shade);
  const data = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) data.set([c.r, c.g, c.b], i * 3);
  flat.setAttribute('color', new BufferAttribute(data, 3));
  return flat;
}

function merged(parts: readonly BufferGeometry[]): BufferGeometry {
  const whole = mergeGeometries([...parts]);
  for (const part of parts) part.dispose();
  return whole;
}

/** A slatted crate, foot at zero: planks worn on their outer face, posts in the corners. */
export function crateGeometry(): BufferGeometry {
  const { width: w, depth: d, height: h } = CRATE;
  const parts: BufferGeometry[] = [];
  const plank = (
    size: readonly [number, number, number],
    at: readonly [number, number, number],
    n: number,
    /** Which way its worn face looks, radians; the floor and the posts are plain. */
    out?: number,
  ): void => {
    const g =
      out === undefined
        ? new BoxGeometry(size[0], size[1], size[2]).toNonIndexed()
        : facedBox(size[0], size[1], size[2], 0.006);
    if (out !== undefined) g.rotateY(out);
    g.translate(at[0], at[1], at[2]);
    parts.push(painted(g, '#ffffff', 0.78 + 0.26 * scatter(n)));
  };
  for (let i = 0; i < 4; i += 1) {
    plank([w - 0.02, 0.016, 0.095], [0, 0.012, -d / 2 + 0.06 + (i * (d - 0.12)) / 3], i);
  }
  for (const side of [-1, 1] as const) {
    for (let row = 0; row < 2; row += 1) {
      const y = 0.062 + row * 0.102;
      plank(
        [w, 0.084, 0.018],
        [0, y, side * (d / 2 - 0.009)],
        10 + row + side * 3,
        side === 1 ? 0 : Math.PI,
      );
      plank(
        [d - 0.04, 0.084, 0.018],
        [side * (w / 2 - 0.011), y, 0],
        20 + row + side * 3,
        (side * Math.PI) / 2,
      );
    }
    for (const back of [-1, 1] as const) {
      plank(
        [0.034, h - 0.004, 0.034],
        [side * (w / 2 - 0.036), h / 2, back * (d / 2 - 0.036)],
        30 + side + back * 2,
      );
    }
  }
  return merged(parts);
}

function rows(
  across: number,
  back: number,
  make: (x: number, z: number, n: number) => BufferGeometry[],
): BufferGeometry {
  const w = CRATE.width - 0.1;
  const d = CRATE.depth - 0.1;
  const parts: BufferGeometry[] = [];
  let n = 0;
  for (let i = 0; i < across; i += 1) {
    for (let j = 0; j < back; j += 1) {
      n += 1;
      const x = across === 1 ? 0 : -w / 2 + (w * i) / (across - 1);
      const z = back === 1 ? 0 : -d / 2 + (d * j) / (back - 1);
      parts.push(...make(x, z, n));
    }
  }
  return merged(parts);
}

/** The goods in a crate, sat in its box with the tops showing. */
export function goodsGeometry(load: CrateLoad): BufferGeometry {
  switch (load) {
    case 'apples':
      return rows(5, 4, (x, z, n) => {
        const fruit = new SphereGeometry(0.056, 8, 6);
        fruit.scale(1, 0.92, 1);
        const y = 0.172 + 0.03 * scatter(n);
        fruit.translate(x * 0.94, y, z * 0.94);
        const stalk = new CylinderGeometry(0.004, 0.005, 0.03, 3);
        stalk.translate(x * 0.94, y + 0.06, z * 0.94);
        const red = scatter(n + 7) > 0.3;
        return [
          painted(fruit, red ? '#c4291f' : '#7fae2e', 0.85 + 0.3 * scatter(n + 3)),
          painted(stalk, '#4b3220'),
        ];
      });
    case 'lemons':
      return rows(4, 3, (x, z, n) => {
        const fruit = new SphereGeometry(0.056, 8, 6);
        fruit.scale(1.32, 0.96, 0.96);
        fruit.rotateY(scatter(n) * 3);
        fruit.translate(x * 0.92, 0.176 + 0.03 * scatter(n + 4), z * 0.92);
        return [painted(fruit, '#f0b913', 0.88 + 0.2 * scatter(n + 9))];
      });
    case 'bread':
      return rows(4, 1, (x, _z, n) => {
        const loaf = new SphereGeometry(0.07, 12, 8);
        loaf.scale(0.95, 0.78, 2.5);
        loaf.rotateY((scatter(n) - 0.5) * 0.25);
        loaf.translate(x * 0.88, 0.17 + 0.02 * scatter(n), 0);
        const cuts = [-0.09, -0.03, 0.03, 0.09].map((z) => {
          const cut = new BoxGeometry(0.075, 0.008, 0.014);
          cut.rotateY(0.6);
          cut.translate(x * 0.88, 0.222 + 0.02 * scatter(n) - Math.abs(z) * 0.09, z);
          return painted(cut, '#f2d6a0');
        });
        return [painted(loaf, '#b8702c', 0.88 + 0.24 * scatter(n + 2)), ...cuts];
      });
    case 'eggs':
      return rows(6, 4, (x, z, n) => {
        const cup = new CylinderGeometry(0.044, 0.03, 0.05, 6, 1, true);
        cup.translate(x, 0.132, z);
        const egg = new SphereGeometry(0.034, 7, 5);
        egg.scale(1, 1.28, 1);
        egg.translate(x, 0.172, z);
        return [
          painted(cup, '#8f99a3'),
          painted(egg, scatter(n) > 0.5 ? '#f3e2cc' : '#dfb48c', 0.96 + 0.06 * scatter(n + 1)),
        ];
      });
    case 'bricks':
      return rows(3, 3, (x, z, n) => {
        const low = new RoundedBoxGeometry(0.17, 0.07, 0.1, 1, 0.008);
        low.translate(x * 0.82, 0.11, z * 0.86);
        const top = new RoundedBoxGeometry(0.17, 0.07, 0.1, 1, 0.008);
        top.rotateY((scatter(n) - 0.5) * 0.16);
        top.translate(x * 0.82, 0.188, z * 0.86);
        return [
          painted(low, '#8f3a26', 0.8),
          painted(top, '#b14a30', 0.82 + 0.34 * scatter(n + 5)),
        ];
      });
  }
}

/** One loose piece of a load, for when it is all over the floor. */
export const SPILL: Readonly<
  Record<CrateLoad, { readonly colour: string; readonly size: number; readonly rolls: boolean }>
> = {
  apples: { colour: '#c4291f', size: 0.056, rolls: true },
  lemons: { colour: '#f0b913', size: 0.056, rolls: true },
  bread: { colour: '#b8702c', size: 0.08, rolls: false },
  eggs: { colour: '#f6c22f', size: 0.05, rolls: false },
  bricks: { colour: '#b14a30', size: 0.06, rolls: false },
};
