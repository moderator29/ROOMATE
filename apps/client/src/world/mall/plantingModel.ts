/**
 * The mall's planting, kept apart from the shell on purpose: the planters
 * are slots (`ATRIUM_PLANTERS` and the gallery troughs) and what grows in
 * them is a stand-in until Lane 28's planting kit lands, when this file is
 * the one that changes. Indoor trees in raised stone planters down the
 * atrium spine, shrubs round their rims, grasses in troughs on the galleries.
 */

import {
  ATRIUM_PLANTERS,
  ATRIUM_TREES,
  MALL_GALLERY_PLANTER,
  MALL_GALLERY_PLANTERS,
  mallLevelY,
} from '@roomate/content';
import type { MallBuilder } from './mallGeometry.ts';
import type { MallMaterialKey } from './mallMaterials.ts';

type Builder = MallBuilder<MallMaterialKey>;

/** A seeded hash: every tree differs, and every load draws the same tree. */
function seededNext(seed: number): () => number {
  let s = Math.abs(Math.floor(seed * 9301)) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/**
 * An indoor tree's crown: leaf cards (`leafCard`, alpha-tested) crossed at
 * every angle inside an open, uneven dome on five limbs, so it reads as a
 * fig in a mall and not as a ball of lumps. A stand-in until Cloud D's
 * approved plants land in `plantingModel.ts`.
 */
function crown(b: Builder, cx: number, cz: number, seed: number): void {
  const next = seededNext(seed);
  const limbs = 5;
  for (let i = 0; i < limbs; i += 1) {
    const angle = (i / limbs) * Math.PI * 2 + 0.4;
    b.sweep(
      'bark',
      [
        [0, 4.4],
        [0.8, 5.4],
        [1.4, 6.1],
      ],
      { height: 0.07, depth: 0.07 },
      { x: cx, z: cz, rotY: angle },
    );
  }
  for (let i = 0; i < 150; i += 1) {
    const angle = next() * Math.PI * 2;
    const reach = Math.sqrt(next()) * 2.1;
    const y = 5.2 + next() * 2.8 - (reach / 2.1) * 0.9;
    const size = 1.0 + next() * 0.6;
    b.card(
      'leafCard',
      cx + Math.cos(angle) * reach,
      y,
      cz + Math.sin(angle) * reach,
      size,
      size,
      next() * Math.PI,
      (next() - 0.5) * 1.4,
    );
  }
}

/** A low clump of leaf cards in a planter or trough. */
function clump(b: Builder, x: number, y: number, z: number, spread: number, seed: number): void {
  const next = seededNext(seed);
  for (let i = 0; i < 7; i += 1) {
    const size = 0.45 + next() * 0.25;
    b.card(
      'leafCard',
      x + (next() - 0.5) * spread,
      y + size * 0.35,
      z + (next() - 0.5) * spread * 0.6,
      size,
      size,
      next() * Math.PI,
      (next() - 0.5) * 0.9,
    );
  }
}

/** Raised stone planters down the spine, each with an indoor tree and a skirt of shrubs. */
export function buildMallPlanting(b: Builder): void {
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
    if (ATRIUM_TREES.includes(r)) {
      b.cylinder('bark', cx, rim - 0.1, cz, 0.16, 4.6, 10);
      b.cylinder('bark', cx + 0.5, rim + 1.6, cz + 0.2, 0.08, 2.6, 8);
      crown(b, cx, cz, r.x0 * 7 + r.z0);
    }
    /* The ferns along both rims are real models (`MALL_DRESSING`); a low clump fills each end. */
    clump(b, r.x0 + 0.8, rim - 0.1, cz, 0.9, r.x0);
    clump(b, r.x1 - 0.8, rim - 0.1, cz, 0.9, r.x1);
  }
  /* Planters along the galleries' glass, every other bay; their plants are real models. */
  const p = MALL_GALLERY_PLANTER;
  for (const planter of MALL_GALLERY_PLANTERS) {
    const y = mallLevelY(planter.level);
    b.span(
      'darkMetal',
      planter.x - p.length / 2,
      y,
      planter.z - p.depth / 2,
      planter.x + p.length / 2,
      y + p.height,
      planter.z + p.depth / 2,
    );
  }
}
