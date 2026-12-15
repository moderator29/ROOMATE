/**
 * The flat's close-up props, rebuilt after main's contact-sheet review on
 * 15 December: each one reads as the real object at arm's length. Pages have
 * a block and a curve, crisps curl, cloth drapes with folds and shows its
 * weave, a clock has a clean segment display, a phone has a real outline.
 */

import { barHandle, bottle, bowl } from './forms.ts';
import { mug, plate } from './flat-kitchen.ts';
import { cable } from './flat-living-small.ts';
import { filleted, lathe, panel, place, puck, slab, sweep, type Part, type Vec3 } from '../mesh.ts';
import { recipe, REG } from './recipe.ts';
import { bend, prism, roundedRect, sheet } from './shapes.ts';
import type { KitRecipe } from './types.ts';

const flat = (
  register: readonly [string, string],
  tags: readonly string[],
  id: string,
  name: string,
  kind: KitRecipe['kind'],
  mount: KitRecipe['mount'],
  use: string,
  build: () => Part[],
): KitRecipe => recipe('flat', id, name, register, kind, mount, tags, use, build);

/** A seeded wobble in -1..1, so every rebuild matches. */
const wobble = (i: number, salt: number): number =>
  Math.sin(i * 12.9898 + salt * 78.233) * 0.5 + Math.sin(i * 3.7 + salt) * 0.5;

/* Living room */

const coasters = flat(
  REG.living,
  ['living'],
  'kit/living/coaster-stack',
  'A stack of cork coasters',
  'prop-small',
  'surface',
  'On the coffee table, unused',
  () => {
    const disc = (): Part =>
      lathe(
        [
          [0, 0],
          [0.0485, 0],
          [0.05, 0.0006],
          [0.05, 0.0034],
          [0.0485, 0.004],
          [0, 0.004],
        ],
        40,
        's:concrete:wood-light',
        { sharp: [1, 4] },
      );
    const out: Part[] = [0, 1, 2, 3, 4].map((i) =>
      place(disc(), [wobble(i, 1) * 0.003, i * 0.0041, wobble(i, 2) * 0.003], [0, i * 23, 0]),
    );
    out.push(place(disc(), [0.085, 0, 0.03], [0, 0, 0]));
    return out;
  },
);

const openBook = flat(
  REG.living,
  ['living'],
  'kit/living/open-book',
  'Paperback left open, face up',
  'prop-small',
  'surface',
  'On the side table or the sofa arm',
  () => {
    const [w, d, block] = [0.125, 0.19, 0.012];
    // The top of each half rises from the gutter and falls gently to the fore-edge.
    const top = (x: number): number =>
      block +
      0.006 * Math.sin(Math.min(1, x / 0.035) * (Math.PI / 2)) -
      0.004 * (x / w) ** 2 -
      0.007 * (1 - Math.min(1, x / 0.012));
    const half = (side: 1 | -1): Part[] => {
      const pages = bend(slab([w, block, d], 0.0008, 'p:paper', 1), (x, y, z) => {
        const along = x + w / 2;
        return [side * (along + 0.002), y > 0 ? top(along) : 0.002, z];
      });
      const cover = bend(
        slab([w + 0.004, 0.0016, d + 0.006], 0.0006, 'p:terracotta', 1),
        (x, y, z) => [side * (x + w / 2 + 0.002), y, z],
      );
      return [pages, cover];
    };
    return [
      ...half(1),
      ...half(-1),
      // The spine under the gutter, a soft curve of card.
      sheet(
        (u, v) => [
          Math.cos(Math.PI * u) * 0.004,
          0.0008 - Math.sin(Math.PI * u) * 0.0025,
          (v - 0.5) * (d + 0.006),
        ],
        6,
        1,
        0.0012,
        'p:terracotta',
      ),
      // A ribbon marker lying across the right page.
      place(
        slab([0.006, 0.0005, 0.2], 0.0002, 'p:ink-blue', 1),
        [0.04, top(0.04) + 0.0005, 0.03],
        [0, 6, 0],
      ),
    ];
  },
);

/** A thin curled crisp: a saddle-bent disc with a rippled rim. */
function crisp(i: number): Part {
  const r = 0.018 + (i % 3) * 0.004;
  return sheet(
    (u, v) => {
      const a = u * Math.PI * 2;
      const rr = r * v * (1 + 0.08 * Math.sin(a * 5 + i));
      const x = Math.cos(a) * rr;
      const z = Math.sin(a) * rr * 0.85;
      return [x, (0.35 * (x * x - z * z)) / r + 0.002 * Math.sin(a * 3 + i), z];
    },
    16,
    3,
    0.0008,
    i % 4 === 0 ? 'p:ochre' : 'p:lemon',
  );
}

const snackBowl = flat(
  REG.living,
  ['living'],
  'kit/living/snack-bowl',
  'Bowl of crisps, half eaten',
  'prop-small',
  'surface',
  'On the coffee table; the crumbs are a decal',
  () => {
    const out: Part[] = [bowl(0.09, 0.06, 0.004, 'p:sage')];
    for (let i = 0; i < 18; i += 1) {
      const a = i * 2.4;
      const reach = 0.012 + (i % 5) * 0.013;
      out.push(
        place(
          crisp(i),
          [
            Math.cos(a) * reach,
            0.012 + (1 - reach / 0.07) * 0.02 + (i % 3) * 0.006,
            Math.sin(a) * reach,
          ],
          [wobble(i, 3) * 40, i * 47, wobble(i, 4) * 40],
        ),
      );
    }
    out.push(place(crisp(19), [0.11, 0.004, 0.03], [8, 30, 0]));
    return out;
  },
);

/** A folded garment: soft rolled edges, the fabric's weave, a sleeve or hem showing. */
function folded(size: Vec3, material: string, at: Vec3, turn: number): Part[] {
  const [w, h, d] = size;
  const body = bend(slab([w, h, d], h * 0.48, material, 3), (x, y, z) => [
    x,
    y + (y > 0 ? 0.004 * Math.cos((x / w) * Math.PI) * Math.cos((z / d) * Math.PI) : 0),
    z,
  ]);
  const fold = place(slab([w * 0.96, 0.006, d * 0.5], 0.003, material, 2), [
    0,
    h / 2 + 0.002,
    d * 0.2,
  ]);
  return [body, fold].map((part) => place(part, [at[0], at[1] + h / 2, at[2]], [0, turn, 0]));
}

const laundry = flat(
  REG.living,
  ['living', 'bedroom'],
  'kit/living/laundry-folded',
  'Clean laundry, half folded',
  'prop',
  'surface',
  'On the armchair that nobody folds, or the end of a bed',
  () => [
    ...folded([0.32, 0.035, 0.26], 's:knit:oatmeal', [0, 0, 0], 0),
    ...folded([0.3, 0.03, 0.24], 's:linen:ink-blue', [0.01, 0.035, 0.005], 4),
    ...folded([0.31, 0.04, 0.25], 's:knit:sage', [-0.01, 0.065, -0.004], -3),
    ...folded([0.28, 0.028, 0.22], 's:linen:cream', [0.005, 0.105, 0.01], 7),
    // A shirt not folded: draped half over the stack and down the side.
    sheet(
      (u, v) => {
        const x = (u - 0.5) * 0.34;
        const along = v * 0.5;
        const y = along < 0.26 ? 0.14 + 0.006 * Math.sin(u * 9) : 0.14 - (along - 0.26) * 0.9;
        const z = along < 0.26 ? -0.12 + along : 0.14 + (along - 0.26) * 0.18;
        return [x + 0.004 * Math.sin(v * 20), y + 0.005 * Math.sin(u * 14 + v * 6), z];
      },
      18,
      20,
      0.003,
      's:linen:terracotta',
      [0.34, 0.5],
    ),
    ...[0, 1].map((i) =>
      place(
        slab([0.05, 0.02, 0.12], 0.009, 's:knit:charcoal', 2),
        [0.24 + i * 0.03, 0.01, 0.06 + i * 0.01],
        [0, 20 + i * 12, 0],
      ),
    ),
  ],
);

const blind = flat(
  REG.living,
  ['living', 'bedroom'],
  'kit/living/roller-blind-linen',
  'Roller blind, linen, half down',
  'prop',
  'wall',
  'In a window recess: a linen blind, half drawn',
  () => {
    const [w, top, drop] = [1.2, 1.25, 0.62];
    return [
      // Brackets, the roller tube with fabric wound on it, the hem bar and the chain.
      ...[-1, 1].map((s) =>
        place(slab([0.012, 0.07, 0.07], 0.004, 'p:warm-white', 2), [
          s * (w / 2 + 0.006),
          top,
          0.035,
        ]),
      ),
      sweep(
        [
          [-w / 2, top, 0.04],
          [w / 2, top, 0.04],
        ],
        0.026,
        's:linen:cream',
        24,
      ),
      sheet(
        (u, v) => [
          (u - 0.5) * (w - 0.03),
          top - 0.02 - v * drop,
          0.066 + 0.002 * Math.sin(u * 40) * v,
        ],
        24,
        6,
        0.0012,
        's:linen:cream',
        [w, drop],
      ),
      sweep(
        [
          [-w / 2 + 0.01, top - drop - 0.03, 0.066],
          [w / 2 - 0.01, top - drop - 0.03, 0.066],
        ],
        [
          [-0.012, -0.004],
          [0.012, -0.004],
          [0.012, 0.004],
          [-0.012, 0.004],
        ],
        'p:brushed-steel',
        4,
      ),
      sweep(
        filleted(
          [
            [w / 2 + 0.016, top, 0.05],
            [w / 2 + 0.016, top - 0.7, 0.052],
            [w / 2 + 0.03, top - 0.72, 0.052],
            [w / 2 + 0.03, top, 0.05],
          ],
          0.012,
          3,
        ),
        0.0016,
        'p:chrome',
        5,
      ),
      place(puck(0.006, 0.03, 0.002, 'p:warm-white', 10), [w / 2 + 0.023, top - 0.75, 0.052]),
    ];
  },
);

/* Kitchen */

const crock = flat(
  REG.kitchen,
  ['kitchen'],
  'kit/kitchen/utensil-crock',
  'Utensil crock: spoons, a whisk, a spatula, a ladle',
  'prop-small',
  'surface',
  'By the hob',
  () => {
    const out: Part[] = [
      lathe(
        [
          [0, 0],
          [0.058, 0],
          [0.063, 0.01],
          [0.064, 0.15],
          [0.06, 0.156],
          [0.056, 0.15],
          [0.055, 0.012],
          [0, 0.012],
        ],
        32,
        'p:terracotta',
      ),
    ];
    // Each tool leans out of the crock from a foot inside it.
    const tool = (foot: Vec3, tip: Vec3, parts: Part[]): Part[] => {
      const dx = tip[0] - foot[0];
      const dz = tip[2] - foot[2];
      const tilt = (Math.atan2(Math.hypot(dx, dz), tip[1] - foot[1]) * 180) / Math.PI;
      const yaw = (Math.atan2(dx, dz) * 180) / Math.PI;
      return parts.map((part) => place(part, foot, [tilt, yaw, 0]));
    };
    const length = 0.3;
    // Wooden spoon: a tapered oak handle and a shallow carved bowl.
    out.push(
      ...tool(
        [0.02, 0.015, 0.01],
        [0.1, 0.32, 0.04],
        [
          lathe(
            [
              [0, 0],
              [0.007, 0.005],
              [0.0065, length - 0.02],
              [0.0045, length],
              [0, length + 0.002],
            ],
            10,
            's:oak',
          ),
          place(
            bend(
              lathe(
                [
                  [0, 0],
                  [0.024, 0.004],
                  [0.028, 0.012],
                  [0.026, 0.014],
                  [0.02, 0.008],
                  [0, 0.006],
                ],
                18,
                's:oak',
              ),
              (x, y, z) => [x, y, z * 1.45],
            ),
            [0, length + 0.03, 0],
            [90, 0, 0],
          ),
        ],
      ),
    );
    // Spatula: walnut handle, thin walnut blade with a rounded end.
    out.push(
      ...tool(
        [-0.02, 0.015, 0.015],
        [-0.1, 0.33, 0.05],
        [
          lathe(
            [
              [0, 0],
              [0.008, 0.005],
              [0.007, length],
              [0, length + 0.002],
            ],
            10,
            's:walnut',
          ),
          place(
            prism(roundedRect(0.065, 0.085, 0.02), 0.004, 's:walnut', 0.0008),
            [0, length + 0.045, 0],
            [90, 0, 0],
          ),
        ],
      ),
    );
    // Ladle: one brushed-steel stem bent into a hook, and a deep bowl.
    out.push(
      ...tool(
        [0.005, 0.015, -0.025],
        [0.04, 0.3, -0.1],
        [
          sweep(
            filleted(
              [
                [0, 0, 0],
                [0, length, 0],
                [0, length + 0.03, 0.03],
                [0, length + 0.01, 0.05],
              ],
              0.02,
              4,
            ),
            [
              [-0.007, -0.0015],
              [0.007, -0.0015],
              [0.007, 0.0015],
              [-0.007, 0.0015],
            ],
            'p:brushed-steel',
            4,
          ),
          place(
            lathe(
              [
                [0, -0.04],
                [0.02, -0.036],
                [0.036, -0.022],
                [0.042, 0],
                [0.04, 0.002],
                [0.034, -0.02],
                [0.019, -0.033],
                [0, -0.037],
              ],
              24,
              'p:brushed-steel',
            ),
            [0, 0.0, 0],
          ),
        ],
      ).map((part) => place(part, [0, 0.03, 0])),
    );
    // Whisk: a steel handle and eight wire loops.
    const whisk: Part[] = [
      lathe(
        [
          [0, 0],
          [0.011, 0.004],
          [0.012, 0.12],
          [0.009, 0.13],
          [0, 0.131],
        ],
        14,
        'p:brushed-steel',
      ),
    ];
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI;
      const ring: Vec3[] = [];
      for (let k = 0; k <= 20; k += 1) {
        const t = (k / 20) * Math.PI * 2;
        ring.push([
          Math.cos(a) * Math.sin(t) * 0.032,
          0.125 + 0.13 * (1 - Math.cos(t)) * 0.5,
          Math.sin(a) * Math.sin(t) * 0.032,
        ]);
      }
      whisk.push(sweep(ring, 0.0012, 'p:chrome', 5, false));
    }
    out.push(...tool([-0.01, 0.015, -0.02], [-0.07, 0.29, -0.09], whisk));
    return out;
  },
);

/** A glass bottle with its liquid inside, a paper label band, and a cork or a steel pourer. */
function oilBottle(
  radius: number,
  height: number,
  liquid: string,
  fill: number,
  pourer: boolean,
  at: Vec3,
): Part[] {
  const neck = radius * 0.36;
  const shoulder = height * 0.62;
  const glass = lathe(
    [
      [0, 0],
      [radius * 0.92, 0],
      [radius, radius * 0.12],
      [radius, shoulder],
      [radius * 0.7, shoulder + radius * 0.6],
      [neck, height * 0.86],
      [neck, height],
      [neck * 0.8, height],
      [neck * 0.8, height * 0.86],
      [radius * 0.94, shoulder],
      [radius * 0.94, radius * 0.16],
      [0, radius * 0.14],
    ],
    28,
    'glass',
  );
  const level = shoulder * fill;
  const contents = lathe(
    [
      [0, radius * 0.15],
      [radius * 0.93, radius * 0.17],
      [radius * 0.93, level],
      [0, level],
    ],
    28,
    liquid,
  );
  const label = lathe(
    [
      [radius + 0.0006, shoulder * 0.3],
      [radius + 0.0008, shoulder * 0.3],
      [radius + 0.0008, shoulder * 0.62],
      [radius + 0.0006, shoulder * 0.62],
    ],
    28,
    'p:paper',
    { arc: Math.PI * 1.2 },
  );
  const top = pourer
    ? [
        place(
          lathe(
            [
              [0, 0],
              [neck * 1.05, 0],
              [neck * 1.05, 0.016],
              [neck * 0.5, 0.02],
              [0, 0.02],
            ],
            16,
            'p:brushed-steel',
          ),
          [0, height - 0.008, 0],
        ),
        sweep(
          filleted(
            [
              [0, height + 0.01, 0],
              [0, height + 0.045, 0],
              [0.02, height + 0.06, 0],
            ],
            0.01,
            3,
          ),
          0.0035,
          'p:brushed-steel',
          8,
        ),
      ]
    : [
        place(
          lathe(
            [
              [0, 0],
              [neck * 0.82, 0],
              [neck * 0.95, 0.028],
              [neck * 0.9, 0.03],
              [0, 0.03],
            ],
            16,
            's:oak:sand',
          ),
          [0, height - 0.014, 0],
        ),
      ];
  return [glass, contents, label, ...top].map((part) => place(part, at));
}

const oils = flat(
  REG.kitchen,
  ['kitchen'],
  'kit/kitchen/oil-bottles',
  'Oil and vinegar bottles, glass',
  'prop-small',
  'surface',
  'By the hob, an oil ring under them',
  () => [
    ...oilBottle(0.034, 0.29, 'p:ochre', 0.75, true, [0, 0, 0]),
    ...oilBottle(0.028, 0.24, 'p:wood-dark', 0.5, false, [0.08, 0, 0.025]),
  ],
);

const sinkDishes = flat(
  REG.kitchen,
  ['kitchen'],
  'kit/kitchen/sink-dishes',
  'Dirty dishes stacked for the sink',
  'prop-small',
  'surface',
  'In the sink; the sim picks how many from the mess level',
  () => {
    const out: Part[] = [0, 1, 2, 3].map((i) =>
      place(
        plate(0.13, 'p:porcelain'),
        [wobble(i, 5) * 0.006, i * 0.012, wobble(i, 6) * 0.006],
        [wobble(i, 7) * 2, i * 30, 0],
      ),
    );
    // Smears of sauce and crumbs on the top plate.
    const smear = (at: Vec3, size: number, colour: string, i: number): Part =>
      place(
        bend(puck(size, 0.002, 0.001, colour, 14), (x, y, z) => [
          x * (1 + 0.4 * Math.sin(Math.atan2(z, x) * 3 + i)),
          y,
          z * (0.7 + 0.3 * Math.cos(Math.atan2(z, x) * 2 + i)),
        ]),
        at,
        [0, i * 50, 0],
      );
    const top = 0.036 + 0.011;
    out.push(
      smear([0.01, top, 0.0], 0.04, 'p:tomato', 1),
      smear([-0.04, top, 0.03], 0.018, 'p:tomato', 2),
      smear([0.03, top, -0.04], 0.012, 'p:crust', 3),
    );
    // A fork across the plate: a flat stem and four tines.
    const fork: Part[] = [
      sweep(
        filleted(
          [
            [-0.1, 0.004, 0],
            [0.0, 0.0, 0],
            [0.04, 0.003, 0],
          ],
          0.03,
          3,
        ),
        [
          [-0.006, -0.0012],
          [0.006, -0.0012],
          [0.006, 0.0012],
          [-0.006, 0.0012],
        ],
        'p:brushed-steel',
        4,
      ),
    ];
    for (let t = 0; t < 4; t += 1)
      fork.push(
        sweep(
          [
            [0.04, 0.003, -0.0075 + t * 0.005],
            [0.085, 0.006, -0.0075 + t * 0.005],
          ],
          [
            [-0.0012, -0.0011],
            [0.0012, -0.0011],
            [0.0012, 0.0011],
            [-0.0012, 0.0011],
          ],
          'p:brushed-steel',
          4,
        ),
      );
    out.push(...fork.map((part) => place(part, [0.0, top + 0.003, 0.02], [0, 25, 0])));
    out.push(place(bowl(0.075, 0.055, 0.004, 'p:sage'), [0.15, 0.03, 0.05], [14, 0, 0]));
    out.push(...mug('p:terracotta').map((part) => place(part, [-0.15, 0.045, 0.06], [0, 50, 75])));
    return out;
  },
);

/* Bedroom */

/** One seven-segment digit, segments by letter (a top, then clockwise, g the middle). */
function digit(value: string, at: Vec3, w: number, h: number, material: string): Part[] {
  const lit: Record<string, string> = {
    '0': 'abcdef',
    '1': 'bc',
    '2': 'abdeg',
    '3': 'abcdg',
    '4': 'bcfg',
    '5': 'acdfg',
    '6': 'acdefg',
    '7': 'abc',
    '8': 'abcdefg',
    '9': 'abcdfg',
  };
  const t = w * 0.18;
  const seg: Record<string, [number, number, boolean]> = {
    a: [0, h / 2, true],
    g: [0, 0, true],
    d: [0, -h / 2, true],
    b: [w / 2, h / 4, false],
    c: [w / 2, -h / 4, false],
    e: [-w / 2, -h / 4, false],
    f: [-w / 2, h / 4, false],
  };
  return [...(lit[value] ?? '')].map((name) => {
    const [x, y, horizontal] = seg[name] ?? [0, 0, true];
    const size: Vec3 = horizontal ? [w - t * 1.2, t, 0.0008] : [t, h / 2 - t * 1.2, 0.0008];
    return place(
      slab(size, t * 0.45, material, 1),
      [at[0] + x, at[1] + y, at[2]],
      [0, 0, horizontal ? 0 : -4],
    );
  });
}

const alarmClock = flat(
  REG.bedroom,
  ['bedroom'],
  'kit/bedroom/alarm-clock',
  'Slim alarm clock, segment display',
  'prop-small',
  'surface',
  'On the bedside table: the alarm war',
  () => {
    const [w, h, d] = [0.14, 0.055, 0.04];
    const out: Part[] = [
      place(prism(roundedRect(w, d, 0.008), h, 'p:warm-white', 0.0015), [0, 0, 0]),
      place(slab([w - 0.012, h - 0.012, 0.002], 0.002, 'p:gloss-black', 1), [
        0,
        h / 2,
        d / 2 + 0.0004,
      ]),
      place(slab([0.012, 0.004, 0.012], 0.002, 'p:plastic-grey', 1), [0.04, h + 0.002, 0]),
    ];
    const y = h / 2;
    const z = d / 2 + 0.0018;
    [...'0730'].forEach((value, i) =>
      out.push(
        ...digit(
          value,
          [-0.042 + i * 0.024 + (i > 1 ? 0.008 : 0), y, z],
          0.013,
          0.026,
          'p:led-warm',
        ),
      ),
    );
    out.push(
      place(slab([0.0024, 0.0024, 0.0008], 0.001, 'p:led-warm', 1), [-0.002, y + 0.005, z]),
      place(slab([0.0024, 0.0024, 0.0008], 0.001, 'p:led-warm', 1), [-0.002, y - 0.005, z]),
    );
    return out;
  },
);

const nightlight = flat(
  REG.bedroom,
  ['bedroom'],
  'kit/bedroom/nightlight',
  'Plug-in night light with a frosted dome',
  'prop-small',
  'wall',
  'In a socket by the bedroom door',
  () => [
    place(
      prism(roundedRect(0.086, 0.086, 0.012), 0.009, 'p:plastic-white', 0.0015),
      [0, 0.043, 0],
      [90, 0, 0],
    ),
    place(
      prism(roundedRect(0.062, 0.062, 0.016), 0.02, 'p:plastic-white', 0.003),
      [0, 0.043, 0.009],
      [90, 0, 0],
    ),
    place(
      lathe(
        [
          [0, 0],
          [0.024, 0],
          [0.023, 0.006],
          [0.018, 0.012],
          [0.009, 0.016],
          [0, 0.017],
        ],
        28,
        'p:warm-light',
      ),
      [0, 0.043, 0.029],
      [90, 0, 0],
    ),
    place(puck(0.003, 0.002, 0.0008, 'p:gloss-black', 10), [0.022, 0.065, 0.03], [90, 0, 0]),
  ],
);

/** A phone lying screen up: a real rounded outline, a camera bump underneath, a lit screen. */
function phoneFlat(at: Vec3, turn: number): Part[] {
  const [w, d, t] = [0.072, 0.152, 0.008];
  return [
    prism(roundedRect(w, d, 0.011, 5), t, 'p:graphite', 0.0012),
    place(prism(roundedRect(w - 0.005, d - 0.005, 0.009, 5), 0.0006, 'p:gloss-black', 0.0002), [
      0,
      t,
      0,
    ]),
    place(panel(w - 0.01, d - 0.014, 'label:art:7', [0, 0, 1, 1], 'y'), [0, t + 0.0008, 0]),
    place(prism(roundedRect(0.012, 0.004, 0.002, 2), 0.0002, 'p:graphite', 0.0001), [
      0,
      t + 0.0009,
      -d / 2 + 0.012,
    ]),
  ].map((part) => place(part, at, [0, turn, 0]));
}

const charger = flat(
  REG.bedroom,
  ['bedroom'],
  'kit/bedroom/charger-bedside',
  'Phone on a charging pad',
  'prop-small',
  'surface',
  'On the bedside table, its cable snaking to the socket',
  () => [
    lathe(
      [
        [0, 0],
        [0.048, 0],
        [0.05, 0.002],
        [0.05, 0.008],
        [0.047, 0.01],
        [0, 0.01],
      ],
      36,
      'p:charcoal',
    ),
    place(
      lathe(
        [
          [0, 0],
          [0.044, 0],
          [0.044, 0.0008],
          [0, 0.0008],
        ],
        36,
        's:knit:charcoal',
      ),
      [0, 0.01, 0],
    ),
    place(puck(0.003, 0.002, 0.0008, 'p:status-green', 8), [0, 0.006, 0.05], [90, 0, 0]),
    ...phoneFlat([0, 0.011, 0.01], -12),
    cable(
      [
        [0, 0.004, -0.05],
        [-0.02, 0.003, -0.11],
        [-0.07, 0.002, -0.14],
        [-0.11, 0.002, -0.1],
        [-0.15, 0.002, -0.16],
      ],
      'p:warm-white',
      0.0018,
    ),
  ],
);

const wardrobe = flat(
  REG.bedroom,
  ['bedroom'],
  'kit/bedroom/wardrobe-oak',
  'Wardrobe, oak, one door ajar with a sleeve out',
  'furniture',
  'floor',
  'Against a bedroom wall',
  () => {
    const [w, h, d] = [1.0, 2.0, 0.58];
    const body = 0.06 + (h - 0.06) / 2;
    const out: Part[] = [
      place(slab([w, h - 0.06, d - 0.04], 0.008, 's:oak', 2, 'y'), [0, body, -0.02]),
      place(slab([w - 0.04, 0.06, d - 0.08], 0.004, 'p:matte-black', 1), [0, 0.03, -0.02]),
      // The dark inside, seen through the open door.
      place(slab([w / 2 - 0.03, h - 0.12, 0.002], 0.001, 'p:charcoal', 1), [
        -w / 4,
        body,
        d / 2 - 0.039,
      ]),
      place(slab([w / 2 - 0.006, h - 0.07, 0.02], 0.004, 's:oak', 2, 'y'), [
        w / 4,
        body,
        d / 2 - 0.03,
      ]),
      ...barHandle(0.16, [0.035, 1.05, d / 2 - 0.02], 'p:brushed-steel', true),
    ];
    // The left door, open 18 degrees on its hinge.
    const door = [
      place(slab([w / 2 - 0.006, h - 0.07, 0.02], 0.004, 's:oak', 2, 'y'), [w / 4, body, 0.01]),
      ...barHandle(0.16, [w / 2 - 0.035, 1.05, 0.02], 'p:brushed-steel', true),
    ];
    out.push(...door.map((part) => place(part, [-w / 2, 0, d / 2 - 0.04], [0, -18, 0])));
    // A knit sleeve hanging out of the gap.
    out.push(
      sheet(
        (u, v) => {
          const a = u * Math.PI * 2;
          const r = 0.04 - v * 0.012;
          const path = filleted(
            [
              [-0.06, 1.38, d / 2 - 0.06],
              [-0.04, 1.3, d / 2 + 0.03],
              [-0.02, 1.05, d / 2 + 0.07],
              [0.0, 0.82, d / 2 + 0.05],
            ],
            0.08,
            4,
          );
          const k = Math.min(path.length - 1, Math.floor(v * (path.length - 1)));
          const p = path[k] ?? [0, 0, 0];
          return [p[0] + Math.cos(a) * r, p[1], p[2] + Math.sin(a) * r * 0.7];
        },
        12,
        10,
        0.002,
        's:knit:ink-blue',
        [0.25, 0.6],
      ),
    );
    return out;
  },
);

/* Bathroom */

const toothpaste = flat(
  REG.bath,
  ['bath'],
  'kit/bath/toothpaste-squeezed',
  'Toothpaste tube, squeezed in the middle',
  'prop-small',
  'surface',
  'On the basin edge',
  () => {
    const length = 0.15;
    // Round at the shoulder, flattening to a wide crimp; squeezed and dented a third of the way up.
    const shape = (x: number, y: number, z: number): Vec3 => {
      const t = Math.max(0, Math.min(1, y / length));
      const flatten = 1 - 0.9 * t ** 1.2;
      const pinch = 1 - 0.55 * Math.exp(-(((t - 0.36) / 0.07) ** 2));
      // The dent: one face pushed in, off centre, where a thumb pressed.
      const dent =
        z > 0 ? 1 - 0.5 * Math.exp(-(((t - 0.34) / 0.06) ** 2) - ((x - 0.004) / 0.01) ** 2) : 1;
      const sag = 0.004 * Math.sin(t * Math.PI);
      return [
        x * (1 + 0.6 * t ** 0.8) * (1 + 0.15 * (1 - pinch)),
        y,
        z * flatten * pinch * dent + sag,
      ];
    };
    const tube = bend(
      lathe(
        Array.from({ length: 15 }, (_, i): [number, number] => [0.0165, (i / 14) * length]).concat([
          [0, length],
        ]),
        20,
        'p:warm-white',
      ),
      shape,
    );
    // The crimp: a flat sealed strip with fine ridges across it.
    const crimp: Part[] = [
      place(slab([0.046, 0.012, 0.0035], 0.0012, 'p:warm-white', 1), [0, length + 0.005, 0.0012]),
      ...Array.from({ length: 5 }, (_, i) =>
        place(slab([0.044, 0.0008, 0.0042], 0.0003, 'p:terracotta', 1), [
          0,
          length + 0.001 + i * 0.002,
          0.0012,
        ]),
      ),
    ];
    // A ribbed screw cap on a short shoulder.
    const ribs: [number, number][] = [[0, 0]];
    for (let i = 0; i <= 6; i += 1) ribs.push([i % 2 === 0 ? 0.0115 : 0.0122, 0.002 + i * 0.0024]);
    ribs.push([0.0105, 0.018], [0.004, 0.019], [0, 0.019]);
    const cap = place(lathe(ribs, 20, 'p:terracotta'), [0, -0.025, 0]);
    const shoulder = lathe(
      [
        [0.0165, 0],
        [0.012, -0.004],
        [0.0068, -0.006],
        [0.0068, -0.008],
        [0, -0.008],
      ],
      24,
      'p:warm-white',
    );
    return [tube, ...crimp, cap, shoulder].map((part) => place(part, [0, 0.012, 0], [0, 0, -90]));
  },
);

const hairdryer = flat(
  REG.bath,
  ['bath', 'bedroom'],
  'kit/bath/hairdryer',
  'Hairdryer with its cable coiled',
  'prop-small',
  'surface',
  'On the windowsill',
  () => {
    const r = 0.042;
    const out: Part[] = [
      // Body along x: a vented back, the barrel, and a flattened nozzle.
      place(
        lathe(
          [
            [0, 0],
            [r * 0.7, 0],
            [r, 0.012],
            [r, 0.12],
            [r * 0.85, 0.135],
            [r * 0.6, 0.15],
            [r * 0.6, 0.152],
            [0, 0.152],
          ],
          32,
          'p:warm-white',
        ),
        [0, 0, 0],
        [0, 0, -90],
      ),
      place(
        bend(
          lathe(
            [
              [r * 0.58, 0],
              [r * 0.62, 0],
              [r * 0.7, 0.05],
              [r * 0.66, 0.052],
              [r * 0.56, 0.004],
            ],
            28,
            'p:graphite',
          ),
          (x, y, z) => [x * (1 + (y / 0.05) * 0.5), y, z * (1 - (y / 0.05) * 0.55)],
        ),
        [0.15, 0, 0],
        [0, 0, -90],
      ),
      place(
        lathe(
          [
            [0, 0],
            [r * 0.66, 0],
            [r * 0.66, 0.003],
            [0, 0.003],
          ],
          32,
          'p:charcoal',
        ),
        [-0.002, 0, 0],
        [0, 0, 90],
      ),
    ];
    // Back grille rings.
    for (let i = 1; i < 4; i += 1)
      out.push(
        place(
          lathe(
            [
              [r * 0.17 * i, 0],
              [r * 0.17 * i + 0.002, 0],
              [r * 0.17 * i + 0.002, 0.002],
              [r * 0.17 * i, 0.002],
            ],
            28,
            'p:warm-white',
          ),
          [-0.003, 0, 0],
          [0, 0, 90],
        ),
      );
    // The handle hangs down and back from under the barrel, with two buttons.
    const handle = [
      lathe(
        [
          [0, 0],
          [0.019, 0],
          [0.02, 0.02],
          [0.018, 0.13],
          [0.012, 0.142],
          [0, 0.144],
        ],
        20,
        'p:warm-white',
      ),
      place(slab([0.014, 0.024, 0.008], 0.003, 'p:graphite', 1), [0, 0.04, 0.019]),
      place(slab([0.012, 0.012, 0.006], 0.003, 'p:terracotta', 1), [0, 0.075, 0.019]),
    ];
    out.push(...handle.map((part) => place(part, [0.05, -0.02, 0], [180, 0, -12])));
    // Cable coiled round the handle and off along the sill.
    for (let i = 0; i < 3; i += 1)
      out.push(
        place(
          lathe(
            [
              [0.021, 0],
              [0.025, 0.003],
              [0.021, 0.006],
            ],
            16,
            'p:charcoal',
          ),
          [0.05 - 0.014 - i * 0.011 * Math.sin(0.21), -0.09 - i * 0.012, 0],
          [0, 0, -12],
        ),
      );
    out.push(
      cable(
        [
          [0.02, -0.165, 0],
          [0.0, -0.17, 0.04],
          [-0.05, -0.172, 0.08],
          [-0.12, -0.172, 0.06],
        ],
        'p:charcoal',
        0.003,
      ),
    );
    // Lying on its side on the sill.
    return out.map((part) => place(part, [0, 0, 0], [90, 0, 0]));
  },
);

const mirrorCabinet = flat(
  REG.bath,
  ['bath'],
  'kit/bath/mirror-cabinet',
  'Mirror cabinet, door ajar, shelves crammed',
  'prop',
  'wall',
  'Over the basin',
  () => {
    const [w, h, d] = [0.6, 0.7, 0.14];
    const out: Part[] = [
      place(slab([w, h, 0.012], 0.003, 'p:stone', 1), [0, h / 2, -d / 2 + 0.006]),
      ...[-1, 1].map((s) =>
        place(slab([0.018, h, d], 0.004, 'p:warm-white', 2), [s * (w / 2 - 0.009), h / 2, 0]),
      ),
      ...[0.009, h - 0.009].map((y) =>
        place(slab([w, 0.018, d], 0.004, 'p:warm-white', 2), [0, y, 0]),
      ),
      ...[0.24, 0.47].map((y) =>
        place(slab([w - 0.04, 0.008, d - 0.03], 0.002, 'glass', 1), [0, y, -0.008]),
      ),
      place(slab([w - 0.04, 0.004, 0.012], 0.002, 'p:led-warm', 1), [0, h - 0.022, d / 2 - 0.02]),
    ];
    // Crammed shelves: bottles, pumps, jars and tubes, each a different height.
    const shelves = [0.018, 0.248, 0.478];
    const items: [number, number, string, string][] = [
      [0.022, 0.15, 'p:soft-blue', 'p:warm-white'],
      [0.02, 0.12, 'p:warm-white', 'p:matte-black'],
      [0.026, 0.1, 'p:clay', 'p:brass'],
      [0.018, 0.16, 'p:sage', 'p:warm-white'],
      [0.024, 0.08, 'p:porcelain', 'p:charcoal'],
      [0.017, 0.13, 'p:ochre', 'p:warm-white'],
    ];
    shelves.forEach((y, row) => {
      let x = -w / 2 + 0.05;
      let i = row * 2;
      while (x < w / 2 - 0.05) {
        const [radius, height, body, cap] = items[i % items.length] ?? [
          0.02,
          0.1,
          'p:warm-white',
          'p:warm-white',
        ];
        const tall = Math.min(height, 0.2);
        out.push(
          ...bottle(radius, tall, body, cap, {
            neck: radius * 0.5,
            capHeight: 0.022,
            sides: 12,
          }).map((part) => place(part, [x + radius, y + 0.004, -0.01 + (i % 2) * 0.012])),
        );
        x += radius * 2 + 0.008;
        i += 1;
      }
    });
    // The mirrored door, hinged on the left and open 35 degrees: the glass catches the room, the gap shows the shelves.
    const door = [
      place(slab([w, h, 0.018], 0.005, 'p:warm-white', 2), [w / 2, h / 2, 0.009]),
      place(panel(w - 0.016, h - 0.016, 'p:mirror'), [w / 2, h / 2, 0.0185]),
    ];
    out.push(...door.map((part) => place(part, [-w / 2, 0, d / 2], [0, -35, 0])));
    return out;
  },
);

/* Hall and balcony */

const intercom = flat(
  REG.hall,
  ['hall'],
  'kit/hall/doorbell-panel',
  'Intercom panel, brushed metal',
  'prop-small',
  'wall',
  'By the front door at shoulder height',
  () => {
    const [w, h] = [0.1, 0.24];
    const out: Part[] = [
      place(
        prism(roundedRect(w, h, 0.006), 0.008, 's:brushed:brushed-steel', 0.0012),
        [0, h / 2, 0],
        [90, 0, 0],
      ),
      place(
        prism(roundedRect(0.06, 0.042, 0.004), 0.001, 'p:gloss-black', 0.0003),
        [0, h - 0.045, 0.0085],
        [90, 0, 0],
      ),
      place(slab([0.05, 0.032, 0.0008], 0.002, 'p:screen-on', 1), [0, h - 0.045, 0.0096]),
      place(puck(0.006, 0.002, 0.001, 'p:gloss-black', 14), [0, h - 0.016, 0.009], [90, 0, 0]),
    ];
    // Speaker holes, then the call button with its light ring.
    for (let row = 0; row < 3; row += 1)
      for (let col = 0; col < 5; col += 1)
        out.push(
          place(
            puck(0.0016, 0.001, 0.0004, 'p:charcoal', 6),
            [-0.016 + col * 0.008, h - 0.09 - row * 0.008, 0.0085],
            [90, 0, 0],
          ),
        );
    out.push(
      place(
        lathe(
          [
            [0.014, 0],
            [0.016, 0],
            [0.016, 0.0012],
            [0.014, 0.0012],
          ],
          28,
          'p:cool-light',
        ),
        [0, 0.06, 0.008],
        [90, 0, 0],
      ),
    );
    out.push(
      place(
        lathe(
          [
            [0, 0],
            [0.0135, 0],
            [0.0135, 0.003],
            [0.012, 0.004],
            [0, 0.004],
          ],
          28,
          's:brushed:brushed-steel',
        ),
        [0, 0.06, 0.008],
        [90, 0, 0],
      ),
    );
    return out;
  },
);

/** A cloth hanging over a line: the two halves drop with soft vertical folds. */
export function hungCloth(
  width: number,
  front: number,
  back: number,
  folds: number,
  material: string,
  at: Vec3,
): Part {
  const total = front + back + 0.02;
  return sheet(
    (u, v) => {
      const s = v * total;
      const x = (u - 0.5) * width;
      let y: number;
      let z: number;
      if (s < front) {
        y = -front + s;
        z = 0.008 + 0.012 * (1 - s / front);
      } else if (s < front + 0.02) {
        const a = ((s - front) / 0.02) * Math.PI;
        y = Math.sin(a) * 0.006;
        z = Math.cos(a) * 0.008;
      } else {
        const q = s - front - 0.02;
        y = -q;
        z = -0.008 - 0.01 * (q / back);
      }
      const depth = Math.min(1, -y / 0.12);
      const fold = Math.sin(u * Math.PI * 2 * folds) * 0.012 * depth;
      return [at[0] + x + fold * 0.3, at[1] + y, at[2] + z + fold * Math.sign(z || 1)];
    },
    Math.max(8, folds * 6),
    18,
    0.002,
    material,
    [width, total],
  );
}

const washing = flat(
  REG.hall,
  ['hall', 'balcony'],
  'kit/hall/balcony-washing',
  'Drying rack with washing',
  'furniture',
  'floor',
  'On the balcony',
  () => {
    const out: Part[] = [];
    for (const s of [-1, 1])
      out.push(
        sweep(
          [
            [s * 0.5, 0, -0.3],
            [s * 0.5, 0.95, 0],
            [s * 0.5, 0, 0.3],
          ],
          0.008,
          'p:warm-white',
          8,
          false,
        ),
      );
    for (let i = 0; i < 6; i += 1)
      out.push(
        sweep(
          [
            [-0.5, 0.93, -0.06 + i * 0.024],
            [0.5, 0.93, -0.06 + i * 0.024],
          ],
          0.003,
          'p:warm-white',
          6,
        ),
      );
    out.push(hungCloth(0.32, 0.34, 0.3, 3, 's:linen:cream', [-0.3, 0.935, -0.036]));
    out.push(hungCloth(0.2, 0.22, 0.2, 2, 's:knit:sage', [-0.02, 0.935, 0.012]));
    out.push(hungCloth(0.36, 0.42, 0.36, 3, 's:terry:clay', [0.26, 0.935, -0.012]));
    out.push(hungCloth(0.08, 0.14, 0.12, 1, 's:knit:charcoal', [0.07, 0.935, 0.06]));
    return out;
  },
);

export const FLAT_CLOSEUPS: readonly KitRecipe[] = [
  coasters,
  openBook,
  snackBowl,
  laundry,
  blind,
  crock,
  oils,
  sinkDishes,
  alarmClock,
  nightlight,
  charger,
  wardrobe,
  toothpaste,
  hairdryer,
  mirrorCabinet,
  intercom,
  washing,
];
