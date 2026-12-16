/**
 * Flat 3B's soft and organic things, from open libraries and refined to the
 * kit: plants, cushions, fruit, clothes, slippers, chairs. The coordinator's
 * rule (15 December): anything soft, organic or complex is a real scanned or
 * modelled piece, never code; code adds only the hard parts around it (a bowl,
 * a pot). Sizes are the real objects'.
 */

import { bowl } from './forms.ts';
import { mug } from './flat-kitchen.ts';
import { ribbedPlanter } from './flat-luxe.ts';
import { lathe, place, puck, type Part } from '../mesh.ts';
import { REG } from './recipe.ts';
import type { KitExisting, KitSourced, SourcePiece } from './types.ts';

const sourced = (
  id: string,
  name: string,
  register: readonly [string, string],
  kind: KitSourced['kind'],
  mount: KitSourced['mount'],
  tags: readonly string[],
  use: string,
  pieces: readonly SourcePiece[],
  extra?: () => Part[],
): KitSourced => ({
  id,
  name,
  group: 'flat',
  register,
  kind,
  mount,
  tags,
  use,
  source: 'sourced',
  pieces,
  ...(extra ? { extra } : {}),
});

const existing = (
  id: string,
  name: string,
  register: readonly [string, string],
  kind: KitExisting['kind'],
  mount: KitExisting['mount'],
  tags: readonly string[],
  use: string,
  gallery: string,
): KitExisting => ({
  id,
  name,
  group: 'flat',
  register,
  kind,
  mount,
  tags,
  use,
  source: 'existing',
  gallery,
});

/** A plain turned planter with a soil top, for plants that come without a pot. */
function planter(radius: number, height: number, material: string): Part[] {
  return [
    lathe(
      [
        [0, 0],
        [radius * 0.82, 0],
        [radius * 0.86, 0.01],
        [radius, height - 0.012],
        [radius - 0.006, height],
        [radius - 0.014, height - 0.006],
        [radius - 0.016, height - 0.03],
        [0, height - 0.03],
      ],
      28,
      material,
    ),
    place(
      lathe(
        [
          [0, 0],
          [radius - 0.016, 0],
          [0, 0.004],
        ],
        20,
        'p:soil',
      ),
      [0, height - 0.03, 0],
    ),
  ];
}

export const FLAT_SOURCED: readonly (KitSourced | KitExisting)[] = [
  sourced(
    'kit/living/cushions-mixed',
    'Cushions, two weaves, sage and oatmeal',
    REG.living,
    'prop-small',
    'surface',
    ['living', 'bedroom'],
    'On the sofa, one dented, one on the floor; placed one by one',
    [
      { from: 'polyhaven', slug: 'throw_pillows_01', tint: { '*': 'oatmeal' }, at: [-0.25, 0, 0] },
      {
        from: 'polyhaven',
        slug: 'throw_pillows_01',
        tint: { '*': 'sage' },
        at: [0.25, 0, 0.02],
        turn: [0, 12, 0],
      },
    ],
  ),
  sourced(
    'kit/living/plant-monstera',
    'Monstera in a stone pot',
    REG.living,
    'furniture',
    'floor',
    ['living', 'plant'],
    'A large leafy floor plant by the window or the sofa',
    [{ from: 'sketchfab', uid: 'cb9396f16eef466cad54761c99f64d50', height: 1.15 }],
  ),
  sourced(
    'kit/bedroom/plant-bedroom',
    'Snake plant in a white pot',
    REG.bedroom,
    'prop-small',
    'floor',
    ['bedroom', 'plant'],
    'In a bedroom corner or by the hall mirror',
    [{ from: 'sketchfab', uid: 'b7d6a29c6a5342a5823bde8bf9be81dc', height: 0.8 }],
  ),
  sourced(
    'kit/living/succulent-row',
    'Three succulents in mismatched pots',
    REG.living,
    'prop-small',
    'surface',
    ['living', 'plant'],
    'On the windowsill',
    [
      {
        from: 'polyhaven',
        slug: 'cheiridopsis_succulent',
        part: 'cheiridopsis_succulent_a',
        height: 0.07,
        at: [-0.14, 0.08, 0],
      },
      {
        from: 'polyhaven',
        slug: 'cheiridopsis_succulent',
        part: 'cheiridopsis_succulent_b',
        height: 0.06,
        at: [0, 0.1, 0],
      },
      {
        from: 'polyhaven',
        slug: 'cheiridopsis_succulent',
        part: 'cheiridopsis_succulent_c',
        height: 0.07,
        at: [0.14, 0.07, 0],
      },
    ],
    () => [
      ...planter(0.05, 0.08, 'p:terracotta').map((part) => place(part, [-0.14, 0, 0])),
      ...planter(0.045, 0.1, 'p:warm-white').map((part) => place(part, [0, 0, 0])),
      ...planter(0.055, 0.07, 'p:sage').map((part) => place(part, [0.14, 0, 0])),
    ],
  ),
  sourced(
    'kit/hall/mug-planter',
    'A mug used as a plant pot',
    REG.hall,
    'prop-small',
    'surface',
    ['hall', 'balcony', 'plant'],
    'On the balcony ledge: a succulent in an old mug',
    [
      {
        from: 'polyhaven',
        slug: 'cheiridopsis_succulent',
        part: 'cheiridopsis_succulent_b',
        height: 0.06,
        at: [0, 0.075, 0],
      },
    ],
    () => [...mug('p:ink-blue'), place(puck(0.037, 0.005, 0.002, 'p:soil', 16), [0, 0.074, 0])],
  ),
  {
    ...sourced(
      'kit/kitchen/fruit-bowl-real',
      'Fruit bowl: apples, lemons and bananas',
      REG.kitchen,
      'prop',
      'surface',
      ['kitchen', 'food'],
      'On the dining table or the island, true scale',
      [
        { from: 'polyhaven', slug: 'food_apple_01', height: 0.075, at: [-0.03, 0.012, 0.04] },
        {
          from: 'polyhaven',
          slug: 'lemon',
          height: 0.06,
          at: [0.02, 0.014, -0.05],
          turn: [0, 0, 90],
        },
        {
          from: 'polyhaven',
          slug: 'bananas',
          part: 'bananas_c',
          height: 0.06,
          at: [-0.01, 0.06, 0],
          turn: [0, 30, 0],
        },
      ],
      () => [bowl(0.14, 0.07, 0.006, 's:oak', 16)],
    ),
    // Four fruit scans, each with its own maps: small maps keep the bowl inside its budget.
    textureSize: 256,
  },
  sourced(
    'kit/living/fruit-wilted',
    'Fruit bowl with two bananas going brown',
    REG.living,
    'prop-small',
    'surface',
    ['living', 'kitchen', 'food'],
    'On the coffee table or the counter',
    [
      {
        from: 'polyhaven',
        slug: 'bananas',
        part: 'bananas_bunch',
        height: 0.06,
        at: [0, 0.012, 0],
        tint: { '*': 'crust' },
      },
    ],
    () => [bowl(0.12, 0.05, 0.006, 'p:warm-white')],
  ),
  {
    ...sourced(
      'kit/bath/laundry-basket',
      'Wicker laundry basket, lid off',
      REG.bath,
      'prop',
      'floor',
      ['bath', 'bedroom'],
      'In the bathroom corner or by the wardrobe, overflowing',
      [
        {
          from: 'polyhaven',
          slug: 'wicker_basket_02',
          part: 'wicker_basket_02_base',
          height: 0.42,
        },
      ],
    ),
    // The wicker's textures at 1024 px push it past the prop download budget.
    textureSize: 512,
  },

  sourced(
    'kit/living/slippers-pair',
    'House slippers, a pair',
    REG.living,
    'prop-small',
    'floor',
    ['living', 'bedroom'],
    'Kicked off under the coffee table, or paired by the bed',
    [
      {
        from: 'sketchfab',
        uid: 'ac25fc96e7ff4c138d8503b1072b7ea3',
        height: 0.09,
        tint: { '*': 'greige' },
      },
    ],
  ),
  {
    ...sourced(
      'kit/bedroom/desk-chair',
      'Ergonomic desk chair, grey',
      REG.work,
      'furniture',
      'floor',
      ['bedroom', 'work'],
      'At a bedroom desk; a jacket can be slung over it',
      [{ from: 'sketchfab', uid: 'b228a29fa84544c2be501c295653ffe7', height: 1.1 }],
    ),
    // The scan's textures at 1024 px push it past the furniture download budget.
    textureSize: 512,
  },
  sourced(
    'kit/bedroom/throne-chair',
    'Executive chair, black leather',
    REG.work,
    'furniture',
    'floor',
    ['bedroom', 'work'],
    "The Boss's desk chair, set like a throne",
    [{ from: 'sketchfab', uid: '9f95348e7bb74f8abbce55344a5ce70b', height: 1.2 }],
  ),
  sourced(
    'kit/bath/plant-bath',
    'Fern for the bathroom',
    REG.bath,
    'prop-small',
    'surface',
    ['bath', 'plant'],
    'A fern that loves the steam',
    [{ from: 'polyhaven', slug: 'fern_02', part: 'fern_02_a', height: 0.45, at: [0, 0.17, 0] }],
    () => [
      ...planter(0.14, 0.2, 'p:clay'),
      place(puck(0.124, 0.01, 0.003, 'p:soil', 24), [0, 0.165, 0]),
    ],
  ),
  sourced(
    'kit/living/plant-calathea',
    'Calathea in a pot',
    REG.living,
    'prop-small',
    'floor',
    ['living', 'plant'],
    'A low leafy plant by the sofa',
    [
      {
        from: 'polyhaven',
        slug: 'calathea_orbifolia_01',
        part: 'calathea_orbifolia_01_a',
        height: 0.5,
        at: [0, 0.21, 0],
      },
    ],
    () => [
      ...planter(0.13, 0.24, 'p:warm-white'),
      place(puck(0.114, 0.01, 0.003, 'p:soil', 24), [0, 0.205, 0]),
    ],
  ),
  sourced(
    'kit/living/plant-money-tree',
    'Money tree in a pot',
    REG.living,
    'furniture',
    'floor',
    ['living', 'plant'],
    'A medium floor plant',
    [
      {
        from: 'polyhaven',
        slug: 'pachira_aquatica_01',
        part: 'pachira_aquatica_01_bark_a,pachira_aquatica_01_leaves_a',
        height: 1.2,
        at: [0, 0.29, 0],
      },
    ],
    () => [
      ...planter(0.17, 0.32, 'p:stone'),
      place(puck(0.154, 0.01, 0.003, 'p:soil', 24), [0, 0.285, 0]),
    ],
  ),
  existing(
    'kit/bedroom/slippers-bed',
    'House slippers by the bed',
    REG.bedroom,
    'prop-small',
    'floor',
    ['bedroom'],
    'Paired by the bed; the same pair as the living room',
    'kit-living-slippers-pair',
  ),
  {
    ...sourced(
      'kit/luxe/rattan-sofa',
      'Woven outdoor sofa with cushions',
      REG.hall,
      'furniture',
      'floor',
      ['luxe', 'terrace', 'balcony'],
      'Under the pergola on the roof terrace',
      [
        {
          from: 'sketchfab',
          uid: 'e8ffe7c914b24d3488cd1636902d72dd',
          height: 0.8,
          turn: [0, -90, 0],
        },
      ],
    ),
    // Scan textures at 1024 px overrun the download budget.
    textureSize: 512,
  },
  {
    ...sourced(
      'kit/luxe/rattan-armchair',
      'Woven outdoor armchair with a cushion',
      REG.hall,
      'furniture',
      'floor',
      ['luxe', 'terrace', 'balcony'],
      'Beside the woven sofa, angled in',
      [{ from: 'sketchfab', uid: '7e6a2bd7e4f7459c9c799f3733545b8c', height: 0.8 }],
    ),
    // Scan textures at 1024 px overrun the download budget.
    textureSize: 512,
  },
  {
    ...sourced(
      'kit/luxe/lounge-chair-velvet',
      'Lounge chair, sage velvet, slim oak-tone legs',
      REG.bedroom,
      'furniture',
      'floor',
      ['luxe', 'bedroom', 'dressing', 'living'],
      'At the vanity desk or a reading corner',
      [
        {
          from: 'sketchfab',
          uid: '5a45cfb8abb04d7cbcf147c6eb76f23d',
          height: 0.72,
          tint: { Velvet: 'deep-sage', 'Material.008': 'brass' },
          // The scan's legs read as long sticks: about 30% shorter.
          legs: { fraction: 0.36, scale: 0.7 },
        },
      ],
    ),
    // Scan textures at 1024 px overrun the download budget.
    textureSize: 512,
  },
  {
    ...sourced(
      'kit/luxe/palm-potted',
      'Areca palm in a pot',
      REG.living,
      'tree',
      'floor',
      ['luxe', 'living', 'plant', 'terrace'],
      'Tall green in a corner, by the glass or on the terrace',
      [{ from: 'sketchfab', uid: '92f75abd656049608248cf76a8c88136', height: 1.7 }],
    ),
    // Scan textures at 1024 px overrun the download budget.
    textureSize: 512,
  },
  {
    ...sourced(
      'kit/luxe/palm-bamboo-planter',
      'Bamboo palm in a tall stone planter',
      REG.living,
      'building',
      'floor',
      ['luxe', 'living', 'plant', 'hall'],
      'A pair either side of the foyer or the terrace doors',
      [
        {
          from: 'sketchfab',
          uid: '395858acaf8b40d5ad72f07e645fe7ef',
          height: 1.3,
          at: [0, 0.57, 0],
        },
      ],
      () => planter(0.27, 0.6, 's:concrete:stone'),
    ),
    // Twelve leaf materials: small maps keep it light. The intake's tree-budget simplify
    // stops on an assertion in this scan, so it is taken in whole on the building budget.
    textureSize: 256,
  },
  {
    ...sourced(
      'kit/luxe/plant-bird-of-paradise',
      'Bird of paradise in a ceramic pot',
      REG.living,
      'tree',
      'floor',
      ['luxe', 'living', 'plant', 'bedroom'],
      'Big broad leaves beside the sofa or the bed',
      [{ from: 'sketchfab', uid: '63355803f8ec4f4e84ebae2fb7d7265a', height: 1.5 }],
    ),
    // Scan textures at 1024 px overrun the download budget.
    textureSize: 512,
  },
  sourced(
    'kit/luxe/planter-tall-fern',
    'Tall ribbed planter with a fern',
    REG.living,
    'prop',
    'floor',
    ['luxe', 'living', 'plant', 'terrace'],
    'The planted option: by a sofa, a bath or the terrace doors',
    [{ from: 'polyhaven', slug: 'fern_02', part: 'fern_02_a', height: 0.42, at: [0, 0.7, 0] }],
    ribbedPlanter,
  ),
];
