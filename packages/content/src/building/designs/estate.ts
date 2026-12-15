/**
 * The gated villa estate.
 *
 * Matching `docs/refs/benchmark/2026-12-14-next-gen/ref-gated-villa-estate-aerial.jpg`:
 * white three-storey villas built as stepped boxes, each storey smaller than
 * the one below so its roof is the next one's terrace; pergolas, planters
 * and loungers up there; a warm timber accent (a stair tower behind vertical
 * battens, or a glazed one in a pale stone frame); a private pool in the
 * back garden; and a boundary of green-wall panels between white piers, with
 * a gatehouse at the estate's mouth.
 *
 * Lot 18 m by 32 m. Front building line 7 m behind the boundary.
 */

import type { BayDef, BuildingDesign, FinishId, LotDef, VolumeDef } from '../kit.js';

const wall = (width: number): BayDef => ({ module: 'wall', width });

/** Which way the stepped villa climbs: its top storey on the left or the right. */
type Hand = 'left' | 'right';

/** x mirrored for a right-handed villa: a volume from x to x + width flips about the lot's middle. */
function across(hand: Hand, x: number, width: number): number {
  return hand === 'left' ? x : -(x + width);
}

function flip<T extends BayDef>(hand: Hand, bays: readonly T[]): readonly T[] {
  return hand === 'left' ? bays : [...bays].reverse();
}

interface VillaStyle {
  readonly id: string;
  readonly label: string;
  readonly hand: Hand;
  /** The accent tower: timber battens, or glass in a stone frame. */
  readonly accent: 'fins' | 'glass';
  readonly frame: FinishId;
}

/** The boundary: green panels between white piers, with a gap for the gate. */
function boundary(width: number, depth: number, gate: readonly [number, number]): LotDef['walls'] {
  const half = width / 2;
  const panel = {
    height: 1.9,
    finish: 'green-wall',
    piers: 3,
    pierFinish: 'render-white',
  } as const;
  return [
    { x: -half, z: -0.45, width: gate[0] + half, depth: 0.3, ...panel },
    { x: gate[1], z: -0.45, width: half - gate[1], depth: 0.3, ...panel },
    { x: -half, z: -depth, width: 0.3, depth: depth - 0.45, ...panel },
    { x: half - 0.3, z: -depth, width: 0.3, depth: depth - 0.45, ...panel },
    { x: -half, z: -depth, width, depth: 0.3, ...panel },
    /* Gate posts, a touch taller than the piers. */
    { x: gate[0] - 0.5, z: -0.55, width: 0.5, depth: 0.5, height: 2.3, finish: 'render-white' },
    { x: gate[1], z: -0.55, width: 0.5, depth: 0.5, height: 2.3, finish: 'render-white' },
  ];
}

function villa(style: VillaStyle): BuildingDesign {
  const { hand } = style;
  const near = (x: number, width: number): number => across(hand, x, width);
  const side = (left: 'left' | 'right'): 'left' | 'right' =>
    hand === 'left' ? left : left === 'left' ? 'right' : 'left';

  const ground: VolumeDef = {
    id: 'ground',
    x: near(-6.6, 12.4),
    z: -21,
    width: 12.4,
    depth: 14,
    base: 0,
    storeys: ['residential'],
    finish: 'render-white',
    faces: {
      front: {
        typical: flip(hand, [
          { module: 'window-tall', width: 3.4 },
          wall(0.8),
          { module: 'door', width: 1.7, opens: 'home', canopy: true },
          wall(0.8),
          { module: 'window-tall', width: 2.6 },
        ]),
      },
      back: {
        typical: [
          { module: 'window-tall', width: 4.2 },
          wall(0.6),
          { module: 'window-tall', width: 4.2 },
        ],
      },
      [side('right')]: {
        typical: [{ module: 'window', width: 1.6 }, wall(4), { module: 'window', width: 2.2 }],
      },
    },
    roof: {
      type: 'terrace',
      parapet: 0.2,
      coping: 'metal-black',
      balustrade: ['front', side('right')],
      items: [
        { kind: 'planter', x: hand === 'left' ? 4.4 : -4.4, z: -7.8, width: 2.6, depth: 0.8 },
        { kind: 'lounger', x: hand === 'left' ? 4.4 : -4.4, z: -11.5, count: 2 },
      ],
    },
    slabEdge: 'render-white',
  };

  const first: VolumeDef = {
    id: 'first',
    x: near(-6.6, 9.6),
    z: -21,
    width: 9.6,
    depth: 12.6,
    base: 3,
    storeys: ['residential'],
    finish: 'render-white',
    faces: {
      front: {
        typical: flip(hand, [
          { module: 'window-box', width: 3.2 },
          wall(0.8),
          { module: 'balcony', width: 3.6 },
        ]),
      },
      [side('right')]: {
        typical: [
          { module: 'window-tall', width: 2.4 },
          wall(3.5),
          { module: 'window', width: 1.6 },
        ],
      },
      back: {
        typical: [{ module: 'window', width: 2.4 }, wall(1.2), { module: 'window-tall', width: 3 }],
      },
    },
    roof: {
      type: 'terrace',
      parapet: 0.2,
      coping: 'metal-black',
      balustrade: ['front', side('right')],
      items: [
        { kind: 'pergola', x: hand === 'left' ? 0.9 : -0.9, z: -12.4, width: 4, depth: 3.6 },
        { kind: 'planter', x: hand === 'left' ? -3.9 : 3.9, z: -9, width: 4, depth: 0.7 },
      ],
    },
  };

  const top: VolumeDef = {
    id: 'top',
    x: near(-6.6, 5.4),
    z: -21,
    width: 5.4,
    depth: 8.4,
    base: 6,
    storeys: ['residential'],
    finish: 'render-white',
    faces: {
      front: { typical: [{ module: 'window-tall', width: 3 }] },
      [side('right')]: {
        typical: [
          { module: 'window-tall', width: 2.2 },
          wall(1.2),
          { module: 'window', width: 1.4 },
        ],
      },
    },
    roof: {
      type: 'parapet',
      parapet: 0.45,
      coping: 'metal-black',
      items: [
        { kind: 'solar', x: hand === 'left' ? -4 : 4, z: -17, width: 3.4, depth: 3.4 },
        { kind: 'ac-unit', x: hand === 'left' ? -2.2 : 2.2, z: -20 },
      ],
    },
  };

  /* The accent tower against the outer side: the stair, three storeys and a little more. */
  const accent: VolumeDef = {
    id: 'accent',
    x: near(-8.4, 1.8),
    z: -18.2,
    width: 1.8,
    depth: 7,
    base: 0,
    storeys: ['residential', 'residential', 'residential'],
    finish: style.accent === 'fins' ? 'timber-honey' : style.frame,
    faces: {
      front: {
        typical: [
          {
            module: style.accent === 'fins' ? 'fins' : 'curtain',
            width: style.accent === 'fins' ? 1.8 : 1.2,
          },
        ],
      },
      [side('left')]: {
        typical: [
          {
            module: style.accent === 'fins' ? 'fins' : 'curtain',
            width: style.accent === 'fins' ? 6.4 : 1.4,
          },
        ],
      },
    },
    roof: { type: 'parapet', parapet: 0.6, coping: 'metal-black' },
  };

  const lot: LotDef = {
    width: 18,
    depth: 32,
    patches: [
      { surface: 'lawn', x: -8.7, z: -7, width: 17.4, depth: 6.5 },
      { surface: 'paving', x: hand === 'left' ? -0.7 : -0.9, z: -7, width: 1.6, depth: 6.6 },
      { surface: 'lawn', x: -8.7, z: -31.7, width: 17.4, depth: 10.7 },
      { surface: 'deck', x: hand === 'left' ? -6.5 : -3.5, z: -29.5, width: 10, depth: 7.4 },
      { surface: 'pool', x: hand === 'left' ? -5.8 : -2.8, z: -28.8, width: 8.6, depth: 4.2 },
      { surface: 'paving', x: -8.7, z: -21, width: 0.6, depth: 14 },
    ],
    hedges: [
      { x: -8.6, z: -6.4, width: 4.2, depth: 0.8, height: 1.0 },
      { x: 4.4, z: -6.4, width: 4.2, depth: 0.8, height: 1.0 },
      { x: -8.6, z: -31.6, width: 17.2, depth: 0.9, height: 1.6 },
    ],
    walls: boundary(18, 32, [-1, 1]),
    trees: [
      { x: hand === 'left' ? 6.2 : -6.2, z: -3.4, height: 5.6 },
      { x: hand === 'left' ? 6.6 : -6.6, z: -25, height: 6.4 },
    ],
    lights: [
      { x: -1.2, z: -2.4 },
      { x: 1.2, z: -2.4 },
      { x: -1.2, z: -5.2 },
      { x: 1.2, z: -5.2 },
    ],
  };

  return {
    id: style.id,
    kind: 'villa',
    label: style.label,
    volumes: [ground, first, top, accent],
    lot,
    /*
     * The stair the accent tower announces: a dog-leg in the top box's back
     * corner, climbing from the ground floor through the first to the top.
     * A house, so no lift.
     */
    vertical: {
      stairs: [
        {
          id: 'stair',
          volume: 'top',
          through: ['ground', 'first'],
          x: near(-6.3, 3),
          z: -20.7,
          faces: 'front',
        },
      ],
    },
  };
}

/** Timber stair tower on the left, terraces stepping down to the right. */
export const VILLA_TIMBER = villa({
  id: 'villa-timber',
  label: 'Estate villa, timber stair',
  hand: 'left',
  accent: 'fins',
  frame: 'timber-honey',
});

/** Mirrored, with a glazed stair in a pale stone frame. */
export const VILLA_GLASS = villa({
  id: 'villa-glass',
  label: 'Estate villa, glass stair',
  hand: 'right',
  accent: 'glass',
  frame: 'stone-pale',
});

/** Timber stair again, but in a bronze-framed glass slot: the corner plot's villa. */
export const VILLA_BRONZE = villa({
  id: 'villa-bronze',
  label: 'Estate villa, bronze stair',
  hand: 'left',
  accent: 'glass',
  frame: 'metal-bronze',
});

/**
 * The gatehouse at the estate's mouth: a white guard lodge with a deep flat
 * canopy over the road, two tall stone gate piers, a beam across the top and
 * a barrier arm.
 */
export const ESTATE_GATEHOUSE: BuildingDesign = {
  id: 'estate-gatehouse',
  kind: 'civic',
  label: 'Estate gatehouse',
  volumes: [
    {
      id: 'lodge',
      x: 5,
      z: -10,
      width: 4.6,
      depth: 5,
      base: 0,
      storeys: ['residential'],
      finish: 'render-white',
      faces: {
        front: { typical: [{ module: 'window-tall', width: 2.8 }] },
        left: {
          typical: [
            { module: 'window-tall', width: 1.8 },
            wall(0.6),
            { module: 'door', width: 1.2, opens: 'gatehouse' },
          ],
        },
        back: { typical: [{ module: 'window', width: 1.6 }] },
      },
      roof: { type: 'overhang', parapet: 0.35, coping: 'metal-black' },
    },
  ],
  lot: {
    width: 20,
    depth: 14,
    patches: [
      { surface: 'driveway', x: -4.5, z: -14, width: 9, depth: 14 },
      { surface: 'paving', x: 4.5, z: -14, width: 5.5, depth: 14 },
      { surface: 'lawn', x: -10, z: -14, width: 5.5, depth: 14 },
    ],
    hedges: [{ x: -9.8, z: -12, width: 4.8, depth: 1, height: 1.2 }],
    walls: [
      /* Gate piers in pale stone, and the beam across the road that carries the estate's name board. */
      { x: -5.4, z: -6.5, width: 0.9, depth: 0.9, height: 5.2, finish: 'stone-pale' },
      { x: 4.5, z: -6.5, width: 0.9, depth: 0.9, height: 5.2, finish: 'stone-pale' },
      { x: -5.4, z: -6.4, width: 10.8, depth: 0.7, height: 0.7, finish: 'stone-pale', lift: 4.6 },
      { x: -2.5, z: -6.25, width: 5, depth: 0.08, height: 0.5, finish: 'metal-black', lift: 4.7 },
      /* The barrier arm, raised off the road so it does not block a walker. */
      { x: -4.2, z: -5.2, width: 8.4, depth: 0.1, height: 0.1, finish: 'paint-white', lift: 1.0 },
      { x: 3.9, z: -5.35, width: 0.4, depth: 0.4, height: 1.1, finish: 'metal-graphite' },
      /* Green-wall wings either side. */
      {
        x: -10,
        z: -6.4,
        width: 4.6,
        depth: 0.3,
        height: 1.9,
        finish: 'green-wall',
        piers: 2.3,
        pierFinish: 'render-white',
      },
    ],
    trees: [{ x: -7.4, z: -3, height: 6 }],
    lights: [
      { x: -4.8, z: -2 },
      { x: 4.8, z: -2 },
    ],
  },
};
