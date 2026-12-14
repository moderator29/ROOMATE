/**
 * A garden for the example pool to be judged in: a glass-fronted pavilion
 * under a deep slab roof, a timber deck, stone paving, a lawn, palms in a
 * row, broad leaves massed against a white wall, and the city beyond the
 * infinity edge.
 *
 * Landscape board: ground by use (lawn, mulch, gravel, pavers, deck, pool
 * stone); three layers at every boundary (wall, shrub band, lawn); water as
 * a plane with crisp coping; uplights at tree bases.
 */

import { poolFromRect, type LightSlot, type PoolDef } from '@roomate/content';
import { poolAnchors, poolFootprint, type ReviewBlocker, type ReviewDoor } from '@roomate/sim';
import { box, drum, mass, place, standing, steady, type Part } from '../kit/parts.ts';
import { farBackdrop } from './backdrop.ts';
import { framedWindow } from './house.ts';
import { lightSlot, lightSlotParts } from './lights.ts';
import { hedge, palmTree, smallPlant } from './planting.ts';

/** Ground level of the garden. */
const G = 0.14;

export const GARDEN_POOL: PoolDef = poolFromRect(
  'garden-pool',
  { x: 1, z: 0, width: 12, depth: 5 },
  1.9,
  {
    level: G,
    infinityEdge: 'north',
    loungers: 4,
  },
);

export interface PoolGardenBuild {
  readonly pool: PoolDef;
  readonly parts: Part[];
  readonly lights: LightSlot[];
  readonly door: ReviewDoor;
  readonly blockers: ReviewBlocker[];
  /** Where people stand: on the coping by the steps, and by the loungers. */
  readonly people: readonly { x: number; z: number; facing: number }[];
}

export function buildPoolGarden(): PoolGardenBuild {
  const pool = GARDEN_POOL;
  const parts: Part[] = [];
  const lights: LightSlot[] = [];
  const foot = poolFootprint(pool);

  /* Ground by use. Paving round the pool, a deck to the pavilion, lawn, gravel under the palms. */
  const paveMinX = foot.minX - 2.2;
  const paveMaxX = foot.maxX + 3;
  const paveMaxZ = foot.maxZ + 5.2;
  const strip = (
    surface: 'pavingStone' | 'deck' | 'lawn' | 'gravel',
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    tint?: string,
  ): Part =>
    box(
      surface,
      (minX + maxX) / 2,
      G - 0.2,
      (minZ + maxZ) / 2,
      maxX - minX,
      0.4,
      maxZ - minZ,
      tint === undefined ? { tag: `ground:${surface}` } : { tint, tag: `ground:${surface}` },
    );
  parts.push(
    strip('pavingStone', paveMinX, foot.minX, foot.minZ, paveMaxZ),
    strip('pavingStone', foot.maxX, paveMaxX, foot.minZ, paveMaxZ),
    strip('pavingStone', foot.minX, foot.maxX, foot.maxZ, paveMaxZ),
    strip('deck', paveMinX - 5.2, paveMinX, -8.6, paveMaxZ),
    strip('lawn', paveMaxX, 26, -9, 15, '#74a058'),
    strip('lawn', paveMinX - 5.2, paveMaxX, paveMaxZ, 15, '#74a058'),
    strip('gravel', paveMinX - 5.2, 26, 15, 18.2),
    /* Beyond the infinity edge the ground steps down to a lower lawn. */
    strip('lawn', paveMinX - 18, 26, -30, foot.minZ - 1.3, '#6c9853'),
    strip('pavingStone', paveMinX, foot.minX, foot.minZ - 1.3, foot.minZ),
    strip('pavingStone', foot.maxX, paveMaxX, foot.minZ - 1.3, foot.minZ),
  );

  /* The pavilion: stone ends, a glass front under a deep slab with a timber soffit, a screen of bronze fins. */
  const px = paveMinX - 5.2 - 4;
  const pavilion = { x: px, z: 2.4, w: 8, d: 17, h: 3.3 };
  parts.push(
    standing('stonePale', pavilion.x, G, pavilion.z, pavilion.w, pavilion.h, pavilion.d, {
      tag: 'pavilion',
    }),
    standing('stoneCharcoal', pavilion.x, G, pavilion.z, pavilion.w + 0.08, 0.5, pavilion.d + 0.08),
    box(
      'renderWhite',
      pavilion.x + 1.5,
      G + pavilion.h + 0.2,
      pavilion.z,
      pavilion.w + 4.6,
      0.4,
      pavilion.d + 2.4,
      { tag: 'slab-eave' },
    ),
    box(
      'timber',
      pavilion.x + 4 + 1.45,
      G + pavilion.h - 0.02,
      pavilion.z,
      2.9,
      0.04,
      pavilion.d + 2.2,
      { tag: 'soffit' },
    ),
    box(
      'roofDark',
      pavilion.x + 1.5,
      G + pavilion.h + 0.42,
      pavilion.z,
      pavilion.w + 4.1,
      0.04,
      pavilion.d + 1.9,
    ),
    ...place(
      framedWindow(11.5, 2.6, true, 'metalDark', 11),
      pavilion.x + pavilion.w / 2,
      G + 1.42,
      pavilion.z + 1.4,
      -Math.PI / 2,
    ),
  );
  for (let i = 0; i < 9; i += 1) {
    parts.push(
      standing(
        'bronze',
        pavilion.x + pavilion.w / 2 + 0.25,
        G,
        pavilion.z - pavilion.d / 2 + 0.5 + i * 0.42,
        0.34,
        pavilion.h,
        0.07,
        { tag: 'fin-screen' },
      ),
    );
  }
  for (const z of [pavilion.z - pavilion.d / 2 + 0.4, pavilion.z + pavilion.d / 2 - 0.4]) {
    parts.push(standing('steel', pavilion.x + pavilion.w / 2 + 2.9, G, z, 0.1, pavilion.h, 0.1));
  }
  for (let i = 0; i < 6; i += 1) {
    lights.push(
      lightSlot(
        'soffit-downlight',
        pavilion.x + pavilion.w / 2 + 1.5,
        G + pavilion.h - 0.05,
        pavilion.z - 6.5 + i * 2.6,
        G,
      ),
    );
  }
  /* The deck is a room: a low sofa, a table, a fire bowl. */
  const dx = paveMinX - 2.6;
  parts.push(
    standing('fabricCream', dx - 0.4, G + 0.12, 5.6, 0.9, 0.34, 2.6, { tag: 'deck-sofa' }),
    standing('fabricCream', dx - 0.78, G + 0.46, 5.6, 0.2, 0.4, 2.6),
    standing('timber', dx - 0.4, G, 5.6, 1, 0.12, 2.7),
    box('fabricTerracotta', dx - 0.6, G + 0.62, 4.8, 0.14, 0.36, 0.42),
    box('fabricTeal', dx - 0.6, G + 0.62, 6.3, 0.14, 0.36, 0.42),
    drum('stoneCharcoal', dx + 1.1, G, 5.6, 0.9, 0.38, { tag: 'fire-bowl' }),
    drum('glowFire', dx + 1.1, G + 0.38, 5.6, 0.6, 0.04),
    mass('glowFire', dx + 1.1, G + 0.5, 5.6, 0.34, 0.3, 0.34),
  );
  lights.push(lightSlot('step-light', dx + 1.1, G + 0.55, 5.6, G));

  /* The boundary in three layers on the south and east: white wall, broad leaves, lawn. Palms on a rhythm. */
  parts.push(
    standing('renderWhite', 3, G, 18.4, 46, 2.2, 0.3, { tag: 'garden-wall' }),
    standing('stonePale', 3, G + 2.2, 18.4, 46.1, 0.08, 0.4),
    standing('renderWhite', 26.2, G, 4.5, 0.3, 2.2, 28, { tag: 'garden-wall' }),
    standing('stonePale', 26.2, G + 2.2, 4.5, 0.4, 0.08, 28.1),
  );
  for (let i = 0; i < 6; i += 1) {
    const x = -15 + i * 7.4;
    parts.push(...palmTree(x, G, 16.6, 7 + (i % 2) * 1.1));
    lights.push(lightSlot('tree-uplight', x + 0.6, G + 0.1, 16.1, G));
    for (let k = 0; k < 4; k += 1) {
      const leaf = smallPlant(k % 2 === 0 ? 'broadleaf' : 'fern', i * 5 + k);
      parts.push(
        ...place(leaf, x + 1.4 + k * 1.3, G, 17 - (k % 2) * 0.7).map((p) => ({
          ...p,
          w: p.w * 1.8,
          h: p.h * 1.8,
          d: p.d * 1.8,
          y: G + (p.y - G) * 2,
        })),
      );
    }
  }
  for (let i = 0; i < 4; i += 1) {
    const z = -6 + i * 6.2;
    parts.push(...palmTree(24.4, G, z, 6.4 + (i % 2)));
    lights.push(lightSlot('tree-uplight', 23.8, G + 0.1, z + 0.5, G));
    parts.push(
      mass('leafBroad', 24.5, G + 0.7, z + 3, 2, 1.4, 2.4),
      mass('bloom', 23.7, G + 0.45, z + 2.4, 0.9, 0.7, 0.9),
    );
  }
  parts.push(...hedge(paveMaxX + 0.6, G, 5, 12, 0.9, 0.9, Math.PI / 2));
  /* Boulders and grasses at the corner of the lawn. */
  for (let i = 0; i < 3; i += 1) {
    parts.push(
      mass('stoneCharcoal', 20 + i * 1.2, G + 0.25, 11.4 + steady(i, 2), 1.1 - i * 0.2, 0.6, 0.9, {
        tag: 'boulder',
      }),
    );
    parts.push(
      ...place(smallPlant('grass-tuft', i + 20), 19.4 + i * 1.3, G, 12.6).map((p) => ({
        ...p,
        h: p.h * 1.6,
        y: G + (p.y - G) * 1.6,
      })),
    );
  }
  /* Step lights along the paving edge, and wall washers on the garden wall. */
  for (let x = paveMinX + 1; x < paveMaxX; x += 3.4) {
    parts.push(drum('metalDark', x, G, paveMaxZ + 0.25, 0.1, 0.3));
    lights.push(lightSlot('step-light', x, G + 0.32, paveMaxZ + 0.25, G));
  }
  for (let x = -18; x < 26; x += 5.5) lights.push(lightSlot('wall-washer', x, G + 0.12, 17.9, G));

  parts.push(...farBackdrop('lawn', '#6c9853'));
  parts.push(...lightSlotParts(lights));

  const steps = poolAnchors(pool).find((anchor) => anchor.kind === 'steps');
  return {
    pool,
    parts,
    lights,
    /* The review frames stand at the deep end and look down the water to the pavilion. */
    door: { x: foot.maxX, z: pool.z + 0.6, outX: 1, outZ: 0 },
    blockers: [
      {
        minX: pavilion.x - pavilion.w / 2,
        maxX: pavilion.x + pavilion.w / 2 + 3,
        minZ: pavilion.z - pavilion.d / 2,
        maxZ: pavilion.z + pavilion.d / 2,
      },
      { minX: -30, maxX: 27, minZ: 18.2, maxZ: 18.7 },
      { minX: 26, maxX: 26.5, minZ: -10, maxZ: 18.7 },
    ],
    people: [
      {
        x: steps?.x ?? foot.minX - 0.5,
        z: steps?.z ?? 0,
        facing: ((steps?.facing ?? 0) * 180) / Math.PI,
      },
      { x: 0.6, z: foot.maxZ + 3.6, facing: 150 },
    ],
  };
}
