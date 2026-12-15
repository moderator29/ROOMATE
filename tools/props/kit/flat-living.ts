/**
 * The flat: modern furniture, fittings and small things modelled by us for
 * Flat 3B and every home after it. Crisp manufactured forms only (cabinets,
 * shelving, appliances, fittings, frames); anything soft or organic comes
 * from Poly Haven or Sketchfab (`sourced.ts`). Sizes are the real products'.
 */

import { bookRow, frame } from './forms.ts';
import { disc, filleted, lathe, panel, place, puck, slab, sweep, type Part } from '../mesh.ts';
import { fronts, legs, recipe, REG } from './recipe.ts';
import type { KitRecipe } from './types.ts';

const flat = (
  ...args: Parameters<typeof recipe> extends [unknown, ...infer R] ? R : never
): KitRecipe => recipe('flat', ...args);
const { living: FURNITURE, decor: DECOR, tech: TECH, light: LIGHT } = REG;

const mediaUnit = flat(
  'kit/living/media-unit-oak',
  'Low media unit, oak',
  FURNITURE,
  'furniture',
  'floor',
  ['living'],
  'Under the TV in a living room: long, low, oak, on slim black legs',
  () => {
    const [w, h, d, lift] = [1.8, 0.4, 0.42, 0.14];
    return [
      place(slab([w, h, d - 0.018], 0.01, 's:oak', 2, 'x'), [0, lift + h / 2, -0.009]),
      ...fronts(w - 0.02, h - 0.03, 3, lift + h / 2, d / 2 - 0.018, 's:oak'),
      // Finger-pull grooves along each front's top edge.
      ...[-1, 0, 1].map((i) =>
        place(slab([0.16, 0.012, 0.006], 0.003, 'p:matte-black', 1), [
          i * 0.593,
          lift + h - 0.028,
          d / 2 + 0.002,
        ]),
      ),
      ...legs(w, d, lift, 0.09, 'p:matte-black'),
    ];
  },
);

const tvSlim = flat(
  'kit/living/tv-slim',
  'Slim TV, 55 inch',
  TECH,
  'prop',
  'surface',
  ['living'],
  'On the media unit or wall: a thin, nearly frameless panel with a soft dusk picture',
  () => {
    const [w, h, t] = [1.23, 0.71, 0.026];
    const lift = 0.07;
    return [
      place(slab([w, h, t], 0.005, 'p:gloss-black', 1), [0, lift + h / 2, 0]),
      // Thicker electronics block behind the lower half.
      place(slab([w * 0.6, h * 0.45, 0.04], 0.012, 'p:graphite', 2), [0, lift + h * 0.32, -0.03]),
      place(panel(w - 0.016, h - 0.016, 'label:art:7'), [0, lift + h / 2, t / 2 + 0.0008]),
      // Two blade feet.
      ...[-1, 1].map((s) =>
        place(
          sweep(
            filleted(
              [
                [0, lift + 0.02, -0.02],
                [0, 0.004, -0.05],
                [0, 0.004, 0.13],
              ],
              0.02,
              3,
            ),
            0.0055,
            'p:dark-steel',
            8,
          ),
          [s * (w / 2 - 0.12), 0, 0],
        ),
      ),
    ];
  },
);

const bookshelfLow = flat(
  'kit/living/bookshelf-low-oak',
  'Low bookshelf, oak, with books',
  FURNITURE,
  'furniture',
  'floor',
  ['living', 'bedroom'],
  'Against a living-room wall: two open bays of books and a vase on top',
  () => {
    const [w, h, d, t] = [1.2, 0.76, 0.32, 0.022];
    const shelf = (y: number): Part =>
      place(slab([w - t * 2, t, d - 0.01], 0.004, 's:oak', 1, 'x'), [0, y, 0.005]);
    return [
      place(slab([t, h, d], 0.006, 's:oak', 2, 'y'), [-w / 2 + t / 2, h / 2, 0]),
      place(slab([t, h, d], 0.006, 's:oak', 2, 'y'), [w / 2 - t / 2, h / 2, 0]),
      place(slab([w, t, d], 0.006, 's:oak', 2, 'x'), [0, h - t / 2, 0]),
      shelf(0.06 + t / 2),
      shelf(h / 2),
      place(slab([w - t * 2, h - 0.06, 0.01], 0.002, 's:oak', 1, 'y'), [
        0,
        0.03 + (h - 0.06) / 2,
        -d / 2 + 0.005,
      ]),
      place(slab([w - t * 2, 0.06, 0.02], 0.004, 'p:matte-black', 1), [0, 0.03, d / 2 - 0.03]),
      ...bookRow(0.52, 0.27, 0.2, 5, [-0.25, 0.06 + t, 0.02]),
      ...bookRow(0.36, 0.24, 0.19, 6, [0.32, h / 2 + t / 2, 0.02]),
      ...bookRow(0.3, 0.25, 0.2, 6, [-0.37, h / 2 + t / 2, 0.02]),
      place(
        lathe(
          [
            [0, 0],
            [0.05, 0],
            [0.07, 0.06],
            [0.06, 0.15],
            [0.03, 0.2],
            [0.032, 0.23],
            [0.025, 0.23],
            [0, 0.21],
          ],
          20,
          'p:terracotta',
        ),
        [0.36, h, 0],
      ),
    ];
  },
);

const ledStrip = flat(
  'kit/living/led-strip',
  'LED strip in an aluminium channel, 1 m',
  LIGHT,
  'prop-small',
  'wall',
  ['living', 'kitchen', 'bedroom'],
  'Under wall cabinets, behind the TV or along a shelf: a warm line of light',
  () => [
    place(slab([1, 0.012, 0.018], 0.003, 'p:brushed-steel', 1, 'x'), [0, 0.006, 0]),
    place(slab([0.994, 0.004, 0.012], 0.002, 'p:led-warm', 1), [0, 0.0005, 0]),
  ],
);

const pendantDome = flat(
  'kit/kitchen/pendant-dining',
  'Pendant lamp, matte black dome',
  LIGHT,
  'prop-small',
  'ceiling',
  ['kitchen', 'living', 'cafe'],
  'Over an island or a dining table, in a row of two or three',
  () => {
    const drop = 0.9;
    // Profiles run from the bottom outwards and up, with the outside on their right.
    const outer: [number, number][] = [
      [0.168, 0],
      [0.172, 0.002],
      [0.17, 0.006],
      [0.15, 0.04],
      [0.1, 0.11],
      [0.05, 0.17],
      [0.03, 0.2],
      [0.018, 0.2],
    ];
    const inner: [number, number][] = [
      [0.018, 0.192],
      [0.048, 0.165],
      [0.097, 0.108],
      [0.146, 0.04],
      [0.165, 0.004],
      [0.168, 0],
    ];
    return [
      lathe(outer, 28, 'p:matte-black'),
      lathe(inner, 28, 'p:warm-white'),
      place(
        lathe(
          [
            [0, 0],
            [0.03, 0.01],
            [0.032, 0.05],
            [0.02, 0.09],
            [0, 0.1],
          ],
          16,
          'p:warm-light',
        ),
        [0, 0.04, 0],
      ),
      place(
        sweep(
          [
            [0, 0.2, 0],
            [0, drop, 0],
          ],
          0.003,
          'p:matte-black',
          6,
        ),
        [0, 0, 0],
      ),
      place(puck(0.05, 0.025, 0.006, 'p:matte-black', 20), [0, drop, 0]),
    ];
  },
);

const pendantGlobe = flat(
  'kit/living/pendant-globe',
  'Pendant lamp, opal glass globe with brass',
  LIGHT,
  'prop-small',
  'ceiling',
  ['living', 'bedroom', 'cafe'],
  'A soft glowing globe over a dining table, a bed corner or a café counter',
  () => {
    const drop = 0.8;
    const r = 0.13;
    const globe: [number, number][] = [];
    for (let i = 0; i <= 12; i += 1) {
      const a = -Math.PI / 2 + (i / 12) * Math.PI * 0.92;
      globe.push([Math.cos(a) * r, r + Math.sin(a) * r]);
    }
    return [
      lathe([[0, 0], ...globe.slice(1)], 24, 'p:warm-light'),
      place(
        lathe(
          [
            [0.035, 0],
            [0.04, 0.005],
            [0.04, 0.04],
            [0.02, 0.05],
            [0, 0.05],
          ],
          18,
          'p:brass',
        ),
        [0, r * 2 - 0.01, 0],
      ),
      sweep(
        [
          [0, r * 2 + 0.04, 0],
          [0, drop, 0],
        ],
        0.003,
        'p:matte-black',
        6,
      ),
      place(puck(0.05, 0.022, 0.006, 'p:brass', 20), [0, drop, 0]),
    ];
  },
);

function wallArt(
  id: string,
  name: string,
  cell: number,
  size: [number, number],
  frameMaterial: string,
): KitRecipe {
  return flat(
    id,
    name,
    DECOR,
    'prop',
    'wall',
    ['living', 'bedroom', 'hall'],
    'A framed print for a wall, with a mount',
    () => {
      const [w, h] = size;
      const rail = 0.022;
      const depth = 0.028;
      return [
        ...frame(w, h, rail, depth, frameMaterial).map((part) => place(part, [0, h / 2, 0])),
        place(slab([w - rail * 2, h - rail * 2, 0.006], 0.001, 'p:paper', 1), [0, h / 2, -0.004]),
        place(panel(w - rail * 2 - 0.1, h - rail * 2 - 0.1, `label:art:${String(cell)}`), [
          0,
          h / 2,
          -0.0005,
        ]),
      ];
    },
  );
}

const clock = flat(
  'kit/living/wall-clock',
  'Wall clock, oak rim',
  DECOR,
  'prop',
  'wall',
  ['living', 'kitchen'],
  'A quiet round clock over a kitchen table or a desk',
  () => {
    const r = 0.16;
    return [
      place(
        lathe(
          [
            [0, 0],
            [r - 0.012, 0],
            [r, 0.008],
            [r, 0.03],
            [r - 0.012, 0.038],
            [r - 0.016, 0.034],
            [0, 0.034],
          ],
          40,
          's:oak',
          { grain: 'x' },
        ),
        [0, r, 0],
        [90, 0, 0],
      ),
      place(disc(r - 0.014, 'label:art:4', 40), [0, r, 0.0345]),
    ];
  },
);

export const FLAT_RECIPES: readonly KitRecipe[] = [
  mediaUnit,
  tvSlim,
  bookshelfLow,
  ledStrip,
  pendantDome,
  pendantGlobe,
  wallArt('kit/living/print-arches', 'Framed print, arches, oak frame', 0, [0.5, 0.7], 's:oak'),
  wallArt(
    'kit/living/print-landscape',
    'Framed print, landscape, black frame',
    1,
    [0.7, 0.5],
    'p:matte-black',
  ),
  wallArt('kit/living/print-leaf', 'Framed print, leaf, oak frame', 2, [0.4, 0.5], 's:oak'),
  wallArt(
    'kit/living/print-blocks',
    'Framed print, abstract, white frame',
    3,
    [0.6, 0.8],
    'p:warm-white',
  ),
  clock,
];
