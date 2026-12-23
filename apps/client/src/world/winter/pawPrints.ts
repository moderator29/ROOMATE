/**
 * Paw prints trodden into the snow on the Row's first pavement: who came home
 * late, who went for bread, and one who walked into the parcel lockers, stood
 * there, and went round. A flat quad would need a picture; a print is five
 * small discs, all of them one mesh.
 */

import { BufferAttribute, BufferGeometry } from 'three';
import { ROW_ARRIVAL } from '@roomate/content';
import { hash2 } from '../districts/noise.ts';

export interface Print {
  readonly x: number;
  readonly z: number;
  /** The way the paw points, radians about y, 0 toward +z. */
  readonly facing: number;
}

/** Metres: between one print and the next, and either side of the line walked. */
const STRIDE = 0.34;
const APART = 0.085;

/** A raccoon's walk along a line of corners, as the prints it leaves. */
export function trail(
  points: readonly (readonly [number, number])[],
  seed: number,
): readonly Print[] {
  const out: Print[] = [];
  let left = 0;
  let n = 0;
  for (let i = 1; i < points.length; i += 1) {
    const [ax, az] = points[i - 1] ?? [0, 0];
    const [bx, bz] = points[i] ?? [0, 0];
    const length = Math.hypot(bx - ax, bz - az);
    if (length === 0) continue;
    const tx = (bx - ax) / length;
    const tz = (bz - az) / length;
    let s = left;
    for (; s < length; s += STRIDE) {
      const side = n % 2 === 0 ? 1 : -1;
      const stray = (hash2(seed + n, 4.1) - 0.5) * 0.05;
      out.push({
        x: ax + tx * s + tz * (side * APART + stray),
        z: az + tz * s - tx * (side * APART + stray),
        facing: Math.atan2(tx, tz) + side * 0.12 + stray * 2,
      });
      n += 1;
    }
    left = s - length;
  }
  return out;
}

/** The trails on the pavement outside Number 14, district metres. */
export function rowTrails(): readonly Print[] {
  const { x, z } = ROW_ARRIVAL;
  return [
    /* Out of the door and off along the shops. */
    ...trail(
      [
        [x + 3, z - 0.25],
        [x + 1.6, z + 0.35],
        [x - 6, z + 0.42],
        [x - 14, z + 0.2],
      ],
      1,
    ),
    /* Home again, less straight. */
    ...trail(
      [
        [x - 13, z - 0.1],
        [x - 8, z + 0.25],
        [x - 5, z - 0.2],
        [x - 1.5, z + 0.1],
        [x + 2.6, z - 0.3],
      ],
      2,
    ),
    /* Straight into the lockers, a moment to think, and round them. */
    ...trail(
      [
        [x + 5, z + 0.7],
        [x + 1.5, z + 0.05],
        [x - 2.2, z - 0.55],
        [x - 3.7, z - 0.62],
      ],
      3,
    ),
    ...trail(
      [
        [x - 3.7, z - 0.5],
        [x - 3.9, z + 0.05],
        [x - 5.6, z + 0.02],
        [x - 9, z - 0.15],
      ],
      4,
    ),
  ];
}

/**
 * The pad and four toes, metres in the paw's own frame: across, ahead, radius,
 * and how many corners. A toe is a centimetre and a half across, and there are
 * a hundred and forty prints: five corners each are as round as it is seen.
 */
const PAW = [
  [0, -0.012, 0.036, 7],
  [-0.042, 0.036, 0.014, 5],
  [-0.015, 0.056, 0.015, 5],
  [0.015, 0.056, 0.015, 5],
  [0.042, 0.036, 0.014, 5],
] as const;

export function pawPrintGeometry(prints: readonly Print[], surfaceY: number): BufferGeometry {
  const position: number[] = [];
  const index: number[] = [];
  for (const print of prints) {
    const cos = Math.cos(print.facing);
    const sin = Math.sin(print.facing);
    for (const [across, ahead, r, corners] of PAW) {
      const first = position.length / 3;
      for (let k = 0; k < corners; k += 1) {
        const a = (k / corners) * Math.PI * 2;
        const u = across + Math.cos(a) * r;
        const v = ahead + Math.sin(a) * r;
        position.push(print.x + u * cos + v * sin, surfaceY, print.z - u * sin + v * cos);
      }
      /* A fan from its first corner, wound to face the sky, so one side is enough. */
      for (let k = 1; k < corners - 1; k += 1) index.push(first, first + k + 1, first + k);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute(
    'normal',
    new BufferAttribute(new Float32Array(position.map((_, i) => (i % 3 === 1 ? 1 : 0))), 3),
  );
  geometry.setIndex(index);
  return geometry;
}
