/**
 * The living room's small things, modelled by us: the clutter that says who
 * lives in Flat 3B (remotes, mugs, a console, chargers, a speaker, the
 * radiator, an arc lamp, rugs). Hard, manufactured objects only.
 */

import { bottle, bowl } from './forms.ts';
import { mug } from './flat-kitchen.ts';
import { filleted, lathe, place, puck, slab, sweep, type Part, type Vec3 } from '../mesh.ts';
import { recipe, REG } from './recipe.ts';
import type { KitRecipe } from './types.ts';

const l = (
  id: string,
  name: string,
  kind: KitRecipe['kind'],
  mount: KitRecipe['mount'],
  use: string,
  build: () => Part[],
  register: readonly [string, string] = REG.living,
  tags: readonly string[] = ['living'],
): KitRecipe => recipe('flat', id, name, register, kind, mount, tags, use, build);

/** A cable lying on the floor or a surface: a soft wandering path. */
export function cable(points: readonly Vec3[], material = 'p:matte-black', radius = 0.0025): Part {
  return sweep(filleted(points, 0.05, 5), radius, material, 6);
}

/** A slim phone lying flat, screen up. */
export function phone(at: Vec3, turn = 0, screen = 'p:screen'): Part[] {
  return [
    place(
      slab([0.072, 0.008, 0.15], 0.006, 'p:graphite', 2),
      [at[0], at[1] + 0.004, at[2]],
      [0, turn, 0],
    ),
    place(
      slab([0.066, 0.001, 0.142], 0.004, screen, 1),
      [at[0], at[1] + 0.0085, at[2]],
      [0, turn, 0],
    ),
  ];
}

const remotes = l(
  'kit/living/remote-pair',
  'Two remotes',
  'prop-small',
  'surface',
  'On the sofa; one wedged between the cushions',
  () => {
    const remote = (at: Vec3, turn: number, long: number): Part[] => [
      place(
        slab([0.045, 0.018, long], 0.008, 'p:charcoal', 2),
        [at[0], 0.009, at[2]],
        [0, turn, 0],
      ),
      ...[0, 1, 2, 3].map((i) =>
        place(puck(0.006, 0.003, 0.001, i === 0 ? 'p:signal-red' : 'p:graphite', 10), [
          at[0] + Math.sin((turn * Math.PI) / 180) * (long / 2 - 0.03 - i * 0.025),
          0.017,
          at[2] + Math.cos((turn * Math.PI) / 180) * (long / 2 - 0.03 - i * 0.025),
        ]),
      ),
    ];
    return [...remote([0, 0, 0], 10, 0.17), ...remote([0.09, 0, 0.03], -25, 0.14)];
  },
);

const consoleSet = l(
  'kit/living/console-controllers',
  'Games console and two controllers',
  'prop',
  'surface',
  'Under the TV; the controller cables run across the rug',
  () => {
    const controller = (at: Vec3, turn: number): Part[] => {
      const body = slab([0.15, 0.03, 0.07], 0.014, 'p:charcoal', 2);
      const grips = [-1, 1].map((s) =>
        place(
          lathe(
            [
              [0, 0],
              [0.024, 0.004],
              [0.026, 0.03],
              [0.018, 0.06],
              [0, 0.064],
            ],
            12,
            'p:charcoal',
          ),
          [s * 0.055, -0.006, -0.012],
          [-80, 0, s * 12],
        ),
      );
      const sticks = [-1, 1].map((s) =>
        place(puck(0.009, 0.008, 0.003, 'p:graphite', 12), [s * 0.028, 0.016, 0.012]),
      );
      const buttons = [0, 1, 2, 3].map((i) =>
        place(puck(0.0045, 0.004, 0.0015, 'p:warm-white', 8), [
          0.05 + (i % 2) * 0.012,
          0.015,
          -0.006 + Math.floor(i / 2) * 0.012,
        ]),
      );
      return [body, ...grips, ...sticks, ...buttons].map((part) =>
        place(part, [at[0], at[1] + 0.03, at[2]], [0, turn, 0]),
      );
    };
    return [
      place(slab([0.32, 0.06, 0.24], 0.01, 'p:plastic-white', 3), [0, 0.03, 0]),
      place(slab([0.3, 0.012, 0.22], 0.004, 'p:graphite', 1), [0, 0.066, 0]),
      place(slab([0.04, 0.003, 0.004], 0.0015, 'p:cool-light', 1), [-0.1, 0.045, 0.121]),
      ...controller([0.05, 0, 0.3], 8),
      ...controller([-0.14, 0, 0.36], -30),
      cable([
        [0.12, 0.03, 0.12],
        [0.18, 0.003, 0.2],
        [0.12, 0.003, 0.3],
        [0.08, 0.01, 0.31],
      ]),
      cable([
        [-0.12, 0.03, 0.12],
        [-0.2, 0.003, 0.22],
        [-0.16, 0.003, 0.36],
        [-0.14, 0.01, 0.36],
      ]),
    ];
  },
  REG.tech,
);

const mugs = l(
  'kit/living/coffee-mug-rings',
  'Two mugs, one with a teabag tag',
  'prop-small',
  'surface',
  'On the coffee table; the rings are a decal',
  () => [
    ...mug('p:terracotta').map((part) => place(part, [0, 0, 0], [0, 30, 0])),
    ...mug('p:warm-white').map((part) => place(part, [0.13, 0, 0.04], [0, -60, 0])),
    sweep(
      filleted(
        [
          [0.13, 0.08, 0.04],
          [0.16, 0.098, 0.03],
          [0.17, 0.07, 0.03],
        ],
        0.01,
        3,
      ),
      0.0008,
      'p:paper',
      4,
    ),
    place(slab([0.016, 0.022, 0.001], 0.0005, 'p:paper', 1), [0.172, 0.058, 0.03]),
  ],
);

const coasters = l(
  'kit/living/coaster-stack',
  'A stack of cork coasters',
  'prop-small',
  'surface',
  'On the coffee table, unused',
  () =>
    [0, 1, 2, 3, 4, 5].map((i) =>
      place(puck(0.05, 0.005, 0.0015, 'p:sand', 16), [
        Math.sin(i * 2.1) * 0.003,
        i * 0.0052,
        Math.cos(i * 1.3) * 0.003,
      ]),
    ),
);

const openBook = l(
  'kit/living/open-book',
  'Paperback, open and face down',
  'prop-small',
  'surface',
  'On the side table or the sofa arm',
  () => {
    const half = (side: number): Part[] => [
      place(
        slab([0.1, 0.012, 0.18], 0.002, 'p:paper', 1),
        [side * 0.05, 0.006, 0],
        [0, 0, side * -12],
      ),
      place(
        slab([0.104, 0.002, 0.184], 0.001, side < 0 ? 'p:terracotta' : 'p:terracotta', 1),
        [side * 0.052, 0.014, 0],
        [0, 0, side * -12],
      ),
    ];
    return [
      ...half(-1),
      ...half(1),
      sweep(
        [
          [0, 0.015, -0.092],
          [0, 0.015, 0.092],
        ],
        0.006,
        'p:terracotta',
        10,
      ),
    ];
  },
);

const snackBowl = l(
  'kit/living/snack-bowl',
  'Bowl of crisps, half eaten',
  'prop-small',
  'surface',
  'On the coffee table; the crumbs are a decal',
  () => {
    const crisps: Part[] = [];
    for (let i = 0; i < 14; i += 1) {
      const a = i * 2.4;
      const r = 0.02 + (i % 4) * 0.018;
      crisps.push(
        place(
          lathe(
            [
              [0, 0.004],
              [0.012, 0.002],
              [0.02, -0.002],
              [0.022, 0],
            ],
            8,
            'p:lemon',
          ),
          [Math.cos(a) * r, 0.03 + (i % 3) * 0.006, Math.sin(a) * r],
          [20 + i * 17, i * 40, 10 + i * 11],
          [1, 0.6, 0.8],
        ),
      );
    }
    return [bowl(0.09, 0.06, 0.004, 'p:sage'), ...crisps];
  },
);

const candle = l(
  'kit/living/candle-jar',
  'Glass candle jar, burnt wick',
  'prop-small',
  'surface',
  'On the sideboard or the bath edge',
  () => [
    lathe(
      [
        [0, 0],
        [0.042, 0],
        [0.045, 0.006],
        [0.045, 0.1],
        [0.042, 0.102],
        [0.04, 0.1],
        [0.04, 0.006],
        [0, 0.006],
      ],
      24,
      'glass',
    ),
    lathe(
      [
        [0, 0.006],
        [0.039, 0.006],
        [0.039, 0.06],
        [0.012, 0.058],
        [0, 0.055],
      ],
      24,
      'p:cream',
    ),
    sweep(
      [
        [0, 0.055, 0],
        [0.002, 0.068, 0],
      ],
      0.0012,
      'p:matte-black',
      4,
    ),
  ],
);

const diffuser = l(
  'kit/living/diffuser-reeds',
  'Reed diffuser',
  'prop-small',
  'surface',
  'On the sideboard',
  () => [
    ...bottle(0.035, 0.11, 'p:ink-blue', 'p:brass', { neck: 0.012, capHeight: 0.012 }),
    ...[0, 1, 2, 3, 4, 5].map((i) => {
      const a = (i / 6) * Math.PI * 2;
      return sweep(
        [
          [Math.cos(a) * 0.003, 0.06, Math.sin(a) * 0.003],
          [Math.cos(a) * 0.06, 0.32, Math.sin(a) * 0.06],
        ],
        0.0018,
        'p:wood-dark',
        4,
      );
    }),
  ],
);

const speaker = l(
  'kit/living/speaker-smart',
  'Smart speaker, fabric, with a light ring',
  'prop-small',
  'surface',
  'On a shelf; the ring glows when music plays',
  () => [
    lathe(
      [
        [0, 0],
        [0.05, 0],
        [0.052, 0.006],
        [0.052, 0.13],
        [0.05, 0.134],
        [0, 0.134],
      ],
      28,
      's:knit:charcoal',
    ),
    place(puck(0.048, 0.006, 0.002, 'p:matte-black', 28), [0, 0.132, 0]),
    place(
      lathe(
        [
          [0.038, 0],
          [0.042, 0],
          [0.042, 0.003],
          [0.038, 0.003],
        ],
        28,
        'p:cool-light',
      ),
      [0, 0.137, 0],
    ),
  ],
  REG.tech,
);

const router = l(
  'kit/living/router-lights',
  'Wi-fi router with status lights',
  'prop-small',
  'floor',
  'On the floor behind the TV unit, cables tangled behind it',
  () => [
    place(slab([0.22, 0.035, 0.14], 0.012, 'p:plastic-white', 2), [0, 0.0175, 0]),
    ...[-0.08, 0.08].map((x) =>
      place(
        slab([0.016, 0.16, 0.008], 0.006, 'p:plastic-white', 1),
        [x, 0.11, -0.065],
        [-8, 0, x * 60],
      ),
    ),
    ...[0, 1, 2, 3].map((i) =>
      place(slab([0.006, 0.003, 0.002], 0.001, i === 3 ? 'p:led-warm' : 'p:status-green', 1), [
        -0.04 + i * 0.022,
        0.025,
        0.071,
      ]),
    ),
    cable([
      [0.03, 0.02, -0.07],
      [0.05, 0.003, -0.16],
      [-0.05, 0.003, -0.2],
      [-0.1, 0.003, -0.12],
    ]),
  ],
  REG.tech,
);

const charger = l(
  'kit/living/charger-sofa',
  'Phone on charge, cable to the wall',
  'prop-small',
  'surface',
  'On the sofa arm or the bedside table, the cable stretched to a socket',
  () => [
    ...phone([0, 0, 0], 8),
    cable(
      [
        [0, 0.004, -0.078],
        [0.01, 0.003, -0.16],
        [0.08, 0.003, -0.24],
        [0.1, 0.06, -0.33],
      ],
      'p:warm-white',
      0.0018,
    ),
    place(slab([0.035, 0.035, 0.025], 0.005, 'p:warm-white', 1), [0.1, 0.075, -0.34]),
  ],
  REG.tech,
);

const extension = l(
  'kit/living/socket-extension',
  'Extension lead with too many plugs',
  'prop-small',
  'floor',
  'Behind the TV unit',
  () => [
    place(slab([0.3, 0.04, 0.055], 0.01, 'p:plastic-white', 2), [0, 0.02, 0]),
    ...[0, 1, 2, 3].map((i) =>
      place(
        slab([0.04, 0.035, 0.05], 0.008, i === 2 ? 'p:matte-black' : 'p:warm-white', 1),
        [-0.11 + i * 0.07, 0.055, 0],
        [0, 0, i * 5 - 6],
      ),
    ),
    ...[0, 1, 2, 3].map((i) =>
      cable(
        [
          [-0.11 + i * 0.07, 0.07, 0],
          [-0.11 + i * 0.07 + 0.02, 0.06, 0.1],
          [-0.1 + i * 0.05, 0.003, 0.2 + i * 0.03],
        ],
        i === 2 ? 'p:matte-black' : 'p:warm-white',
        0.0025,
      ),
    ),
    cable(
      [
        [0.15, 0.02, 0],
        [0.24, 0.003, 0.02],
        [0.3, 0.003, -0.1],
      ],
      'p:warm-white',
      0.003,
    ),
  ],
  REG.tech,
);

const radiator = l(
  'kit/living/radiator-towel',
  'Slim column radiator',
  'prop',
  'wall',
  'Under a window; a sock or gloves can dry on it',
  () => {
    const columns = 14;
    const out: Part[] = [];
    for (let i = 0; i < columns; i += 1) {
      const x = (i - (columns - 1) / 2) * 0.045;
      out.push(place(slab([0.03, 0.5, 0.07], 0.014, 'p:warm-white', 2), [x, 0.12 + 0.25, 0]));
    }
    out.push(place(slab([columns * 0.045, 0.03, 0.05], 0.012, 'p:warm-white', 2), [0, 0.135, 0]));
    out.push(place(slab([columns * 0.045, 0.03, 0.05], 0.012, 'p:warm-white', 2), [0, 0.6, 0]));
    out.push(
      place(
        lathe(
          [
            [0, 0],
            [0.016, 0],
            [0.016, 0.03],
            [0.012, 0.04],
            [0, 0.04],
          ],
          12,
          'p:chrome',
        ),
        [columns * 0.0225 + 0.02, 0.13, 0],
        [0, 0, -90],
      ),
    );
    out.push(
      sweep(
        [
          [columns * 0.0225 + 0.03, 0.13, 0],
          [columns * 0.0225 + 0.03, 0, 0],
        ],
        0.008,
        'p:chrome',
        10,
      ),
    );
    // A sock drying over the top rail.
    out.push(
      sweep(
        filleted(
          [
            [0.1, 0.5, 0.05],
            [0.1, 0.63, 0.04],
            [0.1, 0.63, -0.04],
            [0.1, 0.52, -0.05],
            [0.16, 0.5, -0.06],
          ],
          0.03,
          4,
        ),
        [
          [-0.03, -0.005],
          [0.03, -0.005],
          [0.03, 0.005],
          [-0.03, 0.005],
        ],
        's:knit:terracotta',
      ),
    );
    return out;
  },
);

const vinyl = l(
  'kit/living/vinyl-crate',
  'Crate of records and a turntable',
  'prop',
  'surface',
  'On the sideboard',
  () => {
    const sleeves = [
      'p:ochre',
      'p:ink-blue',
      'p:cream',
      'p:terracotta',
      'p:deep-sage',
      'p:charcoal',
      'p:clay',
      'p:soft-blue',
      'p:warm-white',
      'p:taupe',
    ];
    const crate: Part[] = [
      place(slab([0.34, 0.012, 0.34], 0.004, 's:oak', 1), [0, 0.006, 0]),
      ...[-1, 1].map((s) =>
        place(slab([0.012, 0.2, 0.34], 0.004, 's:oak', 1, 'y'), [s * 0.164, 0.1, 0]),
      ),
      ...[-1, 1].map((s) =>
        place(slab([0.34, 0.12, 0.012], 0.004, 's:oak', 1, 'x'), [0, 0.06, s * 0.164]),
      ),
    ];
    const records = sleeves.map((colour, i) =>
      place(
        slab([0.31, 0.31, 0.004], 0.001, colour, 1),
        [0, 0.165, -0.13 + i * 0.026],
        [-6 + i * 1.2, 0, 0],
      ),
    );
    const table = [
      place(slab([0.42, 0.1, 0.34], 0.01, 's:walnut', 2), [0.45, 0.05, 0]),
      place(puck(0.15, 0.012, 0.003, 'p:dark-steel', 36), [0.42, 0.1, 0]),
      place(puck(0.148, 0.003, 0.001, 'p:gloss-black', 36), [0.42, 0.112, 0]),
      place(puck(0.04, 0.0012, 0.0005, 'p:terracotta', 20), [0.42, 0.115, 0]),
      sweep(
        filleted(
          [
            [0.6, 0.12, -0.12],
            [0.6, 0.13, 0.05],
            [0.52, 0.125, 0.09],
          ],
          0.04,
          3,
        ),
        0.004,
        'p:brushed-steel',
        8,
      ),
      place(slab([0.2, 0.004, 0.32], 0.002, 'glass', 1), [0.45, 0.2, -0.17], [70, 0, 0]),
    ];
    return [...crate, ...records, ...table];
  },
);

const dumbbell = l(
  'kit/living/dumbbell-stray',
  'A stray dumbbell',
  'prop-small',
  'floor',
  "The Gym Bro's, left by the sofa",
  () => [
    place(
      sweep(
        [
          [-0.14, 0, 0],
          [0.14, 0, 0],
        ],
        0.016,
        's:brushed',
        12,
      ),
      [0, 0.07, 0],
    ),
    ...[-1, 1].flatMap((s) => [
      place(puck(0.07, 0.03, 0.008, 'p:rubber', 20), [s * 0.08, 0.07, 0], [0, 0, 90]),
      place(puck(0.06, 0.025, 0.006, 'p:rubber', 20), [s * 0.11, 0.07, 0], [0, 0, 90]),
    ]),
  ],
);

const headphones = l(
  'kit/living/headphones-hook',
  'Over-ear headphones',
  'prop-small',
  'surface',
  'Hanging on the floor lamp or lying on the desk',
  () => {
    const band = sweep(
      Array.from({ length: 13 }, (_, i) => {
        const a = Math.PI * (i / 12);
        return [Math.cos(a) * 0.085, 0.12 + Math.sin(a) * 0.09, 0] as Vec3;
      }),
      [
        [-0.016, -0.004],
        [0.016, -0.004],
        [0.016, 0.004],
        [-0.016, 0.004],
      ],
      'p:graphite',
    );
    const cup = (s: number): Part[] => [
      place(
        lathe(
          [
            [0, 0],
            [0.045, 0],
            [0.048, 0.01],
            [0.046, 0.03],
            [0, 0.032],
          ],
          24,
          'p:matte-black',
        ),
        [s * 0.085, 0.09, 0],
        [0, 0, s * 90],
      ),
      place(
        lathe(
          [
            [0, 0],
            [0.042, 0],
            [0.045, 0.012],
            [0.03, 0.018],
            [0, 0.016],
          ],
          24,
          's:leather:charcoal',
        ),
        [s * 0.085, 0.09, 0],
        [0, 0, -s * 90],
      ),
    ];
    return [band, ...cup(-1), ...cup(1)];
  },
  REG.tech,
);

const purifier = l(
  'kit/living/air-purifier',
  'Air purifier, white',
  'prop',
  'floor',
  'Humming in a corner',
  () => [
    lathe(
      [
        [0, 0],
        [0.12, 0],
        [0.125, 0.01],
        [0.125, 0.52],
        [0.12, 0.53],
        [0, 0.53],
      ],
      32,
      'p:plastic-white',
    ),
    place(
      lathe(
        [
          [0, 0],
          [0.11, 0],
          [0.11, 0.008],
          [0, 0.008],
        ],
        32,
        'p:plastic-grey',
      ),
      [0, 0.53, 0],
    ),
    ...Array.from({ length: 10 }, (_, i) =>
      place(
        lathe(
          [
            [0.1255, 0],
            [0.127, 0.002],
            [0.1255, 0.004],
          ],
          32,
          'p:plastic-grey',
        ),
        [0, 0.1 + i * 0.03, 0],
      ),
    ),
    place(
      lathe(
        [
          [0.03, 0],
          [0.034, 0],
          [0.034, 0.002],
          [0.03, 0.002],
        ],
        24,
        'p:cool-light',
      ),
      [0, 0.538, 0],
    ),
  ],
  REG.tech,
);

const arcLamp = l(
  'kit/living/floor-lamp-arc',
  'Arc floor lamp, marble base',
  'furniture',
  'floor',
  'Over the sofa; a warm pool on the floor',
  () => {
    const arc: Vec3[] = Array.from({ length: 16 }, (_, i) => {
      const t = i / 15;
      const a = (Math.PI / 2) * t;
      return [
        Math.sin(a) * 1.25 * 0.9,
        0.12 + Math.cos(a * 0.6) * 0 + (1 - (1 - Math.sin(Math.PI * t * 0.75)) ** 2) * 1.85,
        0,
      ] as Vec3;
    });
    const tip = arc[arc.length - 1] ?? [1.1, 1.8, 0];
    return [
      place(slab([0.3, 0.1, 0.22], 0.02, 's:marble:warm-white', 3), [0, 0.05, 0]),
      sweep([[0, 0.1, 0], ...arc.slice(1)], 0.011, 's:brushed:gold', 10, true),
      place(
        lathe(
          [
            [0.2, 0],
            [0.205, 0.004],
            [0.17, 0.08],
            [0.08, 0.15],
            [0.02, 0.17],
            [0.008, 0.17],
          ],
          32,
          'p:matte-black',
        ),
        [tip[0], tip[1] - 0.2, 0],
      ),
      place(
        lathe(
          [
            [0.008, 0.162],
            [0.075, 0.142],
            [0.16, 0.078],
            [0.196, 0.004],
            [0.198, 0],
          ],
          32,
          'p:warm-white',
        ),
        [tip[0], tip[1] - 0.2, 0],
      ),
      place(
        lathe(
          [
            [0, 0],
            [0.035, 0.012],
            [0.038, 0.05],
            [0.02, 0.08],
            [0, 0.085],
          ],
          14,
          'p:warm-light',
        ),
        [tip[0], tip[1] - 0.2 + 0.02, 0],
      ),
    ];
  },
  REG.light,
  ['living', 'light'],
);

function rug(
  id: string,
  name: string,
  size: [number, number],
  body: string,
  border: string,
): KitRecipe {
  return l(
    id,
    name,
    'prop',
    'floor',
    'Under the sofa and coffee table, or by the bed',
    () => {
      const [w, d] = size;
      return [
        place(slab([w, 0.012, d], 0.006, body, 2), [0, 0.006, 0]),
        ...[-1, 1].map((s) =>
          place(slab([w - 0.12, 0.001, 0.04], 0.0005, border, 1), [0, 0.0122, s * (d / 2 - 0.08)]),
        ),
        ...[-1, 1].map((s) =>
          place(slab([0.04, 0.001, d - 0.12], 0.0005, border, 1), [s * (w / 2 - 0.08), 0.0122, 0]),
        ),
      ];
    },
    REG.living,
    ['living', 'bedroom'],
  );
}

const blind = l(
  'kit/living/roller-blind-linen',
  'Roller blind, linen, half down',
  'prop',
  'wall',
  'In a window recess: a sheer linen blind, half drawn',
  () => [
    place(slab([1.2, 0.07, 0.07], 0.02, 'p:warm-white', 2), [0, 1.2, 0]),
    place(slab([1.16, 0.6, 0.004], 0.001, 's:linen:cream', 1), [0, 1.2 - 0.3 - 0.03, 0.02]),
    place(
      sweep(
        [
          [-0.58, 0.57, 0.02],
          [0.58, 0.57, 0.02],
        ],
        0.008,
        'p:warm-white',
        10,
      ),
      [0, 0, 0],
    ),
    sweep(
      [
        [0.56, 1.17, 0.04],
        [0.56, 0.75, 0.045],
      ],
      0.0015,
      'p:warm-white',
      4,
    ),
  ],
);

const desktopBooks = l(
  'kit/bedroom/book-stack-bed',
  'A stack of books with a bookmark',
  'prop-small',
  'floor',
  'By the bed or on the bedside table',
  () => {
    const colours = ['p:ink-blue', 'p:cream', 'p:terracotta', 'p:deep-sage', 'p:ochre'];
    let y = 0;
    const out: Part[] = [];
    colours.forEach((colour, i) => {
      const t = 0.025 + (i % 3) * 0.008;
      const w = 0.16 + (i % 2) * 0.03;
      out.push(
        place(
          slab([w, t, w * 1.4], 0.003, colour, 1),
          [((i * 7) % 5) * 0.004, y + t / 2, 0],
          [0, ((i * 13) % 17) - 8, 0],
        ),
      );
      out.push(
        place(
          slab([w - 0.008, t - 0.006, w * 1.4 - 0.008], 0.001, 'p:paper', 1),
          [((i * 7) % 5) * 0.004 + 0.005, y + t / 2, 0],
          [0, ((i * 13) % 17) - 8, 0],
        ),
      );
      y += t;
    });
    out.push(place(slab([0.025, 0.06, 0.001], 0.0005, 'p:terracotta', 1), [0.03, y - 0.04, 0.12]));
    return out;
  },
  REG.bedroom,
  ['bedroom', 'living'],
);

export const FLAT_LIVING_SMALL: readonly KitRecipe[] = [
  remotes,
  consoleSet,
  mugs,
  coasters,
  openBook,
  snackBowl,
  candle,
  diffuser,
  speaker,
  router,
  charger,
  extension,
  radiator,
  vinyl,
  dumbbell,
  headphones,
  purifier,
  arcLamp,
  rug(
    'kit/living/rug-oat-border',
    'Wool rug, oatmeal with a border',
    [2.0, 1.4],
    's:boucle:oatmeal',
    'p:cream',
  ),
  rug('kit/bedroom/rug-bedside', 'Small bedside rug, sage', [1.2, 0.7], 's:knit:sage', 'p:cream'),
  blind,
  desktopBooks,
];
