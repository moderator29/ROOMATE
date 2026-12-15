/**
 * Flat 3B's soft and organic things, from open libraries and refined to the
 * kit: plants, cushions, fruit, clothes, slippers, chairs. The coordinator's
 * rule (15 December): anything soft, organic or complex is a real scanned or
 * modelled piece, never code; code adds only the hard parts around it (a bowl,
 * a pot). Sizes are the real objects'.
 */

import { bowl } from './forms.ts';
import { mug } from './flat-kitchen.ts';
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
    'prop',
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
  sourced(
    'kit/kitchen/fruit-bowl-real',
    'Fruit bowl: apples, lemons and bananas',
    REG.kitchen,
    'prop-small',
    'surface',
    ['kitchen', 'food'],
    'On the dining table or the island, true scale',
    [
      { from: 'polyhaven', slug: 'food_apple_01', height: 0.075, at: [-0.05, 0.012, 0.03] },
      {
        from: 'polyhaven',
        slug: 'food_apple_01',
        height: 0.072,
        at: [0.04, 0.012, 0.045],
        turn: [0, 70, 0],
      },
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
    () => [bowl(0.14, 0.07, 0.006, 's:oak')],
  ),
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
  sourced(
    'kit/bath/laundry-basket',
    'Wicker laundry basket, lid off',
    REG.bath,
    'prop',
    'floor',
    ['bath', 'bedroom'],
    'In the bathroom corner or by the wardrobe, overflowing',
    [{ from: 'polyhaven', slug: 'wicker_basket_02', part: 'wicker_basket_02_base', height: 0.42 }],
  ),
  sourced(
    'kit/living/laundry-chair',
    'Clean laundry pile',
    REG.living,
    'prop-small',
    'surface',
    ['living', 'bedroom'],
    'On the armchair that nobody folds',
    [
      {
        from: 'sketchfab',
        uid: 'b22a278c882d4dd398bd3af3635ed804',
        height: 0.3,
        tint: { '*': 'oatmeal' },
      },
    ],
  ),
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
  sourced(
    'kit/bedroom/desk-chair',
    'Ergonomic desk chair, grey',
    REG.work,
    'furniture',
    'floor',
    ['bedroom', 'work'],
    'At a bedroom desk; a jacket can be slung over it',
    [{ from: 'sketchfab', uid: 'b228a29fa84544c2be501c295653ffe7', height: 1.1 }],
  ),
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
    'prop',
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
];
