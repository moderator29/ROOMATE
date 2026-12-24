/**
 * Many copies of a few shapes as one geometry, corners shared.
 *
 * A street's furniture is a dozen shapes set down thousands of times. Copying
 * each one out corner by corner, merging them all and then looking through
 * the lot for corners that are the same (`tileGeometry.ts`) was three quarters
 * of a second of the wait for Market Row's door. Which corners a shape shares
 * does not change with where it stands: that is found once a shape, and a copy
 * is only its corners moved. The result draws what the long way round gives.
 */

import { BufferAttribute, BufferGeometry, Color, Matrix3, type Matrix4 } from 'three';
import { TILE_KEY, channelsOf, firstOfEach, packed, type Channel } from './tileGeometry.ts';

export interface Placed {
  readonly geometry: BufferGeometry;
  readonly at: Matrix4;
  /** One colour for all its corners. */
  readonly colour?: string | undefined;
}

/** A shape with its shared corners found. */
interface Shape {
  readonly corners: number;
  readonly index: Uint32Array;
  readonly channels: readonly Channel[];
}

const shapes = new WeakMap<BufferGeometry, Shape>();

function shapeOf(geometry: BufferGeometry): Shape {
  const known = shapes.get(geometry);
  if (known !== undefined) return known;
  const loose = geometry.index === null ? geometry : geometry.toNonIndexed();
  const all = channelsOf(loose);
  const count = loose.getAttribute('position').count;
  /* Where a round shape closes, its two ends are the same to a millionth and no closer. */
  const near = all.map((channel): Channel => ({
    ...channel,
    data: channel.data.map((value) => Math.round(value * 1e6) / 1e6 + 0),
  }));
  const first = firstOfEach(near, count);
  const slot = new Uint32Array(count);
  const kept: number[] = [];
  const index = new Uint32Array(count);
  first.forEach((corner, i) => {
    /* The first of its kind always comes before the ones like it. */
    if (corner === i) slot[i] = kept.push(i) - 1;
    index[i] = slot[corner] ?? 0;
  });
  const channels = all.map(({ name, size, data }): Channel => {
    const own = new Float32Array(kept.length * size);
    kept.forEach((corner, i) => {
      for (let k = 0; k < size; k += 1) own[i * size + k] = data[corner * size + k] ?? 0;
    });
    return { name, size, data: own };
  });
  const shape = { corners: kept.length, index, channels };
  shapes.set(geometry, shape);
  return shape;
}

const turn = new Matrix3();
const paint = new Color();

function move(from: Float32Array, to: Float32Array, start: number, { elements: e }: Matrix4): void {
  const [a = 0, b = 0, c = 0, , d = 0, f = 0, g = 0, , h = 0, i = 0, j = 0, , p = 0, q = 0, r = 0] =
    e;
  for (let n = 0, o = start; n < from.length; n += 3, o += 3) {
    const x = from[n] ?? 0;
    const y = from[n + 1] ?? 0;
    const z = from[n + 2] ?? 0;
    to[o] = a * x + d * y + h * z + p;
    to[o + 1] = b * x + f * y + i * z + q;
    to[o + 2] = c * x + g * y + j * z + r;
  }
}

function face(from: Float32Array, to: Float32Array, start: number, at: Matrix4): void {
  const e = turn.getNormalMatrix(at).elements;
  const [a = 0, b = 0, c = 0, d = 0, f = 0, g = 0, h = 0, i = 0, j = 0] = e;
  for (let n = 0, o = start; n < from.length; n += 3, o += 3) {
    const nx = from[n] ?? 0;
    const ny = from[n + 1] ?? 0;
    const nz = from[n + 2] ?? 0;
    const x = a * nx + d * ny + h * nz;
    const y = b * nx + f * ny + i * nz;
    const z = c * nx + g * ny + j * nz;
    const over = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    to[o] = x * over;
    to[o + 1] = y * over;
    to[o + 2] = z * over;
  }
}

/** Every one of them has the same attributes, beside the colour it is given here. */
export function weldPlaced(list: readonly Placed[]): BufferGeometry {
  const all = list.map((one) => ({ ...one, shape: shapeOf(one.geometry) }));
  const corners = all.reduce((sum, { shape }) => sum + shape.corners, 0);
  const steps = all.reduce((sum, { shape }) => sum + shape.index.length, 0);
  const index = corners > 65_535 ? new Uint32Array(steps) : new Uint16Array(steps);
  const [one] = all;
  const names = new Map(one?.shape.channels.map(({ name, size }) => [name, size]));
  if (one?.colour !== undefined) names.set('color', 3);
  const written = new Map(
    [...names].map(([name, size]) => [name, new Float32Array(corners * size)]),
  );
  let corner = 0;
  let step = 0;
  for (const { shape, at, colour } of all) {
    const has = new Set(shape.channels.map(({ name }) => name));
    if (colour !== undefined) has.add('color');
    if (has.size !== names.size || [...has].some((name) => !names.has(name)))
      throw new Error('weldPlaced: these do not have the same attributes.');
    for (const { name, size, data } of shape.channels) {
      const to = written.get(name);
      if (to === undefined || (name === 'color' && colour !== undefined)) continue;
      if (name === 'position') move(data, to, corner * 3, at);
      else if (name === 'normal') face(data, to, corner * 3, at);
      else to.set(data, corner * size);
    }
    if (colour !== undefined) {
      const { r, g, b } = paint.set(colour);
      const to = written.get('color');
      for (let i = 0; to !== undefined && i < shape.corners; i += 1)
        to.set([r, g, b], (corner + i) * 3);
    }
    for (let i = 0; i < shape.index.length; i += 1)
      index[step + i] = (shape.index[i] ?? 0) + corner;
    corner += shape.corners;
    step += shape.index.length;
  }
  const out = new BufferGeometry();
  for (const [name, data] of written) {
    if (name === 'uv' && data.every((value) => value === 0)) continue;
    out.setAttribute(name, packed(name, names.get(name) ?? 3, data));
  }
  out.setIndex(new BufferAttribute(index, 1));
  out.computeBoundingSphere();
  out.computeBoundingBox();
  out.userData = { [TILE_KEY]: 0 };
  return out;
}
