/**
 * Flat 3B's bathroom, bedrooms and hall, modelled by us: the vanity, mirrors,
 * towel rail and shower glass; bedside tables, the wardrobe, the desk and its
 * screens; coat hooks, the key bowl, the umbrella stand and the balcony.
 * Hard, manufactured forms only; real product sizes.
 */

import { barHandle, bottle, bowl } from './forms.ts';
import { cable, phone } from './flat-living-small.ts';
import {
  disc,
  filleted,
  lathe,
  panel,
  place,
  puck,
  slab,
  sweep,
  type Part,
  type Vec3,
} from '../mesh.ts';
import { fronts, legs, recipe, REG } from './recipe.ts';
import type { KitRecipe } from './types.ts';

const r =
  (
    register: readonly [string, string],
    tags: readonly string[],
  ): ((
    id: string,
    name: string,
    kind: KitRecipe['kind'],
    mount: KitRecipe['mount'],
    use: string,
    build: () => Part[],
  ) => KitRecipe) =>
  (id, name, kind, mount, use, build) =>
    recipe('flat', id, name, register, kind, mount, tags, use, build);

const bath = r(REG.bath, ['bath']);
const bed = r(REG.bedroom, ['bedroom']);
const work = r(REG.work, ['bedroom', 'work']);
const hall = r(REG.hall, ['hall']);

/** A folded towel: a soft slab with rounded folds, worn in terry. */
function towel(size: Vec3, colour: string): Part {
  return slab(size, Math.min(size[1], size[2]) * 0.45, `s:terry:${colour}`, 3);
}

/** A towel hung over a bar: a flat band draped down both sides. */
function drapedTowel(width: number, drop: number, colour: string, at: Vec3): Part {
  return place(
    sweep(
      filleted(
        [
          [0, -drop, 0.012],
          [0, 0, 0.012],
          [0, 0, -0.012],
          [0, -drop * 0.8, -0.014],
        ],
        0.012,
        4,
      ),
      [
        [-width / 2, -0.004],
        [width / 2, -0.004],
        [width / 2, 0.004],
        [-width / 2, 0.004],
      ],
      `s:terry:${colour}`,
    ),
    at,
    [0, 90, 0],
  );
}

const vanity = bath(
  'kit/bath/vanity-oak',
  'Wall vanity, oak, with a ceramic basin',
  'furniture',
  'wall',
  'Under the bathroom mirror',
  () => {
    const [w, d] = [0.8, 0.46];
    const y0 = 0.42;
    return [
      place(slab([w, 0.4, d], 0.008, 's:oak', 2, 'x'), [0, y0 + 0.2, 0]),
      ...fronts(w - 0.01, 0.36, 2, y0 + 0.2, d / 2 - 0.018, 's:oak', 'x'),
      place(slab([0.18, 0.01, 0.006], 0.003, 'p:matte-black', 1), [0, y0 + 0.37, d / 2 + 0.002]),
      // Basin: a soft-cornered ceramic tray sitting on the top.
      place(slab([0.6, 0.12, 0.42], 0.04, 'p:porcelain', 3), [0, y0 + 0.46, 0.01]),
      place(slab([0.5, 0.02, 0.3], 0.035, 'p:warm-white', 3), [0, y0 + 0.512, 0.02]),
      place(puck(0.018, 0.004, 0.002, 'p:chrome', 14), [0, y0 + 0.522, 0.03]),
      place(
        lathe(
          [
            [0, 0],
            [0.022, 0],
            [0.022, 0.012],
            [0.014, 0.02],
            [0.012, 0.2],
            [0, 0.2],
          ],
          16,
          'p:chrome',
        ),
        [0, y0 + 0.52, -0.17],
      ),
      sweep(
        filleted(
          [
            [0, y0 + 0.71, -0.17],
            [0, y0 + 0.72, -0.07],
            [0, y0 + 0.69, -0.05],
          ],
          0.03,
          4,
        ),
        0.01,
        'p:chrome',
        12,
      ),
      place(slab([0.012, 0.012, 0.07], 0.005, 'p:chrome', 1), [0, y0 + 0.73, -0.2]),
    ];
  },
);

const mirrorRound = bath(
  'kit/bath/mirror-round',
  'Round mirror, brass rim, back-lit',
  'prop-small',
  'wall',
  'Over the vanity, or by the front door',
  () => [
    place(
      lathe(
        [
          [0, 0],
          [0.33, 0],
          [0.34, 0.006],
          [0.34, 0.024],
          [0.33, 0.03],
          [0, 0.03],
        ],
        48,
        'p:brass',
      ),
      [0, 0.34, 0],
      [90, 0, 0],
    ),
    place(disc(0.325, 'p:mirror', 48), [0, 0.34, 0.0305]),
    place(
      lathe(
        [
          [0.3, 0],
          [0.31, 0],
          [0.31, 0.01],
          [0.3, 0.01],
        ],
        48,
        'p:warm-light',
      ),
      [0, 0.34, -0.012],
      [90, 0, 0],
    ),
  ],
);

const towelRail = bath(
  'kit/bath/towel-rail-heated',
  'Heated towel rail with towels',
  'prop',
  'wall',
  'On the bathroom wall; three towels, one fallen to the floor',
  () => {
    const [w, h] = [0.5, 0.9];
    const out: Part[] = [];
    for (const s of [-1, 1])
      out.push(
        sweep(
          [
            [(s * w) / 2, 0.15, 0.05],
            [(s * w) / 2, 0.15 + h, 0.05],
          ],
          0.014,
          'p:chrome',
          12,
        ),
      );
    for (let i = 0; i < 8; i += 1)
      out.push(
        sweep(
          [
            [-w / 2, 0.2 + i * 0.11, 0.05],
            [w / 2, 0.2 + i * 0.11, 0.05],
          ],
          0.009,
          'p:chrome',
          10,
        ),
      );
    for (const s of [-1, 1])
      for (const y of [0.25, 0.95])
        out.push(
          sweep(
            [
              [(s * w) / 2, y, 0.05],
              [(s * w) / 2, y, 0],
            ],
            0.008,
            'p:chrome',
            8,
          ),
        );
    out.push(drapedTowel(0.42, 0.32, 'oatmeal', [0, 0.97, 0.05]));
    out.push(drapedTowel(0.38, 0.26, 'sage', [0.0, 0.53, 0.05]));
    out.push(place(towel([0.5, 0.06, 0.32], 'cream'), [0.1, 0.03, 0.35], [0, 18, 4]));
    return out;
  },
);

const showerScreen = bath(
  'kit/bath/shower-screen',
  'Walk-in shower glass, black frame',
  'furniture',
  'floor',
  'Beside the tray in the bathroom',
  () => [
    place(slab([0.9, 1.95, 0.008], 0.002, 'glass', 1), [0, 0.04 + 0.975, 0]),
    place(slab([0.9, 0.04, 0.03], 0.006, 'p:matte-black', 1), [0, 0.02, 0]),
    place(slab([0.02, 1.95, 0.03], 0.006, 'p:matte-black', 1), [-0.44, 0.04 + 0.975, 0]),
    sweep(
      [
        [0.44, 1.98, 0],
        [0.44, 1.98, -0.9],
      ],
      0.009,
      'p:matte-black',
      10,
    ),
  ],
);

const toothbrushes = bath(
  'kit/bath/toothbrush-cups',
  'Toothbrush cups, one crammed',
  'prop-small',
  'surface',
  'On the basin: four cups, one with five brushes',
  () => {
    const colours = ['p:sage', 'p:clay', 'p:warm-white', 'p:soft-blue'];
    const brushColours = ['p:warm-white', 'p:terracotta', 'p:ink-blue', 'p:apple', 'p:lemon'];
    const out: Part[] = [];
    colours.forEach((colour, i) => {
      const x = -0.1 + i * 0.065;
      out.push(
        place(
          lathe(
            [
              [0, 0],
              [0.028, 0],
              [0.032, 0.1],
              [0.029, 0.1],
              [0.025, 0.006],
              [0, 0.006],
            ],
            16,
            colour,
          ),
          [x, 0, 0],
        ),
      );
      const count = i === 1 ? 5 : 1;
      for (let b = 0; b < count; b += 1) {
        const a = (b / count) * Math.PI * 2 + i;
        const tip: Vec3 = [x + Math.cos(a) * 0.03, 0.19, Math.sin(a) * 0.03];
        out.push(
          sweep(
            [[x + Math.cos(a) * 0.008, 0.01, Math.sin(a) * 0.008], tip],
            0.0045,
            brushColours[(i + b) % brushColours.length] ?? 'p:warm-white',
            6,
          ),
        );
        out.push(
          place(slab([0.012, 0.025, 0.01], 0.003, 'p:warm-white', 1), [
            tip[0],
            tip[1] + 0.01,
            tip[2],
          ]),
        );
      }
    });
    return out;
  },
);

const toothpaste = bath(
  'kit/bath/toothpaste-squeezed',
  'Toothpaste tube, squeezed in the middle',
  'prop-small',
  'surface',
  'On the basin edge',
  () => [
    place(
      lathe(
        [
          [0, 0],
          [0.018, 0],
          [0.018, 0.08],
          [0.012, 0.1],
          [0.016, 0.14],
          [0.004, 0.165],
          [0, 0.166],
        ],
        14,
        'p:warm-white',
      ),
      [0, 0.01, 0],
      [0, 0, -90],
      [1, 1, 0.55],
    ),
    place(puck(0.012, 0.018, 0.004, 'p:terracotta', 14), [-0.0, 0.01, 0], [0, 0, 90]),
  ],
);

const soap = bath(
  'kit/bath/soap-dispenser',
  'Pump soap dispenser, ceramic',
  'prop-small',
  'surface',
  'On the basin; a little puddle (decal) under it',
  () => [
    lathe(
      [
        [0, 0],
        [0.034, 0],
        [0.038, 0.01],
        [0.038, 0.1],
        [0.026, 0.13],
        [0.012, 0.135],
        [0, 0.135],
      ],
      22,
      'p:sage',
    ),
    place(
      lathe(
        [
          [0, 0],
          [0.01, 0],
          [0.01, 0.03],
          [0, 0.03],
        ],
        10,
        'p:brass',
      ),
      [0, 0.135, 0],
    ),
    place(slab([0.05, 0.012, 0.014], 0.004, 'p:brass', 1), [0.015, 0.17, 0]),
  ],
);

const mirrorCabinet = bath(
  'kit/bath/mirror-cabinet',
  'Mirror cabinet, door ajar, shelves crammed',
  'prop',
  'wall',
  'Over the basin',
  () => {
    const [w, h, d] = [0.6, 0.7, 0.14];
    const out: Part[] = [
      // An open carcass: back, sides, top and bottom, so the shelves inside show.
      place(slab([w, h, 0.012], 0.003, 'p:warm-white', 1), [0, h / 2, -d / 2 + 0.006]),
      ...[-1, 1].map((s) =>
        place(slab([0.016, h, d], 0.004, 'p:warm-white', 2), [s * (w / 2 - 0.008), h / 2, 0]),
      ),
      ...[0.008, h - 0.008].map((y) =>
        place(slab([w, 0.016, d], 0.004, 'p:warm-white', 2), [0, y, 0]),
      ),
      ...[0.24, 0.47].map((y) =>
        place(slab([w - 0.03, 0.01, d - 0.03], 0.002, 'glass', 1), [0, y, 0]),
      ),
    ];
    const bottles = ['p:soft-blue', 'p:clay', 'p:warm-white', 'p:sage', 'p:ochre', 'p:terracotta'];
    bottles.forEach((colour, i) => {
      const shelf = i < 3 ? 0.245 : 0.475;
      out.push(
        ...bottle(0.02 + (i % 2) * 0.006, 0.1 + (i % 3) * 0.03, colour, 'p:warm-white', {
          capHeight: 0.02,
        }).map((part) => place(part, [-0.17 + (i % 3) * 0.12, shelf + 0.005, 0])),
      );
    });
    // The mirrored door, swung open about 40 degrees on its left hinge.
    const door = [
      place(slab([w, h, 0.02], 0.006, 'p:warm-white', 2), [w / 2, h / 2, 0.01]),
      place(panel(w - 0.02, h - 0.02, 'p:mirror'), [w / 2, h / 2, 0.0205]),
    ];
    out.push(...door.map((part) => place(part, [-w / 2, 0, d / 2], [0, -40, 0])));
    return out;
  },
);

const shampoo = bath(
  'kit/bath/shampoo-row',
  'Shampoo bottles, all different',
  'prop-small',
  'surface',
  'On the shower ledge, half empty',
  () => {
    const specs: [number, number, string, string][] = [
      [0.03, 0.22, 'p:warm-white', 'p:matte-black'],
      [0.026, 0.19, 'p:sage', 'p:warm-white'],
      [0.034, 0.24, 'p:clay', 'p:charcoal'],
      [0.024, 0.16, 'p:soft-blue', 'p:warm-white'],
      [0.028, 0.2, 'p:charcoal', 'p:brass'],
    ];
    return specs.flatMap(([radius, height, body, cap], i) =>
      bottle(radius, height, body, cap, { neck: radius * 0.6, capHeight: 0.03 }).map((part) =>
        place(part, [-0.16 + i * 0.075, 0, (i % 2) * 0.02]),
      ),
    );
  },
);

const toiletRolls = bath(
  'kit/bath/toilet-roll-tower',
  'Tower of toilet rolls, an empty roll on top',
  'prop-small',
  'floor',
  'Beside the toilet: nobody changed the roll',
  () => {
    const roll = (full: boolean): Part =>
      lathe(
        full
          ? [
              [0.022, 0],
              [0.055, 0],
              [0.058, 0.004],
              [0.058, 0.096],
              [0.055, 0.1],
              [0.022, 0.1],
            ]
          : [
              [0.022, 0],
              [0.024, 0],
              [0.024, 0.1],
              [0.022, 0.1],
            ],
        22,
        full ? 'p:paper' : 'p:cardboard',
      );
    const out: Part[] = [0, 1, 2, 3].map((i) =>
      place(roll(true), [Math.sin(i) * 0.004, i * 0.1, 0], [0, i * 30, 0]),
    );
    out.push(place(roll(true), [0.12, 0, 0.02]));
    // The empty one, abandoned on top of the tower.
    out.push(place(roll(false), [0.01, 0.42, -0.01], [0, 0, 88]));
    return out;
  },
);

const toiletBrush = bath(
  'kit/bath/toilet-brush',
  'Toilet brush in its holder',
  'prop-small',
  'floor',
  'Beside the toilet',
  () => [
    lathe(
      [
        [0, 0],
        [0.05, 0],
        [0.052, 0.01],
        [0.05, 0.13],
        [0.047, 0.13],
        [0.046, 0.012],
        [0, 0.012],
      ],
      22,
      'p:matte-black',
    ),
    sweep(
      [
        [0, 0.04, 0],
        [0, 0.38, 0],
      ],
      0.007,
      'p:matte-black',
      8,
    ),
    place(puck(0.045, 0.012, 0.004, 'p:matte-black', 18), [0, 0.13, 0]),
  ],
);

const scale = bath(
  'kit/bath/scale-floor',
  'Bathroom scales, glass',
  'prop-small',
  'floor',
  'Pushed against the bathroom wall',
  () => [
    place(slab([0.3, 0.008, 0.3], 0.02, 'glass', 2), [0, 0.022, 0]),
    place(slab([0.29, 0.016, 0.29], 0.02, 'p:warm-white', 2), [0, 0.01, 0]),
    place(slab([0.07, 0.002, 0.03], 0.002, 'p:screen', 1), [0, 0.027, -0.1]),
  ],
);

const hairdryer = bath(
  'kit/bath/hairdryer',
  'Hairdryer with its cable wrapped round it',
  'prop-small',
  'surface',
  'On the windowsill',
  () => [
    place(
      lathe(
        [
          [0, 0],
          [0.04, 0],
          [0.045, 0.02],
          [0.042, 0.16],
          [0.03, 0.18],
          [0, 0.18],
        ],
        20,
        'p:warm-white',
      ),
      [0, 0.045, -0.06],
      [90, 0, 0],
    ),
    place(
      lathe(
        [
          [0, 0],
          [0.018, 0],
          [0.02, 0.14],
          [0.012, 0.15],
          [0, 0.152],
        ],
        14,
        'p:warm-white',
      ),
      [0.03, 0.022, 0.0],
      [0, 0, -90],
    ),
    ...[0, 1, 2].map((i) =>
      place(
        lathe(
          [
            [0.021, 0],
            [0.025, 0.004],
            [0.021, 0.008],
          ],
          14,
          'p:charcoal',
        ),
        [0.09 + i * 0.012, 0.022, 0],
        [0, 0, -90],
      ),
    ),
    cable(
      [
        [0.17, 0.022, 0],
        [0.2, 0.01, 0.03],
        [0.22, 0.004, 0.09],
        [0.18, 0.003, 0.14],
      ],
      'p:charcoal',
      0.003,
    ),
  ],
);

/* Bedroom */

const bedside = bed(
  'kit/bedroom/bedside-oak',
  'Bedside table, oak, one drawer',
  'furniture',
  'floor',
  'By the bed',
  () => {
    const [w, h, d] = [0.45, 0.46, 0.38];
    return [
      place(slab([w, 0.16, d], 0.008, 's:oak', 2, 'x'), [0, h - 0.08, 0]),
      place(slab([w - 0.02, 0.014, d - 0.02], 0.004, 's:oak', 1, 'x'), [0, 0.15, 0]),
      ...fronts(w - 0.01, 0.13, 1, h - 0.08, d / 2 - 0.018, 's:oak', 'x'),
      place(slab([0.1, 0.01, 0.006], 0.003, 'p:brass', 1), [0, h - 0.1, d / 2 + 0.003]),
      ...legs(w, d, h - 0.16, 0.04, 's:oak', 0.02),
    ];
  },
);

const bedsideLamp = bed(
  'kit/bedroom/bedside-lamp',
  'Bedside lamp, ceramic base, linen drum shade',
  'prop-small',
  'surface',
  'On the bedside table; a warm pool on the duvet',
  () => [
    lathe(
      [
        [0, 0],
        [0.06, 0],
        [0.065, 0.01],
        [0.08, 0.1],
        [0.06, 0.2],
        [0.02, 0.24],
        [0.012, 0.26],
        [0, 0.26],
      ],
      24,
      'p:sage',
    ),
    sweep(
      [
        [0, 0.26, 0],
        [0, 0.33, 0],
      ],
      0.006,
      'p:brass',
      8,
    ),
    place(
      lathe(
        [
          [0.15, 0],
          [0.155, 0.002],
          [0.13, 0.2],
          [0.125, 0.202],
        ],
        32,
        's:linen:cream',
      ),
      [0, 0.27, 0],
    ),
    place(
      lathe(
        [
          [0.122, 0.2],
          [0.145, 0.004],
          [0.142, 0.002],
        ],
        32,
        'p:warm-light',
      ),
      [0, 0.27, 0],
    ),
    place(
      lathe(
        [
          [0, 0],
          [0.028, 0.01],
          [0.03, 0.05],
          [0.015, 0.08],
          [0, 0.085],
        ],
        14,
        'p:warm-light',
      ),
      [0, 0.32, 0],
    ),
  ],
);

const glass = bed(
  'kit/bedroom/glass-water',
  'Glass of water, half drunk',
  'prop-small',
  'surface',
  'On the bedside table',
  () => [
    lathe(
      [
        [0, 0],
        [0.034, 0],
        [0.036, 0.12],
        [0.033, 0.12],
        [0.031, 0.008],
        [0, 0.008],
      ],
      20,
      'glass',
    ),
    lathe(
      [
        [0, 0.008],
        [0.0315, 0.008],
        [0.0325, 0.06],
        [0, 0.06],
      ],
      20,
      'p:water',
    ),
  ],
);

const alarmClock = bed(
  'kit/bedroom/alarm-clock',
  'Alarm clock with a glowing face',
  'prop-small',
  'surface',
  'On the bedside table: the alarm war',
  () => [
    place(slab([0.15, 0.08, 0.07], 0.03, 's:oak', 3, 'x'), [0, 0.04, 0]),
    place(slab([0.11, 0.045, 0.002], 0.004, 'p:screen', 1), [0, 0.042, 0.035]),
    ...[-0.02, -0.006, 0.012, 0.026].map((x) =>
      place(slab([0.009, 0.022, 0.001], 0.001, 'p:led-warm', 1), [x - 0.003, 0.043, 0.0365]),
    ),
    place(slab([0.002, 0.002, 0.001], 0.0008, 'p:led-warm', 1), [0.0035, 0.049, 0.0365]),
    place(slab([0.002, 0.002, 0.001], 0.0008, 'p:led-warm', 1), [0.0035, 0.037, 0.0365]),
  ],
);

const wardrobe = bed(
  'kit/bedroom/wardrobe-oak',
  'Wardrobe, oak, one door ajar with a sleeve out',
  'furniture',
  'floor',
  'Against a bedroom wall',
  () => {
    const [w, h, d] = [1.0, 2.0, 0.58];
    const out: Part[] = [
      place(slab([w, h - 0.06, d - 0.02], 0.008, 's:oak', 2, 'y'), [
        0,
        0.06 + (h - 0.06) / 2,
        -0.01,
      ]),
      place(slab([w - 0.04, 0.06, d - 0.08], 0.004, 'p:matte-black', 1), [0, 0.03, -0.02]),
      place(slab([w / 2 - 0.006, h - 0.07, 0.02], 0.004, 's:oak', 2, 'y'), [
        w / 4,
        0.06 + (h - 0.06) / 2,
        d / 2 - 0.01,
      ]),
      ...barHandle(0.3, [0.03, 1.05, d / 2], 'p:brushed-steel', true),
    ];
    // The left door, open 12 degrees on its hinge, with a sleeve caught in the gap.
    const door = [
      place(slab([w / 2 - 0.006, h - 0.07, 0.02], 0.004, 's:oak', 2, 'y'), [
        w / 4,
        0.06 + (h - 0.06) / 2,
        0.01,
      ]),
      ...barHandle(0.3, [w / 2 - 0.03, 1.05, 0.02], 'p:brushed-steel', true),
    ];
    out.push(...door.map((part) => place(part, [-w / 2, 0, d / 2 - 0.02], [0, -12, 0])));
    out.push(
      sweep(
        filleted(
          [
            [-0.02, 1.3, d / 2 - 0.05],
            [-0.01, 1.25, d / 2 + 0.06],
            [0.0, 1.0, d / 2 + 0.08],
            [0.02, 0.86, d / 2 + 0.06],
          ],
          0.06,
          5,
        ),
        0.035,
        's:linen:ink-blue',
        10,
      ),
    );
    return out;
  },
);

const desk = work(
  'kit/bedroom/desk-oak',
  'Desk, oak top on black steel',
  'furniture',
  'floor',
  'In a bedroom, under the monitor',
  () => {
    const [w, d, h] = [1.4, 0.7, 0.74];
    const frameLeg = (s: number): Part =>
      sweep(
        filleted(
          [
            [s * (w / 2 - 0.06), 0, -d / 2 + 0.06],
            [s * (w / 2 - 0.06), h - 0.03, -d / 2 + 0.06],
            [s * (w / 2 - 0.06), h - 0.03, d / 2 - 0.06],
            [s * (w / 2 - 0.06), 0, d / 2 - 0.06],
          ],
          0.03,
          3,
        ),
        [
          [-0.012, -0.02],
          [0.012, -0.02],
          [0.012, 0.02],
          [-0.012, 0.02],
        ],
        'p:powder-black',
        4,
        false,
      );
    return [
      place(slab([w, 0.028, d], 0.008, 's:oak', 2, 'x'), [0, h - 0.014, 0]),
      frameLeg(-1),
      frameLeg(1),
      place(slab([w - 0.2, 0.03, 0.02], 0.006, 'p:powder-black', 1), [0, h - 0.05, -d / 2 + 0.08]),
    ];
  },
);

function monitor(at: Vec3, turn: number, cell = 8): Part[] {
  const [w, h] = [0.61, 0.36];
  return [
    place(slab([w, h, 0.02], 0.006, 'p:matte-black', 1), [0, 0.12 + h / 2, 0]),
    place(slab([w * 0.5, h * 0.5, 0.04], 0.012, 'p:graphite', 2), [0, 0.12 + h / 2, -0.025]),
    place(panel(w - 0.014, h - 0.014, `label:art:${String(cell)}`), [0, 0.12 + h / 2, 0.0102]),
    place(slab([0.04, 0.24, 0.025], 0.008, 'p:dark-steel', 2), [0, 0.12, -0.06]),
    place(slab([0.22, 0.012, 0.18], 0.006, 'p:dark-steel', 2), [0, 0.006, -0.04]),
  ].map((part) => place(part, at, [0, turn, 0]));
}

/** A keycap: a low tapered block, flat-shaded top and four sloped sides (ten triangles). */
function keycap(width: number, depth: number, height: number, at: Vec3, material: string): Part {
  const [bw, bd, tw, td] = [width / 2, depth / 2, width / 2 - 0.0025, depth / 2 - 0.0025];
  const base: Vec3[] = [
    [-bw, 0, -bd],
    [bw, 0, -bd],
    [bw, 0, bd],
    [-bw, 0, bd],
  ];
  const top: Vec3[] = [
    [-tw, height, -td],
    [tw, height, -td],
    [tw, height, td],
    [-tw, height, td],
  ];
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): void => {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [
      (e1[1] ?? 0) * (e2[2] ?? 0) - (e1[2] ?? 0) * (e2[1] ?? 0),
      (e1[2] ?? 0) * (e2[0] ?? 0) - (e1[0] ?? 0) * (e2[2] ?? 0),
      (e1[0] ?? 0) * (e2[1] ?? 0) - (e1[1] ?? 0) * (e2[0] ?? 0),
    ];
    const length = Math.hypot(n[0] ?? 0, n[1] ?? 0, n[2] ?? 0) || 1;
    const first = position.length / 3;
    for (const v of [a, b, c, d]) {
      position.push(v[0] + at[0], v[1] + at[1], v[2] + at[2]);
      normal.push((n[0] ?? 0) / length, (n[1] ?? 0) / length, (n[2] ?? 0) / length);
    }
    index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  };
  const [t0, t1, t2, t3] = top as [Vec3, Vec3, Vec3, Vec3];
  const [b0, b1, b2, b3] = base as [Vec3, Vec3, Vec3, Vec3];
  quad(t0, t3, t2, t1);
  quad(b0, t0, t1, b1);
  quad(b1, t1, t2, b2);
  quad(b2, t2, t3, b3);
  quad(b3, t3, t0, b0);
  return { position, normal, index, material };
}

function keyboard(at: Vec3): Part[] {
  const pitch = 0.019;
  const out: Part[] = [place(slab([0.3, 0.016, 0.11], 0.005, 'p:graphite', 2), [0, 0.008, 0])];
  for (let row = 0; row < 5; row += 1) {
    const z = -0.038 + row * pitch;
    if (row === 4) {
      out.push(
        keycap(0.016, 0.016, 0.008, [-0.12, 0.016, z], 'p:charcoal'),
        keycap(0.016, 0.016, 0.008, [-0.1, 0.016, z], 'p:charcoal'),
      );
      out.push(keycap(0.11, 0.016, 0.008, [-0.02, 0.016, z], 'p:charcoal'));
      for (let i = 0; i < 4; i += 1)
        out.push(keycap(0.016, 0.016, 0.008, [0.06 + i * pitch, 0.016, z], 'p:charcoal'));
      continue;
    }
    for (let col = 0; col < 14; col += 1)
      out.push(keycap(0.016, 0.016, 0.008, [-0.1235 + col * pitch, 0.016, z], 'p:charcoal'));
  }
  out.push(place(slab([0.4, 0.003, 0.3], 0.004, 'p:charcoal', 1), [0.04, 0.0015, 0.02]));
  out.push(
    place(
      lathe(
        [
          [0, 0],
          [0.03, 0],
          [0.032, 0.015],
          [0.02, 0.035],
          [0, 0.038],
        ],
        14,
        'p:graphite',
      ),
      [0.25, 0.003, 0.05],
      [0, 0, 0],
      [0.9, 1, 1.5],
    ),
  );
  return out.map((part) => place(part, at));
}

const deskSetup = work(
  'kit/bedroom/desk-monitor',
  'Monitor, keyboard, mouse and mat',
  'prop',
  'surface',
  'On the bedroom desk',
  () => [...monitor([0, 0, -0.12], 0), ...keyboard([0, 0, 0.14])],
);

const monitorsThree = work(
  'kit/bedroom/monitors-three',
  'Three monitors with code-like glow',
  'prop',
  'surface',
  "The Night Owl's desk",
  () => [
    ...monitor([0, 0, -0.12], 0, 12),
    ...monitor([-0.62, 0, -0.02], 25, 8),
    ...monitor([0.62, 0, -0.02], -25, 8),
    ...keyboard([0, 0, 0.18]),
  ],
);

const gymBench = bed(
  'kit/bedroom/gym-bench',
  'Weight bench and protein tubs',
  'furniture',
  'floor',
  "The Gym Bro's corner",
  () => {
    const out: Part[] = [
      place(slab([0.28, 0.07, 1.2], 0.03, 's:leather:charcoal', 3), [0, 0.45, 0]),
      sweep(
        [
          [0, 0.41, -0.5],
          [0, 0.41, 0.5],
        ],
        [
          [-0.03, -0.025],
          [0.03, -0.025],
          [0.03, 0.025],
          [-0.03, 0.025],
        ],
        'p:powder-black',
      ),
    ];
    for (const z of [-0.5, 0.5]) {
      out.push(
        sweep(
          [
            [0, 0.41, z],
            [0, 0.03, z],
          ],
          [
            [-0.025, -0.025],
            [0.025, -0.025],
            [0.025, 0.025],
            [-0.025, 0.025],
          ],
          'p:powder-black',
        ),
      );
      out.push(
        sweep(
          [
            [-0.25, 0.03, z],
            [0.25, 0.03, z],
          ],
          [
            [-0.025, -0.025],
            [0.025, -0.025],
            [0.025, 0.025],
            [-0.025, 0.025],
          ],
          'p:powder-black',
        ),
      );
    }
    const tub = (at: Vec3, colour: string): Part[] => [
      place(
        lathe(
          [
            [0, 0],
            [0.075, 0],
            [0.078, 0.01],
            [0.078, 0.24],
            [0, 0.24],
          ],
          22,
          colour,
        ),
        at,
      ),
      place(puck(0.072, 0.03, 0.006, 'p:matte-black', 22), [at[0], at[1] + 0.24, at[2]]),
    ];
    return [...out, ...tub([0.4, 0, 0.3], 'p:charcoal'), ...tub([0.42, 0, 0.12], 'p:warm-white')];
  },
);

const mirrorFull = bed(
  'kit/bedroom/mirror-full',
  'Full-length mirror, oak frame, leaning',
  'prop',
  'floor',
  'Against the bedroom wall; a sticky note on the glass',
  () => {
    const [w, h] = [0.5, 1.6];
    const parts: Part[] = [
      place(slab([w, 0.04, 0.03], 0.008, 's:oak', 2, 'x'), [0, h - 0.02, 0]),
      place(slab([w, 0.04, 0.03], 0.008, 's:oak', 2, 'x'), [0, 0.02, 0]),
      ...[-1, 1].map((s) =>
        place(slab([0.04, h - 0.08, 0.03], 0.008, 's:oak', 2, 'y'), [s * (w / 2 - 0.02), h / 2, 0]),
      ),
      place(panel(w - 0.08, h - 0.08, 'p:mirror'), [0, h / 2, 0.006]),
      place(slab([0.07, 0.07, 0.001], 0.0005, 'p:lemon', 1), [0.12, 1.25, 0.007]),
    ];
    return parts.map((part) => place(part, [0, 0, 0], [-8, 0, 0]));
  },
);

const nightlight = bed(
  'kit/bedroom/nightlight',
  'Plug-in night light',
  'prop-small',
  'wall',
  'In a socket by the bedroom door',
  () => [
    place(slab([0.07, 0.07, 0.02], 0.008, 'p:plastic-white', 2), [0, 0.035, 0]),
    place(puck(0.026, 0.012, 0.005, 'p:warm-light', 20), [0, 0.035, 0.01], [90, 0, 0]),
  ],
);

/* Hall and balcony */

const coatHooks = hall(
  'kit/hall/coat-hooks',
  'Coat hooks, oak rail, five hooks',
  'prop-small',
  'wall',
  'By the front door, at shoulder height',
  () => [
    place(slab([0.8, 0.09, 0.022], 0.006, 's:oak', 2, 'x'), [0, 0.045, 0]),
    ...[0, 1, 2, 3, 4].map((i) =>
      sweep(
        filleted(
          [
            [-0.32 + i * 0.16, 0.05, 0.011],
            [-0.32 + i * 0.16, 0.05, 0.07],
            [-0.32 + i * 0.16, 0.08, 0.085],
          ],
          0.015,
          3,
        ),
        0.007,
        'p:matte-black',
        8,
      ),
    ),
  ],
);

const keyBowl = hall(
  'kit/hall/key-bowl',
  'Key bowl with keys, coins and a button',
  'prop-small',
  'surface',
  'On the hall shelf',
  () => {
    const key = (at: Vec3, turn: number): Part[] => [
      place(
        lathe(
          [
            [0.006, 0],
            [0.012, 0],
            [0.012, 0.003],
            [0.006, 0.003],
          ],
          12,
          'p:brass',
        ),
        at,
        [0, turn, 0],
      ),
      place(
        slab([0.04, 0.0025, 0.008], 0.001, 'p:brushed-steel', 1),
        [
          at[0] + Math.cos((turn * Math.PI) / 180) * 0.03,
          at[1] + 0.0012,
          at[2] - Math.sin((turn * Math.PI) / 180) * 0.03,
        ],
        [0, turn, 0],
      ),
    ];
    return [
      bowl(0.09, 0.04, 0.004, 'p:terracotta'),
      ...key([-0.02, 0.006, 0.01], 20),
      ...key([0.01, 0.009, -0.02], -70),
      ...[0, 1, 2].map((i) =>
        place(puck(0.011, 0.002, 0.0008, i === 1 ? 'p:brass' : 'p:dark-steel', 14), [
          0.03 - i * 0.012,
          0.006 + i * 0.002,
          0.03,
        ]),
      ),
      place(puck(0.008, 0.003, 0.001, 'p:ink-blue', 12), [-0.04, 0.007, -0.02]),
    ];
  },
);

const umbrellaStand = hall(
  'kit/hall/umbrella-stand',
  'Umbrella stand with two umbrellas',
  'prop',
  'floor',
  'By the front door; one umbrella still dripping',
  () => {
    const umbrella = (at: Vec3, tilt: Vec3, colour: string): Part[] => {
      const canopy = lathe(
        [
          [0.006, 0],
          [0.03, 0.06],
          [0.045, 0.55],
          [0.008, 0.72],
          [0, 0.73],
        ],
        8,
        colour,
      );
      const shaft = sweep(
        [
          [0, 0, 0],
          [0, 0.88, 0],
        ],
        0.005,
        'p:matte-black',
        6,
      );
      const handle = sweep(
        filleted(
          [
            [0, 0.88, 0],
            [0, 0.95, 0],
            [0.05, 0.98, 0],
            [0.07, 0.93, 0],
          ],
          0.03,
          4,
        ),
        0.01,
        'p:wood-dark',
        8,
      );
      return [place(canopy, [0, 0.12, 0]), shaft, handle].map((part) => place(part, at, tilt));
    };
    return [
      lathe(
        [
          [0, 0],
          [0.11, 0],
          [0.115, 0.01],
          [0.115, 0.5],
          [0.11, 0.5],
          [0.108, 0.012],
          [0, 0.012],
        ],
        28,
        'p:powder-black',
      ),
      ...umbrella([0.03, 0.01, 0], [0, 0, -8], 'p:ink-blue'),
      ...umbrella([-0.03, 0.01, 0.02], [6, 0, 6], 'p:deep-sage'),
    ];
  },
);

const intercom = hall(
  'kit/hall/doorbell-panel',
  'Intercom handset with a small screen',
  'prop-small',
  'wall',
  'By the front door at shoulder height',
  () => [
    place(slab([0.12, 0.22, 0.03], 0.012, 'p:plastic-white', 2), [0, 0.11, 0]),
    place(slab([0.08, 0.06, 0.002], 0.004, 'p:screen-on', 1), [0, 0.16, 0.0155]),
    ...[0, 1].map((i) =>
      place(
        puck(0.009, 0.004, 0.0015, i === 0 ? 'p:status-green' : 'p:plastic-grey', 14),
        [-0.02 + i * 0.04, 0.08, 0.016],
        [90, 0, 0],
      ),
    ),
    place(slab([0.05, 0.03, 0.002], 0.004, 'p:plastic-grey', 1), [0, 0.04, 0.0155]),
  ],
);

const balconyChair = (at: Vec3, turn: number): Part[] => {
  const steel = 'p:powder-grey';
  const legPair = (s: number): Part[] => [
    sweep(
      [
        [s * 0.2, 0, 0.22],
        [s * 0.2, 0.84, -0.2],
      ],
      0.011,
      steel,
      8,
    ),
    sweep(
      [
        [s * 0.2, 0, -0.22],
        [s * 0.2, 0.44, 0.05],
      ],
      0.011,
      steel,
      8,
    ),
  ];
  const slats = [0, 1, 2, 3].map((i) =>
    place(slab([0.4, 0.016, 0.075], 0.005, 's:oak', 1, 'x'), [0, 0.45, -0.12 + i * 0.085]),
  );
  const back = [0, 1, 2].map((i) =>
    place(
      slab([0.4, 0.07, 0.016], 0.005, 's:oak', 1, 'x'),
      [0, 0.6 + i * 0.09, -0.12 - i * 0.03],
      [-18, 0, 0],
    ),
  );
  return [...legPair(-1), ...legPair(1), ...slats, ...back].map((part) =>
    place(part, at, [0, turn, 0]),
  );
};

const balconyChairs = hall(
  'kit/hall/balcony-chairs',
  'Two folding balcony chairs, oak slats',
  'prop',
  'floor',
  'On the balcony',
  () => [...balconyChair([-0.35, 0, 0], 15), ...balconyChair([0.35, 0, 0.05], -20)],
);

const deadPlant = hall(
  'kit/hall/balcony-plant-dead',
  'A dead plant in a pot',
  'prop-small',
  'floor',
  'In a balcony corner',
  () => {
    const out: Part[] = [
      lathe(
        [
          [0, 0],
          [0.1, 0],
          [0.13, 0.25],
          [0.125, 0.26],
          [0.12, 0.24],
          [0, 0.24],
        ],
        24,
        'p:terracotta',
      ),
      place(puck(0.12, 0.01, 0.003, 'p:soil', 20), [0, 0.225, 0]),
    ];
    for (let i = 0; i < 7; i += 1) {
      const a = i * 0.9;
      out.push(
        sweep(
          filleted(
            [
              [0, 0.24, 0],
              [Math.cos(a) * 0.03, 0.38, Math.sin(a) * 0.03],
              [Math.cos(a) * 0.1, 0.48 + (i % 3) * 0.05, Math.sin(a) * 0.1],
            ],
            0.05,
            3,
          ),
          0.004,
          'p:wood-dark',
          5,
        ),
      );
    }
    return out;
  },
);

const dryingRack = hall(
  'kit/hall/balcony-washing',
  'Drying rack with washing',
  'furniture',
  'floor',
  'On the balcony',
  () => {
    const out: Part[] = [];
    for (const s of [-1, 1]) {
      out.push(
        sweep(
          [
            [s * 0.5, 0, -0.3],
            [s * 0.5, 0.95, 0],
            [s * 0.5, 0, 0.3],
          ],
          0.008,
          'p:warm-white',
          6,
          false,
        ),
      );
    }
    for (let i = 0; i < 6; i += 1)
      out.push(
        sweep(
          [
            [-0.5, 0.95 - 0.02, -0.06 + i * 0.024],
            [0.5, 0.95 - 0.02, -0.06 + i * 0.024],
          ],
          0.003,
          'p:warm-white',
          5,
        ),
      );
    const cloth = (x: number, w: number, drop: number, colour: string): Part =>
      place(
        sweep(
          filleted(
            [
              [0, -drop, 0.012],
              [0, 0, 0.012],
              [0, 0, -0.012],
              [0, -drop, -0.012],
            ],
            0.01,
            3,
          ),
          [
            [-w / 2, -0.003],
            [w / 2, -0.003],
            [w / 2, 0.003],
            [-w / 2, 0.003],
          ],
          colour,
        ),
        [x, 0.935, 0],
        [0, 90, 0],
      );
    out.push(
      cloth(-0.3, 0.3, 0.35, 's:linen:cream'),
      cloth(0.0, 0.22, 0.25, 's:knit:sage'),
      cloth(0.25, 0.35, 0.4, 's:terry:clay'),
    );
    return out;
  },
);

export const FLAT_ROOMS: readonly KitRecipe[] = [
  vanity,
  mirrorRound,
  towelRail,
  showerScreen,
  toothbrushes,
  toothpaste,
  soap,
  mirrorCabinet,
  shampoo,
  toiletRolls,
  toiletBrush,
  scale,
  hairdryer,
  bedside,
  bedsideLamp,
  glass,
  alarmClock,
  wardrobe,
  desk,
  deskSetup,
  monitorsThree,
  gymBench,
  mirrorFull,
  nightlight,
  coatHooks,
  keyBowl,
  umbrellaStand,
  intercom,
  balconyChairs,
  deadPlant,
  dryingRack,
  recipe(
    'flat',
    'kit/bedroom/charger-bedside',
    'Phone charging on the bedside table',
    REG.bedroom,
    'prop-small',
    'surface',
    ['bedroom'],
    'On the bedside table, its cable snaking to the socket',
    () => [
      ...phone([0, 0, 0], -12, 'p:screen-on'),
      cable(
        [
          [0, 0.004, -0.078],
          [-0.02, 0.003, -0.13],
          [-0.07, 0.002, -0.16],
          [-0.11, 0.002, -0.12],
          [-0.15, 0.002, -0.17],
        ],
        'p:warm-white',
        0.0018,
      ),
    ],
  ),
];
