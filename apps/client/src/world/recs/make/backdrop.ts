/**
 * What is behind a module in the yard, so no view ends in nothing.
 *
 * `docs/research/QUALITY-BOARD.md`: "Depth in layers. Every view ends in
 * architecture, never a void." A wide ground, a second row of plain houses
 * and trees, and a far band of towers in the haze. These are stand-ins for
 * the city the module will sit in once a layout places it.
 */

import type { SurfaceId } from '@roomate/content';
import { box, drum, standing, steady, type Part } from '../kit/parts.ts';
import { matureTree, pineTree } from './planting.ts';

/** The ground out to the horizon, and a far skyline band. */
export function farBackdrop(ground: SurfaceId, tint: string, pines = false): Part[] {
  const parts: Part[] = [drum(ground, 0, -0.45, 0, 9000, 0.4, { tint, tag: 'far-ground' })];
  /* Towers in a height hierarchy, 330 to 900 m out, all round: a near band of blocks and a far band of towers. */
  for (let i = 0; i < 110; i += 1) {
    const near = i % 3 !== 0;
    const angle = (i / 110) * Math.PI * 2 + steady(i, 3) * 0.05;
    const range = near ? 330 + steady(i, 9) * 160 : 520 + steady(i, 9) * 380;
    const height = near ? 18 + steady(i, 5) * 34 : 70 + steady(i, 5) ** 2 * 170;
    const width = near ? 26 + steady(i, 7) * 30 : 20 + steady(i, 7) * 18;
    const x = Math.cos(angle) * range;
    const z = Math.sin(angle) * range;
    const glassy = steady(i, 11) > 0.45;
    parts.push(
      standing(glassy ? 'towerFar' : 'towerFarWarm', x, -0.2, z, width, height, width * 0.8, {
        rotY: -angle,
        tint: glassy
          ? steady(i, 4) > 0.5
            ? '#a9b8c6'
            : '#8fa3b5'
          : steady(i, 4) > 0.5
            ? '#cfc8ba'
            : '#b9b3a8',
        tag: 'skyline',
      }),
    );
    if (!near) {
      /* A crown: a setback top, so the tall ones do not end in a flat line. */
      parts.push(
        standing('towerFar', x, height - 0.2, z, width * 0.6, height * 0.1, width * 0.5, {
          rotY: -angle,
          tint: '#8fa3b5',
        }),
      );
    }
    /* A few lit floors each, so the band is alive at dusk without a light per window. */
    for (let f = 0; f < (near ? 2 : 6); f += 1) {
      const y = height * (0.15 + 0.13 * f + 0.05 * steady(i, f));
      parts.push(
        box(
          'glowWarm',
          x - Math.cos(angle) * (width * 0.4 + 0.3),
          y,
          z - Math.sin(angle) * (width * 0.4 + 0.3),
          0.3,
          2.4,
          width * (0.3 + 0.4 * steady(f, i)),
          { rotY: -angle, tint: '#ffcf96' },
        ),
      );
    }
  }
  /* A middle band of trees, so the skyline rises out of green and not out of a line. */
  for (let i = 0; i < 150; i += 1) {
    const angle = (i / 150) * Math.PI * 2 + 0.03;
    const range = 70 + steady(i, 13) * 240;
    const x = Math.cos(angle) * range;
    const z = Math.sin(angle) * range;
    parts.push(...(pines ? pineTree(x, -0.2, z, 12) : matureTree(x, -0.2, z)));
  }
  return parts;
}

/** A plain house of the district, for the rows behind and beyond the showcase lots. */
export function contextHouse(
  x: number,
  z: number,
  w: number,
  d: number,
  floors: number,
  body: SurfaceId,
  rotY: number,
): Part[] {
  const h = floors * 3;
  const base = -0.1;
  const parts: Part[] = [
    standing(body, x, base, z, w, h + 0.24, d, { rotY, tag: 'context-house' }),
    standing('roofDark', x, base + h + 0.24, z, w + 0.5, 0.34, d + 0.5, { rotY }),
    standing('brickDark', x, base, z, w + 0.06, 0.74, d + 0.06, { rotY }),
    /* A lawn of its own and a hedge at the front, so it stands in a plot and not on a field. */
    standing('lawn', x, base, z, w + 8, 0.22, d + 12, { rotY, tint: '#74985a' }),
  ];
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const bays = Math.max(2, Math.round(w / 3.6));
  for (let f = 0; f < floors; f += 1) {
    for (let b = 0; b < bays; b += 1) {
      const along = -w / 2 + ((b + 0.5) * w) / bays;
      for (const face of [-1, 1]) {
        const lit = steady(x + b * 1.7, z + f * 2.3 + face) < 0.6;
        const tall = (b + f) % 2 === 0;
        const at = (out: number): [number, number] => [
          x + along * cos + face * (d / 2 + out) * sin,
          z - along * sin + face * (d / 2 + out) * cos,
        ];
        const [fx, fz] = at(0.03);
        const [gx, gz] = at(0.07);
        const wide = Math.min(1.9, w / bays - 1.2);
        parts.push(
          box(
            'metalDark',
            fx,
            0.14 + f * 3 + (tall ? 1.4 : 1.6),
            fz,
            wide + 0.14,
            (tall ? 1.9 : 1.2) + 0.14,
            0.08,
            { rotY },
          ),
          box(
            lit ? 'glowWarm' : 'fabricCharcoal',
            gx,
            0.14 + f * 3 + (tall ? 1.4 : 1.6),
            gz,
            wide,
            tall ? 1.9 : 1.2,
            0.03,
            {
              rotY,
              tint: lit ? (steady(b, f + x) > 0.5 ? '#ffb466' : '#ffd0a0') : '#262a2f',
            },
          ),
        );
      }
    }
  }
  return parts;
}
