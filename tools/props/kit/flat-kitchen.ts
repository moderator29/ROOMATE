/**
 * Flat 3B's kitchen and dining, modelled by us: the island and stools, the
 * hood, the small appliances, and the counter clutter the films see (a
 * kettle, a toaster, an espresso machine, a knife block, a dish rack). Real
 * product sizes; brushed steel, oak, warm white ceramic and matte black.
 */

import { barHandle, bottle, bowl } from './forms.ts';
import { filleted, lathe, panel, place, puck, slab, sweep, type Part, type Vec3 } from '../mesh.ts';
import { fronts, recipe, REG } from './recipe.ts';
import type { KitRecipe } from './types.ts';

const K = REG.kitchen;
const k = (
  id: string,
  name: string,
  kind: KitRecipe['kind'],
  mount: KitRecipe['mount'],
  use: string,
  build: () => Part[],
  tags: readonly string[] = ['kitchen'],
): KitRecipe => recipe('flat', id, name, K, kind, mount, tags, use, build);

/** A mug: turned ceramic body with a rolled rim and a looped handle. */
export function mug(material: string, at: Vec3 = [0, 0, 0], turn = 0): Part[] {
  const r = 0.042;
  const h = 0.095;
  const body = lathe(
    [
      [0, 0],
      [r * 0.86, 0],
      [r * 0.95, 0.006],
      [r, h * 0.3],
      [r, h - 0.003],
      [r - 0.0025, h],
      [r - 0.005, h - 0.003],
      [r - 0.005, 0.01],
      [0, 0.01],
    ],
    24,
    material,
  );
  const handle = sweep(
    filleted(
      [
        [r - 0.004, h * 0.78, 0],
        [r + 0.032, h * 0.74, 0],
        [r + 0.032, h * 0.28, 0],
        [r - 0.004, h * 0.24, 0],
      ],
      0.016,
      4,
    ),
    [
      [-0.006, -0.0035],
      [0.006, -0.0035],
      [0.006, 0.0035],
      [-0.006, 0.0035],
    ],
    material,
  );
  return [place(body, at, [0, turn, 0]), place(handle, at, [0, turn, 0])];
}

/** A dinner plate: a shallow turned dish with a rolled rim. */
export function plate(radius: number, material: string): Part {
  return lathe(
    [
      [0, 0],
      [radius * 0.55, 0],
      [radius * 0.62, 0.006],
      [radius * 0.95, 0.017],
      [radius, 0.02],
      [radius * 0.98, 0.022],
      [radius * 0.62, 0.011],
      [0, 0.011],
    ],
    32,
    material,
  );
}

const island = k(
  'kit/kitchen/island-oak',
  'Kitchen island, oak with marble top',
  'furniture',
  'floor',
  'The centre of an open kitchen: drawers on the cooking side, an overhang to sit at on the other',
  () => {
    const [w, d, h] = [1.8, 0.9, 0.92];
    const top = 0.03;
    const base = h - top;
    return [
      place(slab([w - 0.04, base - 0.08, d - 0.3], 0.008, 's:oak', 2, 'x'), [
        0,
        0.08 + (base - 0.08) / 2,
        -0.15,
      ]),
      place(slab([w - 0.1, 0.08, d - 0.38], 0.006, 'p:matte-black', 1), [0, 0.04, -0.16]),
      ...fronts(w - 0.04, 0.24, 3, base - 0.14, -d / 2 + 0.002 - 0.018, 's:oak', 'x').map((part) =>
        place(part, [0, 0, 0], [0, 180, 0]),
      ),
      ...fronts(w - 0.04, 0.48, 3, 0.08 + 0.26, -d / 2 + 0.002 - 0.018, 's:oak', 'y').map((part) =>
        place(part, [0, 0, 0], [0, 180, 0]),
      ),
      ...[-1, 0, 1].flatMap((i) => [
        ...barHandle(0.32, [i * 0.585, base - 0.1, -d / 2 + 0.002 - 0.018], 'p:brushed-steel').map(
          (part) => place(part, [0, 0, 0], [0, 180, 0]),
        ),
        ...barHandle(0.32, [i * 0.585, 0.08 + 0.46, -d / 2 + 0.002 - 0.018], 'p:brushed-steel').map(
          (part) => place(part, [0, 0, 0], [0, 180, 0]),
        ),
      ]),
      place(slab([w + 0.04, top, d + 0.02], 0.008, 's:marble:warm-white', 3), [0, h - top / 2, 0]),
    ];
  },
);

const barStool = k(
  'kit/kitchen/bar-stool-oak',
  'Bar stool, oak seat on black steel',
  'prop',
  'floor',
  'At the island overhang or a café window counter, in twos and threes',
  () => {
    const seatY = 0.66;
    const r = 0.19;
    const seat = lathe(
      [
        [0, 0],
        [r - 0.02, 0],
        [r - 0.004, 0.006],
        [r, 0.018],
        [r - 0.006, 0.036],
        [r * 0.6, 0.032],
        [0, 0.028],
      ],
      32,
      's:oak',
    );
    const legsOut: Part[] = [];
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const top: Vec3 = [Math.cos(a) * 0.12, seatY, Math.sin(a) * 0.12];
      const foot: Vec3 = [Math.cos(a) * 0.21, 0.01, Math.sin(a) * 0.21];
      legsOut.push(sweep([top, foot], 0.011, 'p:powder-black', 10));
      legsOut.push(place(puck(0.013, 0.01, 0.004, 'p:rubber', 10), [foot[0], 0, foot[2]]));
    }
    const ring: Vec3[] = Array.from({ length: 29 }, (_, i) => {
      const a = (i / 28) * Math.PI * 2;
      return [Math.cos(a) * 0.185, 0.24, Math.sin(a) * 0.185];
    });
    return [
      place(seat, [0, seatY, 0]),
      ...legsOut,
      sweep(ring, 0.008, 'p:powder-black', 8, false),
      place(puck(0.13, 0.012, 0.004, 'p:powder-black', 24), [0, seatY - 0.012, 0]),
    ];
  },
);

const hood = k(
  'kit/kitchen/extractor-hood',
  'Extractor hood, brushed steel chimney',
  'prop',
  'wall',
  'Over the hob on the kitchen wall',
  () => {
    const w = 0.9;
    return [
      place(slab([w, 0.06, 0.5], 0.008, 's:brushed', 2, 'x'), [0, 0.03, 0]),
      place(slab([0.86, 0.004, 0.44], 0.002, 'p:dark-steel', 1), [0, -0.001, 0.01]),
      place(slab([0.28, 0.6, 0.26], 0.006, 's:brushed', 2, 'y'), [0, 0.06 + 0.3, -0.12]),
      place(slab([0.6, 0.05, 0.4], 0.02, 's:brushed', 2, 'x'), [0, 0.075, -0.03]),
      ...[-0.2, 0.2].map((x) =>
        place(slab([0.08, 0.004, 0.04], 0.002, 'p:warm-light', 1), [x, -0.002, 0.16]),
      ),
      ...[0, 1, 2].map((i) =>
        place(
          puck(0.007, 0.004, 0.002, 'p:matte-black', 12),
          [0.28 + i * 0.03, 0.03, 0.251],
          [90, 0, 0],
        ),
      ),
    ];
  },
);

const kettle = k(
  'kit/kitchen/kettle-steel',
  'Kettle, brushed steel on its base',
  'prop-small',
  'surface',
  'On the worktop by the hob; the steam wisp is a separate effect',
  () => {
    const body = lathe(
      [
        [0, 0.02],
        [0.08, 0.02],
        [0.086, 0.03],
        [0.086, 0.06],
        [0.078, 0.16],
        [0.066, 0.21],
        [0.06, 0.215],
        [0, 0.215],
      ],
      28,
      's:brushed',
    );
    const lid = place(
      lathe(
        [
          [0, 0],
          [0.058, 0],
          [0.05, 0.012],
          [0.015, 0.016],
          [0.014, 0.03],
          [0, 0.032],
        ],
        24,
        'p:matte-black',
      ),
      [0, 0.214, 0],
    );
    const base = puck(0.095, 0.02, 0.006, 'p:matte-black', 28);
    const handle = sweep(
      filleted(
        [
          [-0.072, 0.19, 0],
          [-0.12, 0.19, 0],
          [-0.12, 0.06, 0],
          [-0.084, 0.05, 0],
        ],
        0.04,
        5,
      ),
      [
        [-0.012, -0.008],
        [0.012, -0.008],
        [0.012, 0.008],
        [-0.012, 0.008],
      ],
      'p:matte-black',
    );
    const spout = sweep(
      filleted(
        [
          [0.068, 0.15, 0],
          [0.088, 0.18, 0],
          [0.096, 0.205, 0],
        ],
        0.03,
        4,
      ),
      0.012,
      's:brushed',
      10,
    );
    return [
      body,
      lid,
      base,
      handle,
      spout,
      place(slab([0.012, 0.01, 0.008], 0.003, 'p:status-green', 1), [-0.118, 0.05, 0]),
    ];
  },
);

const toaster = k(
  'kit/kitchen/toaster-two',
  'Two-slot toaster, cream',
  'prop-small',
  'surface',
  'On the worktop; the burnt-toast gag starts here',
  () => [
    place(slab([0.29, 0.18, 0.17], 0.035, 'p:cream', 3), [0, 0.01 + 0.09, 0]),
    ...[-0.028, 0.028].map((z) =>
      place(slab([0.2, 0.004, 0.026], 0.008, 'p:matte-black', 1), [0, 0.19, z]),
    ),
    place(slab([0.03, 0.05, 0.016], 0.006, 'p:matte-black', 2), [0.15, 0.14, 0]),
    place(puck(0.012, 0.012, 0.004, 'p:brushed-steel', 16), [0.145, 0.07, 0.03], [0, 0, 90]),
    place(slab([0.27, 0.012, 0.15], 0.004, 'p:brushed-steel', 1), [0, 0.006, 0]),
  ],
);

const coffeeMachine = k(
  'kit/kitchen/coffee-machine',
  'Compact espresso machine with a cup',
  'prop',
  'surface',
  'On the worktop, a used cup under the spout',
  () => [
    place(slab([0.24, 0.31, 0.3], 0.02, 's:brushed', 3, 'y'), [0, 0.155 + 0.03, -0.02]),
    place(slab([0.24, 0.03, 0.34], 0.01, 's:brushed', 2), [0, 0.015, 0]),
    place(slab([0.2, 0.012, 0.12], 0.004, 'p:dark-steel', 1), [0, 0.036, 0.1]),
    place(slab([0.24, 0.05, 0.1], 0.012, 's:brushed', 2), [0, 0.3, 0.16]),
    place(puck(0.032, 0.035, 0.006, 'p:chrome', 20), [0, 0.24, 0.13]),
    place(
      sweep(
        [
          [0, 0.255, 0.13],
          [0, 0.26, 0.24],
        ],
        0.008,
        'p:matte-black',
        8,
      ),
      [0, 0, 0],
    ),
    place(slab([0.18, 0.05, 0.004], 0.002, 'p:gloss-black', 1), [0, 0.3, 0.212]),
    ...[-0.05, 0, 0.05].map((x) =>
      place(puck(0.008, 0.005, 0.002, 'p:warm-white', 12), [x, 0.3, 0.214], [90, 0, 0]),
    ),
    ...mug('p:porcelain').map((part) => place(part, [0, 0.042, 0.13], [0, 90, 0], [0.7, 0.7, 0.7])),
  ],
);

const knifeBlock = k(
  'kit/kitchen/knife-block',
  'Oak knife block, one knife missing',
  'prop-small',
  'surface',
  'On the worktop by the hob; one slot is empty (that knife is in the sink)',
  () => {
    const block = place(
      slab([0.11, 0.24, 0.16], 0.012, 's:oak', 2, 'y'),
      [0, 0.12, 0],
      [-18, 0, 0],
    );
    const handles = [-0.03, 0, 0.03, -0.015].map((x, i) =>
      place(
        slab([0.022, 0.1 - i * 0.012, 0.016], 0.007, 'p:matte-black', 2),
        [x, 0.25 + (i === 3 ? -0.005 : 0), -0.05 + (i === 3 ? 0.03 : 0)],
        [-18, 0, 0],
      ),
    );
    return [block, ...handles.slice(0, 3)];
  },
);

const choppingBoard = k(
  'kit/kitchen/chopping-board',
  'Oak chopping board, leaning',
  'prop-small',
  'surface',
  'Leaning on the splashback behind the worktop',
  () => {
    const board = slab([0.32, 0.45, 0.025], 0.01, 's:oak', 2, 'y');
    const tab = place(
      lathe(
        [
          [0, 0],
          [0.04, 0],
          [0.04, 0.025],
          [0, 0.025],
        ],
        20,
        's:oak',
      ),
      [0, 0.22, -0.0125],
      [90, 0, 0],
    );
    return [place(board, [0, 0.225, 0], [-10, 0, 0]), place(tab, [0, 0.02, 0], [-10, 0, 0])];
  },
);

const utensilCrock = k(
  'kit/kitchen/utensil-crock',
  'Utensil crock with spoons, a whisk and a spatula',
  'prop-small',
  'surface',
  'By the hob',
  () => {
    const crock = lathe(
      [
        [0, 0],
        [0.058, 0],
        [0.062, 0.01],
        [0.062, 0.15],
        [0.058, 0.155],
        [0.054, 0.15],
        [0.054, 0.012],
        [0, 0.012],
      ],
      24,
      'p:terracotta',
    );
    const tools: Part[] = [];
    const lean: [number, number, number][] = [
      [0.02, 0.01, 8],
      [-0.025, 0.015, -10],
      [0.01, -0.025, 4],
      [-0.01, 0.02, -4],
    ];
    lean.forEach(([x, z, tilt], i) => {
      const top: Vec3 = [x * 3, 0.32, z * 3];
      tools.push(sweep([[x, 0.02, z], top], 0.006, i === 3 ? 'p:matte-black' : 'p:wood-light', 8));
      if (i < 2)
        tools.push(
          place(
            slab([0.045, 0.06, 0.008], 0.004, 'p:wood-light', 1),
            [top[0], 0.34, top[2]],
            [0, 0, tilt],
          ),
        );
      if (i === 2)
        tools.push(
          place(
            lathe(
              [
                [0, 0],
                [0.022, 0.02],
                [0.026, 0.05],
                [0.015, 0.08],
                [0, 0.085],
              ],
              10,
              'p:brushed-steel',
            ),
            [top[0], 0.3, top[2]],
          ),
        );
      if (i === 3)
        tools.push(
          place(
            slab([0.06, 0.07, 0.004], 0.006, 'p:matte-black', 1),
            [top[0], 0.35, top[2]],
            [0, 0, tilt],
          ),
        );
    });
    return [crock, ...tools];
  },
);

const spiceRack = k(
  'kit/kitchen/spice-rack',
  'Wall spice rack, oak, with jars',
  'prop',
  'wall',
  'On the kitchen wall; two lids are missing',
  () => {
    const shelf = (y: number): Part[] => [
      place(slab([0.4, 0.016, 0.09], 0.004, 's:oak', 1, 'x'), [0, y, 0]),
      place(
        sweep(
          [
            [-0.2, y + 0.045, 0.04],
            [0.2, y + 0.045, 0.04],
          ],
          0.003,
          'p:brass',
          6,
        ),
        [0, 0, 0],
      ),
    ];
    const jars: Part[] = [];
    const fills = ['p:crust', 'p:terracotta', 'p:leaf-dark', 'p:ochre', 'p:sand', 'p:tomato'];
    [0.008, 0.18].forEach((y, row) => {
      for (let i = 0; i < 6; i += 1) {
        const x = -0.165 + i * 0.066;
        const tall = 0.09;
        jars.push(
          place(
            lathe(
              [
                [0, 0],
                [0.022, 0],
                [0.024, 0.006],
                [0.024, tall - 0.012],
                [0.017, tall - 0.004],
                [0, tall - 0.004],
              ],
              14,
              fills[(i + row) % fills.length] ?? 'p:sand',
            ),
            [x, y + 0.008, -0.005],
          ),
        );
        if (!(row === 0 && (i === 1 || i === 4)))
          jars.push(
            place(puck(0.019, 0.014, 0.003, 'p:matte-black', 14), [
              x,
              y + 0.008 + tall - 0.006,
              -0.005,
            ]),
          );
      }
    });
    return [
      ...shelf(0),
      ...shelf(0.172),
      ...jars,
      place(slab([0.4, 0.34, 0.012], 0.004, 's:oak', 1, 'x'), [0, 0.16, -0.05]),
    ];
  },
);

const oilBottles = k(
  'kit/kitchen/oil-bottles',
  'Oil and vinegar bottles',
  'prop-small',
  'surface',
  'By the hob, an oil ring under them',
  () => [
    ...bottle(0.032, 0.28, 'p:ochre', 'p:matte-black', { neck: 0.012, capHeight: 0.03 }),
    ...bottle(0.028, 0.24, 'p:wood-dark', 'p:brushed-steel', { neck: 0.011, capHeight: 0.025 }).map(
      (part) => place(part, [0.075, 0, 0.02]),
    ),
  ],
);

const pan = k(
  'kit/kitchen/pan-on-hob',
  'Frying pan, with its lid beside it',
  'prop-small',
  'surface',
  'On the hob, the glass lid on the worktop beside it',
  () => {
    const body = lathe(
      [
        [0, 0],
        [0.11, 0],
        [0.125, 0.012],
        [0.14, 0.05],
        [0.136, 0.052],
        [0.12, 0.016],
        [0.105, 0.006],
        [0, 0.006],
      ],
      32,
      'p:graphite',
    );
    const handle = sweep(
      filleted(
        [
          [0.135, 0.04, 0],
          [0.18, 0.05, 0],
          [0.34, 0.075, 0],
        ],
        0.02,
        3,
      ),
      [
        [-0.011, -0.006],
        [0.011, -0.006],
        [0.011, 0.006],
        [-0.011, 0.006],
      ],
      's:oak',
    );
    const lid = place(
      lathe(
        [
          [0, 0],
          [0.14, 0],
          [0.13, 0.02],
          [0.06, 0.04],
          [0, 0.042],
        ],
        32,
        'p:dark-steel',
      ),
      [0.05, 0, 0.32],
    );
    const knob = place(puck(0.018, 0.02, 0.006, 'p:matte-black', 14), [0.05, 0.04, 0.32]);
    return [body, handle, lid, knob];
  },
);

const pot = k(
  'kit/kitchen/pot-steam',
  'Stock pot with lid',
  'prop-small',
  'surface',
  'On the back burner; steam is a separate effect',
  () => [
    lathe(
      [
        [0, 0],
        [0.105, 0],
        [0.11, 0.008],
        [0.11, 0.16],
        [0.113, 0.165],
        [0.104, 0.165],
        [0.104, 0.01],
        [0, 0.01],
      ],
      32,
      's:brushed',
    ),
    place(
      lathe(
        [
          [0, 0],
          [0.112, 0],
          [0.105, 0.012],
          [0.05, 0.028],
          [0, 0.03],
        ],
        32,
        's:brushed',
      ),
      [0, 0.163, 0],
    ),
    place(puck(0.02, 0.022, 0.006, 'p:matte-black', 14), [0, 0.19, 0]),
    ...[-1, 1].map((s) =>
      sweep(
        filleted(
          [
            [s * 0.108, 0.14, -0.03],
            [s * 0.135, 0.14, -0.03],
            [s * 0.135, 0.14, 0.03],
            [s * 0.108, 0.14, 0.03],
          ],
          0.012,
          3,
        ),
        0.005,
        'p:brushed-steel',
        8,
      ),
    ),
  ],
);

const dishRack = k(
  'kit/kitchen/dish-rack',
  'Dish rack with plates, mugs and a cup on a fork',
  'prop',
  'surface',
  'By the sink',
  () => {
    const wire = 'p:brushed-steel';
    const [w, d] = [0.42, 0.3];
    const out: Part[] = [];
    for (const y of [0.012, 0.09]) {
      out.push(
        sweep(
          filleted(
            [
              [-w / 2, y, -d / 2],
              [w / 2, y, -d / 2],
              [w / 2, y, d / 2],
              [-w / 2, y, d / 2],
              [-w / 2, y, -d / 2],
            ],
            0.03,
            3,
          ),
          0.003,
          wire,
          6,
          false,
        ),
      );
    }
    for (let i = 0; i < 9; i += 1) {
      const x = -w / 2 + 0.03 + i * ((w - 0.06) / 8);
      out.push(
        sweep(
          [
            [x, 0.012, -d / 2],
            [x, 0.012, d / 2],
          ],
          0.0025,
          wire,
          6,
        ),
      );
      out.push(
        sweep(
          filleted(
            [
              [x, 0.012, -0.05],
              [x, 0.11, -0.05],
              [x, 0.11, -0.08],
              [x, 0.012, -0.08],
            ],
            0.008,
            2,
          ),
          0.0022,
          wire,
          6,
          false,
        ),
      );
    }
    out.push(place(slab([w + 0.02, 0.01, d + 0.02], 0.004, 'p:plastic-white', 1), [0, 0.005, 0]));
    for (let i = 0; i < 4; i += 1)
      out.push(place(plate(0.12, 'p:porcelain'), [-0.12 + i * 0.045, 0.13, -0.065], [0, 0, 80]));
    // Two mugs upside down on the front rack.
    out.push(...mug('p:sage').map((part) => place(part, [0.13, 0.11, 0.06], [180, 30, 0])));
    out.push(...mug('p:cream').map((part) => place(part, [0.03, 0.11, 0.07], [180, -40, 0])));
    return out;
  },
);

const sinkDishes = k(
  'kit/kitchen/sink-dishes',
  'Dirty dishes for the sink',
  'prop-small',
  'surface',
  'In the sink; the sim picks how many from the mess level',
  () => [
    ...[0, 1, 2].map((i) => place(plate(0.12, 'p:porcelain'), [0, i * 0.013, 0], [3 * i, 0, 4])),
    place(bowl(0.08, 0.06, 0.004, 'p:sage'), [0.1, 0.03, 0.06], [12, 0, 0]),
    ...mug('p:terracotta').map((part) => place(part, [-0.1, 0.04, 0.07], [0, 50, 70])),
    place(
      sweep(
        [
          [0.05, 0.05, -0.05],
          [0.2, 0.06, 0],
        ],
        0.003,
        'p:brushed-steel',
        6,
      ),
      [0, 0, 0],
    ),
  ],
);

const spongeSoap = k(
  'kit/kitchen/sponge-soap',
  'Sponge, scrubber and washing-up liquid',
  'prop-small',
  'surface',
  'By the tap',
  () => [
    place(slab([0.09, 0.02, 0.06], 0.008, 'p:lemon', 2), [0, 0.01, 0]),
    place(slab([0.09, 0.008, 0.06], 0.003, 'p:deep-sage', 1), [0, 0.024, 0]),
    ...bottle(0.03, 0.18, 'p:soft-blue', 'p:warm-white', { neck: 0.012, capHeight: 0.035 }).map(
      (part) => place(part, [0.09, 0, -0.02]),
    ),
    place(
      sweep(
        filleted(
          [
            [0.09, 0.18, -0.02],
            [0.09, 0.195, -0.02],
            [0.125, 0.195, -0.02],
          ],
          0.01,
          2,
        ),
        0.004,
        'p:warm-white',
        6,
      ),
      [0, 0, 0],
    ),
  ],
);

const breadBin = k(
  'kit/kitchen/bread-bin',
  'Bread bin with the lid not quite shut',
  'prop-small',
  'surface',
  'On the worktop; a heel of a loaf shows under the lid',
  () => {
    const [w, h, d] = [0.38, 0.16, 0.24];
    return [
      place(slab([w, h, d], 0.018, 's:oak', 2, 'x'), [0, h / 2, 0]),
      // The lid, hinged at the back, propped open a finger's width by the loaf.
      place(
        place(slab([w + 0.006, 0.02, d + 0.01], 0.008, 'p:cream', 2), [0, 0.01, d / 2]),
        [0, h, -d / 2],
        [-7, 0, 0],
      ),
      place(
        lathe(
          [
            [0, 0],
            [0.055, 0],
            [0.06, 0.03],
            [0.045, 0.07],
            [0, 0.075],
          ],
          16,
          'p:crust',
          { arc: Math.PI },
        ),
        [0.06, h - 0.045, 0.08],
        [0, 90, 0],
      ),
      place(slab([0.1, 0.012, 0.016], 0.005, 'p:matte-black', 1), [0, h + 0.035, d / 2 + 0.01]),
    ];
  },
);

const pedalBin = k(
  'kit/kitchen/bin-pedal',
  'Pedal bin, lid half up',
  'prop-small',
  'floor',
  'At the end of the kitchen run; a bag edge folds over the rim',
  () => {
    const r = 0.14;
    const h = 0.45;
    return [
      lathe(
        [
          [0, 0.02],
          [r - 0.01, 0.02],
          [r, 0.03],
          [r, h - 0.01],
          [r - 0.006, h],
          [0, h],
        ],
        32,
        's:brushed:warm-white',
      ),
      puck(r * 0.96, 0.02, 0.006, 'p:matte-black', 32),
      // The lid, hinged at the back and lifted 35 degrees.
      place(
        place(
          lathe(
            [
              [0, 0],
              [r + 0.004, 0],
              [r + 0.004, 0.015],
              [r - 0.01, 0.03],
              [0, 0.035],
            ],
            32,
            'p:matte-black',
          ),
          [0, 0, r],
        ),
        [0, h, -r],
        [-35, 0, 0],
      ),
      place(
        lathe(
          [
            [r + 0.004, 0],
            [r + 0.012, -0.01],
            [r + 0.012, -0.05],
            [r + 0.004, -0.06],
          ],
          32,
          'p:charcoal',
          { arc: Math.PI * 1.2 },
        ),
        [0, h, 0],
        [0, 200, 0],
      ),
      place(slab([0.09, 0.016, 0.05], 0.006, 'p:matte-black', 1), [0, 0.03, r + 0.02]),
    ];
  },
);

const microwave = k(
  'kit/kitchen/microwave-clock',
  'Microwave with a green clock',
  'prop',
  'surface',
  'On the worktop or a shelf; the clock blinks 00:00 as an effect',
  () => [
    place(slab([0.48, 0.28, 0.36], 0.012, 'p:graphite', 2), [0, 0.14 + 0.01, 0]),
    place(slab([0.34, 0.24, 0.01], 0.004, 'p:gloss-black', 1), [-0.06, 0.15, 0.181]),
    place(slab([0.3, 0.2, 0.004], 0.003, 'p:screen', 1), [-0.06, 0.15, 0.187]),
    place(slab([0.1, 0.24, 0.006], 0.003, 'p:matte-black', 1), [0.185, 0.15, 0.181]),
    place(slab([0.05, 0.014, 0.004], 0.002, 'p:status-green', 1), [0.185, 0.235, 0.186]),
    place(puck(0.02, 0.012, 0.004, 'p:brushed-steel', 16), [0.185, 0.13, 0.184], [90, 0, 0]),
    ...[-0.2, 0.2].flatMap((x) =>
      [-0.14, 0.14].map((z) => place(puck(0.012, 0.01, 0.003, 'p:rubber', 10), [x, 0, z])),
    ),
  ],
);

const laptop = k(
  'kit/kitchen/dining-laptop',
  'Laptop, open, screen on',
  'prop',
  'surface',
  'Open on the dining table or a desk, no stickers',
  () => {
    const [w, d] = [0.31, 0.22];
    const base = slab([w, 0.012, d], 0.005, 's:brushed:stone', 2, 'x');
    const lid = slab([w, d, 0.006], 0.005, 's:brushed:stone', 2, 'x');
    return [
      place(base, [0, 0.006, 0]),
      place(slab([w - 0.04, 0.002, 0.1], 0.001, 'p:charcoal', 1), [0, 0.0125, -0.025]),
      place(slab([0.1, 0.001, 0.06], 0.001, 'p:graphite', 1), [0, 0.0122, 0.065]),
      place(
        lid,
        [
          0,
          0.012 + (d / 2) * Math.cos((15 * Math.PI) / 180),
          -d / 2 - (d / 2) * Math.sin((15 * Math.PI) / 180),
        ],
        [-15, 0, 0],
      ),
      place(
        place(panel(w - 0.02, d - 0.02, 'label:art:8'), [0, 0, 0.0035]),
        [
          0,
          0.012 + (d / 2) * Math.cos((15 * Math.PI) / 180),
          -d / 2 - (d / 2) * Math.sin((15 * Math.PI) / 180),
        ],
        [-15, 0, 0],
      ),
    ];
  },
);

const waterJug = k(
  'kit/kitchen/water-jug',
  'Filter water jug, half full',
  'prop-small',
  'surface',
  'On the worktop',
  () => [
    lathe(
      [
        [0, 0],
        [0.07, 0],
        [0.074, 0.01],
        [0.074, 0.24],
        [0.07, 0.245],
        [0, 0.245],
      ],
      24,
      'glass',
    ),
    lathe(
      [
        [0, 0.006],
        [0.068, 0.006],
        [0.068, 0.12],
        [0, 0.12],
      ],
      24,
      'p:water',
    ),
    place(
      lathe(
        [
          [0, 0],
          [0.076, 0],
          [0.076, 0.022],
          [0, 0.03],
        ],
        24,
        'p:plastic-white',
      ),
      [0, 0.245, 0],
    ),
    sweep(
      filleted(
        [
          [-0.072, 0.22, 0],
          [-0.12, 0.21, 0],
          [-0.12, 0.06, 0],
          [-0.072, 0.05, 0],
        ],
        0.04,
        4,
      ),
      [
        [-0.012, -0.007],
        [0.012, -0.007],
        [0.012, 0.007],
        [-0.012, 0.007],
      ],
      'p:plastic-white',
    ),
  ],
);

const wineRack = k(
  'kit/kitchen/wine-rack',
  'Small wine rack with one bottle left',
  'prop-small',
  'surface',
  'On the worktop or a shelf',
  () => {
    const out: Part[] = [];
    for (const x of [-0.16, 0.16]) {
      out.push(place(slab([0.02, 0.3, 0.24], 0.006, 's:oak', 1, 'y'), [x, 0.15, 0]));
    }
    for (const y of [0.06, 0.2]) {
      for (const z of [-0.08, 0.08])
        out.push(
          sweep(
            [
              [-0.15, y, z],
              [0.15, y, z],
            ],
            0.007,
            'p:powder-black',
            8,
          ),
        );
    }
    out.push(
      ...bottle(0.037, 0.3, 'p:leaf-dark', 'p:wood-dark', { neck: 0.013, capHeight: 0.03 }).map(
        (part) => place(part, [0.06, 0.25, -0.15], [90, 0, 0]),
      ),
    );
    return out;
  },
);

export const FLAT_KITCHEN: readonly KitRecipe[] = [
  kettle,
  toaster,
  coffeeMachine,
  knifeBlock,
  choppingBoard,
  utensilCrock,
  spiceRack,
  oilBottles,
  pan,
  pot,
  dishRack,
  sinkDishes,
  spongeSoap,
  breadBin,
  pedalBin,
  microwave,
  laptop,
  waterJug,
  wineRack,
  island,
  barStool,
  hood,
];
