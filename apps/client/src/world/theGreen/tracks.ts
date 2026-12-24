/**
 * Tracks in the snow: a sheet of four marks (three raccoon feet, no two
 * alike, and one duck's), worked out as a height and turned into a normal
 * and a colour. Laid on the ground as small see-through squares, they are
 * lit by the real sun, so the near wall of a print is dark, the far one is
 * bright and the snow it pushed up stands round it, at two triangles each.
 */

import {
  BufferGeometry,
  Color,
  DataTexture,
  Float32BufferAttribute,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  NoColorSpace,
  RGBAFormat,
  SRGBColorSpace,
  UnsignedByteType,
  Vector2,
  type ColorSpace,
} from 'three';

import { GREEN_WINTER } from '@roomate/content';
import { hash2 } from '../districts/noise.ts';
import { groundAt } from './greenPlan.ts';

const CELL = 128;
const SIDE = CELL * 2;

/** What each square covers on the ground, metres across. */
export const TRACK_METRES = { paw: 0.34, duck: 0.17 } as const;
/** Which squares of the sheet are a raccoon's; the last is the duck's. */
const PAWS = 3;

interface Pad {
  readonly x: number;
  readonly z: number;
  readonly rx: number;
  readonly rz: number;
  readonly turn: number;
}

/** How far from a pad's edge its rim still shows, metres: past it, under a thousandth of a shade. */
const REACH_M = 0.05;

/** The pads of one mark, in metres from its middle, toes to +z. */
export function padsOf(cell: number): readonly Pad[] {
  if (cell >= PAWS) {
    return [-0.5, 0, 0.5].map((turn) => ({
      x: Math.sin(turn) * 0.03,
      z: Math.cos(turn) * 0.03 - 0.02,
      rx: 0.0075,
      rz: 0.036,
      turn,
    }));
  }
  const uneven = (n: number, by: number): number => 1 + (hash2(cell + 0.7, n) - 0.5) * by;
  return [
    { x: 0, z: -0.03, rx: 0.056 * uneven(1, 0.2), rz: 0.05 * uneven(2, 0.25), turn: 0 },
    { x: 0.004, z: -0.066, rx: 0.036, rz: 0.034 * uneven(3, 0.4), turn: 0 },
    ...[-1.5, -0.5, 0.5, 1.5].map((t) => ({
      x: t * 0.036,
      z: 0.066 - Math.abs(t) * 0.013 + (hash2(cell, t) - 0.5) * 0.01,
      rx: 0.0135 * uneven(t + 9, 0.3),
      rz: 0.023 * uneven(t + 5, 0.35),
      turn: t * 0.16,
    })),
  ];
}

const smooth = (from: number, to: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** How deep a mark is pressed at a point (0 to 1), and how high the snow stands round it. */
export function pressAt(
  cell: number,
  x: number,
  z: number,
  pads: readonly Pad[] = padsOf(cell),
): { depth: number; rim: number } {
  let depth = 0;
  let rim = 0;
  for (const pad of pads) {
    const dx = x - pad.x;
    const dz = z - pad.z;
    /* So far off that neither the wall nor the rim reaches: nothing to add. */
    if (Math.hypot(dx, dz) > Math.max(pad.rx, pad.rz) * 1.07 + REACH_M) continue;
    const lx = dx * Math.cos(pad.turn) - dz * Math.sin(pad.turn);
    const lz = dx * Math.sin(pad.turn) + dz * Math.cos(pad.turn);
    const ragged = 1 + 0.07 * Math.sin(Math.atan2(lx, lz) * 5 + cell * 2 + pad.x * 90);
    const q = Math.hypot(lx / pad.rx, lz / pad.rz) / ragged;
    /* Metres from the pad's edge, so the wall is as steep on a long toe as on a round heel. */
    const away = q < 1e-6 ? -Math.min(pad.rx, pad.rz) : ((q - 1) * Math.hypot(lx, lz)) / q;
    depth = Math.max(depth, 1 - smooth(-0.006, 0.006, away));
    rim = Math.max(rim, Math.exp(-(((away - 0.012) / 0.008) ** 2)));
  }
  return { depth, rim: rim * (1 - depth) };
}

function sheet(data: Uint8Array, space: ColorSpace): DataTexture {
  const texture = new DataTexture(data, SIDE, SIDE, RGBAFormat, UnsignedByteType);
  texture.colorSpace = space;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

export function trackMaterial(): MeshStandardMaterial {
  const colour = new Uint8Array(SIDE * SIDE * 4);
  const normal = new Uint8Array(SIDE * SIDE * 4);
  const snow = new Color(GREEN_WINTER.colours.snow);
  const deep = new Color(GREEN_WINTER.colours.print);
  const tone = new Color();
  for (let cell = 0; cell < 4; cell++) {
    const metres = cell < PAWS ? TRACK_METRES.paw : TRACK_METRES.duck;
    const step = metres / CELL;
    /* Every point once, with a row to spare all round: a slope reads its neighbours. */
    const pads = padsOf(cell);
    const wide = CELL + 2;
    const depths = new Float64Array(wide * wide);
    const rims = new Float64Array(wide * wide);
    for (let j = 0; j < wide; j++) {
      for (let i = 0; i < wide; i++) {
        const press = pressAt(
          cell,
          (i - 0.5) * step - metres / 2,
          (j - 0.5) * step - metres / 2,
          pads,
        );
        depths[j * wide + i] = press.depth;
        rims[j * wide + i] = press.rim;
      }
    }
    const height = (point: number): number =>
      (rims[point] ?? 0) * 0.0045 - (depths[point] ?? 0) * 0.013;
    for (let j = 0; j < CELL; j++) {
      for (let i = 0; i < CELL; i++) {
        const point = (j + 1) * wide + i + 1;
        const depth = depths[point] ?? 0;
        const rim = rims[point] ?? 0;
        const gx = (height(point + 1) - height(point - 1)) / (2 * step);
        const gz = (height(point + wide) - height(point - wide)) / (2 * step);
        const length = Math.hypot(gx, gz, 1);
        const at = ((Math.floor(cell / 2) * CELL + j) * SIDE + (cell % 2) * CELL + i) * 4;
        tone.copy(snow).lerp(deep, depth * 0.75);
        const srgb = tone.clone().convertLinearToSRGB();
        colour.set(
          [srgb.r * 255, srgb.g * 255, srgb.b * 255, 255 * Math.min(1, depth * 0.88 + rim * 0.8)],
          at,
        );
        normal.set(
          [
            (-gx / length) * 127.5 + 127.5,
            (-gz / length) * 127.5 + 127.5,
            (1 / length) * 127.5 + 127.5,
            255,
          ],
          at,
        );
      }
    }
  }
  const material = new MeshStandardMaterial({
    map: sheet(colour, SRGBColorSpace),
    normalMap: sheet(normal, NoColorSpace),
    normalScale: new Vector2(1.5, 1.5),
    roughness: 0.92,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return material;
}

/** One mark on the ground: a square laid over the slope, its toes to `turn`. */
export function trackAt(
  kind: 'paw' | 'duck',
  x: number,
  z: number,
  turn: number,
  lift: number,
): BufferGeometry {
  const seed = Math.floor(hash2(x, z) * PAWS) % PAWS;
  const cell = kind === 'duck' ? PAWS : seed;
  const half = TRACK_METRES[kind] / 2;
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  const corner = (lx: number, lz: number): readonly number[] => {
    const px = x + lx * cos + lz * sin;
    const pz = z - lx * sin + lz * cos;
    return [px, groundAt(px, pz) + lift, pz];
  };
  const [u, v] = [(cell % 2) / 2, Math.floor(cell / 2) / 2];
  const square = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const;
  const g = new BufferGeometry();
  g.setAttribute(
    'position',
    new Float32BufferAttribute(
      square.flatMap(([a, b]) => corner(a * half, b * half)),
      3,
    ),
  );
  g.setAttribute(
    'uv',
    new Float32BufferAttribute(
      square.flatMap(([a, b]) => [u + (a + 1) / 4, v + (b + 1) / 4]),
      2,
    ),
  );
  g.computeVertexNormals();
  return g;
}
