/**
 * The mall's planting, kept apart from the shell on purpose: the planters
 * are slots (`ATRIUM_PLANTERS` and the gallery troughs) and what grows in
 * them is a stand-in until Lane 28's planting kit lands, when this file is
 * the one that changes. Indoor trees in raised stone planters down the
 * atrium spine, shrubs round their rims, grasses in troughs on the galleries.
 */

import { ATRIUM_PLANTERS, MALL_STOREY, MALL_VOID, mallLevelY } from '@roomate/content';
import { voidEdges } from './plan.ts';
import type { MallBuilder } from './mallGeometry.ts';
import type { MallMaterialKey } from './mallMaterials.ts';

type Builder = MallBuilder<MallMaterialKey>;

/**
 * An indoor tree's crown: many small lumps of leaves in an open, uneven
 * dome, two greens mixed, placed by a seeded hash so every tree differs
 * and every load draws the same tree.
 */
function crown(b: Builder, cx: number, cz: number, seed: number): void {
  let s = Math.abs(Math.floor(seed * 9301)) % 233280;
  const next = (): number => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  for (let i = 0; i < 34; i += 1) {
    const angle = next() * Math.PI * 2;
    const reach = Math.sqrt(next()) * 1.9;
    const y = 5.3 + next() * 2.6 - (reach / 1.9) * 0.6;
    const radius = 0.38 + next() * 0.32;
    b.blob(
      next() < 0.55 ? 'leaf' : 'leafDark',
      cx + Math.cos(angle) * reach,
      y,
      cz + Math.sin(angle) * reach,
      radius,
      0.8,
      i,
    );
  }
  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2 + 0.4;
    b.sweep(
      'bark',
      [
        [0, 4.2],
        [1.2, 5.4],
      ],
      { height: 0.07, depth: 0.07 },
      { x: cx, z: cz, rotY: angle },
    );
  }
}

/** Raised stone planters down the spine, each with an indoor tree and a skirt of shrubs. */
/**
 * Trailing planting spilling over the galleries' slab edges, a cluster every
 * few metres, as the gallery reference hangs green down its levels.
 */
function trailing(b: Builder): void {
  for (const level of ['l1', 'l2'] as const) {
    const y = mallLevelY(level);
    for (const edge of voidEdges(level, true)) {
      const length = Math.abs(edge.x1 - edge.x0) + Math.abs(edge.z1 - edge.z0);
      const count = Math.floor(length / 3.2);
      for (let i = 0; i < count; i += 1) {
        const t = (i + 0.5) / count;
        const x = edge.x0 + (edge.x1 - edge.x0) * t + edge.nx * 0.12;
        const z = edge.z0 + (edge.z1 - edge.z0) * t + edge.nz * 0.12;
        for (let k = 0; k < 4; k += 1) {
          const drop = k * 0.32;
          const along = (k % 2 === 0 ? 1 : -1) * 0.18;
          b.blob(
            k % 2 === 0 ? 'leaf' : 'leafDark',
            x + (edge.nz !== 0 ? along : 0),
            y - 0.1 - drop - MALL_STOREY.slab * 0.3,
            z + (edge.nx !== 0 ? along : 0),
            0.24 - k * 0.03,
            1.4,
            i + k,
          );
        }
      }
    }
  }
}

export function buildMallPlanting(b: Builder): void {
  trailing(b);
  for (const r of ATRIUM_PLANTERS) {
    const rim = 0.55;
    b.span('stone', r.x0, 0, r.z0, r.x1, rim, r.z0 + 0.3);
    b.span('stone', r.x0, 0, r.z1 - 0.3, r.x1, rim, r.z1);
    b.span('stone', r.x0, 0, r.z0, r.x0 + 0.3, rim, r.z1);
    b.span('stone', r.x1 - 0.3, 0, r.z0, r.x1, rim, r.z1);
    b.span('timber', r.x0 - 0.05, rim, r.z0 - 0.05, r.x1 + 0.05, rim + 0.06, r.z0 + 0.4);
    b.span('timber', r.x0 - 0.05, rim, r.z1 - 0.4, r.x1 + 0.05, rim + 0.06, r.z1 + 0.05);
    b.span('soil', r.x0 + 0.3, 0, r.z0 + 0.3, r.x1 - 0.3, rim - 0.08, r.z1 - 0.3);
    const cx = (r.x0 + r.x1) / 2;
    const cz = (r.z0 + r.z1) / 2;
    b.cylinder('bark', cx, rim - 0.1, cz, 0.16, 4.6, 10);
    b.cylinder('bark', cx + 0.5, rim + 1.6, cz + 0.2, 0.08, 2.6, 8);
    crown(b, cx, cz, r.x0 * 7 + r.z0);
    const span = r.x1 - r.x0 - 1;
    for (let i = 0; i < 6; i += 1) {
      const x = r.x0 + 0.8 + (span * i) / 5;
      b.blob(i % 2 === 0 ? 'leaf' : 'leafDark', x, rim + 0.1, r.z0 + 0.7, 0.38, 0.75, i);
      b.blob(i % 2 === 0 ? 'leafDark' : 'leaf', x + 0.3, rim + 0.1, r.z1 - 0.7, 0.38, 0.75, i + 3);
    }
  }
  /* Planters with grasses along the galleries' glass, every other bay. */
  for (const level of ['l1', 'l2'] as const) {
    const y = mallLevelY(level);
    for (const z of [MALL_VOID.z0 - 2.4, MALL_VOID.z1 + 2.4]) {
      for (const x of [-18.75, 11.25]) {
        b.span('darkMetal', x - 1.2, y, z - 0.4, x + 1.2, y + 0.5, z + 0.4);
        for (let i = 0; i < 4; i += 1) b.blob('leaf', x - 0.9 + i * 0.6, y + 0.55, z, 0.34, 0.9, i);
      }
    }
  }
}
