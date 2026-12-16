/**
 * The street kit: the hero corner, Market Row and Fairlight Square. Street
 * furniture is manufactured, so it is built here: powder-coated steel, cast
 * iron, oak slats, real municipal sizes. Snow lies on top as soft mounds,
 * tagged `snow`, so a summer street can use the same pieces without it.
 * No lettering, no logos, no national colours: the post box is an invented blue.
 */

import {
  cushion,
  disc,
  filleted,
  lathe,
  place,
  puck,
  recomputeNormals,
  slab,
  sweep,
  type Part,
  type Vec3,
} from '../mesh.ts';
import { bookRow } from './forms.ts';
import { bend } from './shapes.ts';
import { cable } from './flat-living-small.ts';
import { mug } from './flat-kitchen.ts';
import { recipe, REG } from './recipe.ts';
import type { KitRecipe } from './types.ts';

export const street =
  (family: string) =>
  (
    name: string,
    id: string,
    title: string,
    kind: KitRecipe['kind'],
    mount: KitRecipe['mount'],
    tags: readonly string[],
    use: string,
    build: () => Part[],
  ): KitRecipe =>
    recipe(
      'street',
      `kit/${family}/${name}`,
      title,
      id === 'shop' ? REG.shop : REG.street,
      kind,
      mount,
      [family, ...tags],
      use,
      build,
    );

const corner = street('street');
const market = street('market');
const square = street('square');

/** A soft mound of snow lying on a top of `size`, at `at` (its underside). */
export function snowCap(size: readonly [number, number], depth: number, at: Vec3): Part {
  return place(
    cushion([size[0], depth, size[1]], Math.min(depth * 0.5, size[0] / 3), 0.35, 'p:snow', 2),
    [at[0], at[1] + depth / 2, at[2]],
  );
}

/** A wheelie bin, 240 litres: tapered body, hinged lid (open by `lid` degrees), wheels at the back. */
function wheelieBin(colour: string, lid: number, at: Vec3, turn: number): Part[] {
  const [w, h, d] = [0.58, 1.0, 0.72];
  const shell = place(
    slab([w, h - 0.08, d], 0.035, colour, 2),
    [0, (h - 0.08) / 2 + 0.05, 0],
    [0, 0, 0],
    [1, 1, 1],
  );
  const lidPart = place(
    place(slab([w + 0.03, 0.04, d + 0.05], 0.015, colour, 2), [0, 0, d / 2 + 0.01]),
    [0, h - 0.02, -d / 2 - 0.02],
    [-lid, 0, 0],
  );
  const wheels = [-1, 1].map((s) =>
    place(
      puck(0.1, 0.05, 0.012, 'p:rubber', 18),
      [s * (w / 2 - 0.02), 0.1, -d / 2 + 0.06],
      [0, 0, 90],
    ),
  );
  const handle = sweep(
    [
      [-w / 2 + 0.06, h - 0.05, -d / 2 - 0.05],
      [w / 2 - 0.06, h - 0.05, -d / 2 - 0.05],
    ],
    0.014,
    'p:charcoal',
    10,
  );
  return [shell, lidPart, ...wheels, handle].map((part) => place(part, at, [0, turn, 0]));
}

const binsOut = corner(
  'bins-out',
  'street',
  'Wheelie bins out on collection day',
  'furniture',
  'floor',
  ['film'],
  'At the kerb by the building door, lids not quite shut',
  () => [
    ...wheelieBin('p:charcoal', 8, [-0.33, 0, 0], 4),
    ...wheelieBin('p:deep-sage', 14, [0.35, 0, 0.04], -7),
    place(slab([0.2, 0.18, 0.06], 0.01, 'p:cardboard', 1), [0.33, 0.98, 0.28], [-30, 10, 0]),
  ],
);

const gritBin = corner(
  'grit-bin',
  'street',
  'Grit bin, lid propped open',
  'furniture',
  'floor',
  ['film', 'snow'],
  'On the corner, by the crossing',
  () => {
    const [w, h, d] = [0.8, 0.6, 0.56];
    const yellow = 'p:weathered-yellow';
    // A moulded body, narrower at the foot, with a rolled rim and two stiffening ribs.
    const body = bend(slab([w, h, d], 0.07, yellow, 3), (x, y, z) => {
      const taper = 0.86 + 0.14 * (y / h + 0.5);
      return [x * taper, y, z * taper];
    });
    const out: Part[] = [
      place(body, [0, h / 2 + 0.04, 0]),
      ...[-1, 1].flatMap((side) => [
        place(slab([w + 0.03, 0.045, 0.05], 0.02, yellow, 2), [
          0,
          h + 0.02,
          side * (d / 2 - 0.005),
        ]),
        place(slab([0.05, 0.045, d - 0.02], 0.02, yellow, 2), [
          side * (w / 2 - 0.005),
          h + 0.02,
          0,
        ]),
        // Ribs moulded into the front, and a skid under each end.
        place(
          bend(slab([0.07, h - 0.14, 0.03], 0.012, yellow, 2), (x, y, z) => [x, y, z - y * 0.1]),
          [side * 0.2, h / 2 + 0.06, d / 2 - 0.035],
        ),
        place(slab([0.08, 0.05, d * 0.86], 0.015, 'p:rubber', 1), [
          side * (w / 2 - 0.12),
          0.025,
          0,
        ]),
      ]),
      // Grit heaped inside, a little spilled over the rim.
      place(slab([w - 0.1, 0.02, d - 0.1], 0.008, 'p:sand', 1), [0, h - 0.03, 0]),
    ];
    const heap = lathe(
      Array.from({ length: 7 }, (_, i) => {
        const t = i / 6;
        return [0.3 * (1 - t) ** 0.7, 0.09 * Math.sin((t * Math.PI) / 2)] as [number, number];
      }),
      20,
      'p:sand',
    );
    const hp = heap.position;
    for (let i = 0; i < hp.length; i += 3) {
      const lump = 1 + 0.08 * Math.sin((hp[i] ?? 0) * 41) * Math.cos((hp[i + 2] ?? 0) * 37);
      hp[i + 1] = (hp[i + 1] ?? 0) * lump;
    }
    recomputeNormals(heap);
    out.push(place(heap, [0.05, h - 0.025, 0.02], [0, 0, 0], [1, 1, 0.8]));
    for (let i = 0; i < 9; i += 1)
      out.push(
        place(puck(0.012 + (i % 3) * 0.004, 0.01, 0.004, 'p:stone', 6), [
          -0.25 + ((i * 37) % 50) / 100,
          h + 0.045 + (i % 2) * 0.01,
          -0.18 + ((i * 23) % 36) / 100,
        ]),
      );
    // The lid: sloped, hinged at the back on two hinges, propped part open.
    const lid: Part[] = [
      place(
        bend(slab([w + 0.07, 0.04, d + 0.06], 0.02, yellow, 3), (x, y, z) => [x, y + z * 0.12, z]),
        [0, 0, (d + 0.06) / 2],
      ),
      place(slab([w + 0.07, 0.06, 0.025], 0.01, yellow, 2), [0, -0.03, d + 0.05]),
      place(slab([0.22, 0.025, 0.04], 0.01, 'p:dark-steel', 1), [0, -0.005, d + 0.075]),
    ];
    for (const part of lid) out.push(place(part, [0, h + 0.06, -d / 2 - 0.02], [-34, 0, 0]));
    for (const x of [-0.25, 0.25])
      out.push(
        place(
          puck(0.022, 0.08, 0.006, 'p:dark-steel', 12),
          [x, h + 0.055, -d / 2 - 0.03],
          [0, 0, 90],
        ),
      );
    // A stay holding the lid, and a scoop left in the grit.
    out.push(
      sweep(
        [
          [w / 2 - 0.06, h + 0.04, -0.1],
          [w / 2 - 0.06, h + 0.3, 0.06],
        ],
        0.007,
        'p:dark-steel',
        6,
      ),
      place(
        lathe(
          [
            [0.02, 0],
            [0.09, 0.006],
            [0.095, 0.045],
            [0.088, 0.045],
            [0.08, 0.012],
            [0.02, 0.008],
          ],
          16,
          'p:matte-black',
          { arc: Math.PI },
        ),
        [-0.18, h + 0.04, 0.06],
        [-20, 40, 0],
      ),
      sweep(
        [
          [-0.18, h + 0.07, 0.06],
          [-0.05, h + 0.25, 0.2],
        ],
        0.012,
        'p:wood-light',
        8,
      ),
    );
    return out;
  },
);

const postBox = corner(
  'post-box',
  'street',
  'Post box, invented blue, snow cap',
  'furniture',
  'floor',
  ['film', 'snow'],
  'On the pavement by the corner shop',
  () => [
    lathe(
      [
        [0, 0],
        [0.23, 0],
        [0.23, 0.08],
        [0.2, 0.1],
        [0.2, 1.3],
        [0.23, 1.34],
        [0.23, 1.38],
        [0.16, 1.48],
        [0, 1.5],
      ],
      32,
      'p:ink-blue',
    ),
    place(slab([0.24, 0.035, 0.06], 0.012, 'p:matte-black', 2), [0, 1.18, 0.19]),
    place(slab([0.2, 0.26, 0.02], 0.01, 'p:ink-blue', 2), [0, 0.72, 0.198]),
    place(puck(0.012, 0.01, 0.003, 'p:brass', 12), [0.07, 0.72, 0.21], [90, 0, 0]),
    place(cushion([0.38, 0.07, 0.38], 0.03, 0.45, 'p:snow', 2), [0, 1.48, 0]),
  ],
);

const bookSwap = corner(
  'book-swap-box',
  'street',
  'Book-swap box on a post',
  'prop',
  'floor',
  [],
  'By a front garden wall: take one, leave one',
  () => {
    const [w, h, d] = [0.55, 0.5, 0.32];
    const y = 1.0;
    return [
      sweep(
        [
          [0, 0, 0],
          [0, y, 0],
        ],
        [
          [-0.04, -0.04],
          [0.04, -0.04],
          [0.04, 0.04],
          [-0.04, 0.04],
        ],
        's:oak',
        4,
      ),
      place(slab([w, 0.02, d], 0.006, 's:oak', 2, 'x'), [0, y + 0.01, 0]),
      place(slab([w, 0.02, d], 0.006, 's:oak', 2, 'x'), [0, y + h / 2, 0]),
      ...[-1, 1].map((s) =>
        place(slab([0.02, h, d], 0.006, 's:oak', 2, 'y'), [s * (w / 2 - 0.01), y + h / 2, 0]),
      ),
      place(slab([w, h, 0.015], 0.004, 's:oak', 1, 'y'), [0, y + h / 2, -d / 2 + 0.008]),
      place(
        lathe(
          [
            [0, 0],
            [0.33, 0],
            [0.33, 0.02],
            [0, 0.2],
          ],
          4,
          'p:sage',
          { sharp: [1, 2] },
        ),
        [0, y + h, 0],
        [0, 45, 0],
        [1.2, 1, 0.75],
      ),
      ...bookRow(w - 0.06, 0.2, 0.15, 3, [0, y + 0.02, 0]),
      ...bookRow(w - 0.06, 0.18, 0.15, 8, [0, y + h / 2 + 0.01, 0]),
      place(slab([w - 0.03, h - 0.03, 0.006], 0.003, 'glass', 1), [0, y + h / 2, d / 2 - 0.003]),
    ];
  },
);

const bollards = corner(
  'bollards',
  'street',
  'Black bollards with snow caps',
  'prop',
  'floor',
  ['film', 'snow'],
  'Along the kerb at the corner',
  () =>
    [-0.75, 0, 0.75].flatMap((x) => [
      place(
        lathe(
          [
            [0, 0],
            [0.09, 0],
            [0.09, 0.02],
            [0.075, 0.04],
            [0.07, 0.86],
            [0.078, 0.88],
            [0.078, 0.9],
            [0.05, 0.96],
            [0, 0.97],
          ],
          24,
          'p:cast-iron',
        ),
        [x, 0, 0],
      ),
      place(
        lathe(
          [
            [0.072, 0],
            [0.074, 0],
            [0.074, 0.03],
            [0.072, 0.03],
          ],
          24,
          'p:brass',
        ),
        [x, 0.78, 0],
      ),
      place(cushion([0.13, 0.05, 0.13], 0.025, 0.5, 'p:snow', 2), [x, 0.97, 0]),
    ]),
);

const benchIron = corner(
  'bench-iron',
  'street',
  'Cast-iron bench, oak slats, snow on top',
  'furniture',
  'floor',
  ['film', 'snow'],
  'On the pavement by the square',
  () => {
    const length = 1.8;
    const end = (x: number): Part =>
      sweep(
        filleted(
          [
            [x, 0, 0.28],
            [x, 0.42, 0.22],
            [x, 0.44, -0.2],
            [x, 0.82, -0.3],
          ],
          0.08,
          5,
        ),
        [
          [-0.02, -0.035],
          [0.02, -0.035],
          [0.02, 0.035],
          [-0.02, 0.035],
        ],
        'p:cast-iron',
        4,
      );
    const out: Part[] = [
      end(-length / 2 + 0.15),
      end(length / 2 - 0.15),
      sweep(
        [
          [-length / 2 + 0.15, 0.08, 0.27],
          [-length / 2 + 0.15, 0.08, -0.22],
        ],
        0.025,
        'p:cast-iron',
        8,
      ),
      sweep(
        [
          [length / 2 - 0.15, 0.08, 0.27],
          [length / 2 - 0.15, 0.08, -0.22],
        ],
        0.025,
        'p:cast-iron',
        8,
      ),
    ];
    for (let i = 0; i < 4; i += 1)
      out.push(
        place(slab([length, 0.03, 0.085], 0.01, 's:oak:wood-dark', 2, 'x'), [
          0,
          0.46,
          0.18 - i * 0.11,
        ]),
      );
    for (let i = 0; i < 3; i += 1)
      out.push(
        place(
          slab([length, 0.085, 0.03], 0.01, 's:oak:wood-dark', 2, 'x'),
          [0, 0.56 + i * 0.1, -0.24 - i * 0.025],
          [-14, 0, 0],
        ),
      );
    out.push(snowCap([length - 0.2, 0.38], 0.05, [0, 0.475, -0.02]));
    return out;
  },
);

const scooter = corner(
  'scooter-parked',
  'street',
  'E-scooter parked badly, unbranded',
  'prop',
  'floor',
  ['film'],
  'Across the pavement, of course',
  () => {
    const deck = place(slab([0.15, 0.05, 0.72], 0.02, 'p:graphite', 2), [0, 0.1, 0]);
    const wheel = (z: number): Part[] => [
      place(puck(0.11, 0.05, 0.02, 'p:rubber', 20), [0, 0.11, z], [0, 0, 90]),
      place(puck(0.06, 0.055, 0.01, 'p:dark-steel', 14), [0, 0.11, z], [0, 0, 90]),
    ];
    const stem = sweep(
      [
        [0, 0.12, 0.38],
        [0, 1.1, 0.48],
      ],
      0.022,
      'p:graphite',
      12,
    );
    const bars = sweep(
      [
        [-0.25, 1.1, 0.48],
        [0.25, 1.1, 0.48],
      ],
      0.016,
      'p:matte-black',
      10,
    );
    const parts = [
      deck,
      ...wheel(-0.36),
      ...wheel(0.42),
      stem,
      bars,
      place(slab([0.08, 0.04, 0.02], 0.008, 'p:screen-on', 1), [0, 1.1, 0.46], [-20, 0, 0]),
      place(slab([0.01, 0.2, 0.03], 0.004, 'p:safety-orange', 1), [0.03, 0.4, 0.42], [10, 0, 0]),
    ];
    // Left on its kickstand, leaning.
    return parts.map((part) => place(part, [0, 0, 0], [0, 35, 6]));
  },
);

const satellite = corner(
  'satellite-dish',
  'street',
  'Offset satellite dish on a wall bracket',
  'prop-small',
  'wall',
  [],
  "On a neighbour's wall",
  () => {
    // An oval offset dish facing out and a little up, the feed arm from its lower rim.
    const tilt = 75;
    const centre: Vec3 = [0, 0.36, 0.34];
    const dish = lathe(
      [
        [0, 0],
        [0.1, 0.006],
        [0.2, 0.026],
        [0.28, 0.052],
        [0.3, 0.06],
        [0.296, 0.068],
        [0.27, 0.058],
        [0.19, 0.032],
        [0.09, 0.014],
        [0, 0.01],
      ],
      36,
      'p:plastic-white',
      { sharp: [4, 5] },
    );
    const out: Part[] = [
      place(dish, centre, [tilt, 0, 0], [1, 1, 1.12]),
      // Wall plate, arm out from the wall, a short mast and the clamp behind the dish.
      place(slab([0.1, 0.16, 0.012], 0.004, 'p:powder-grey', 1), [0, 0.2, 0.006]),
      ...[-1, 1].flatMap((side) => [
        place(puck(0.008, 0.006, 0.002, 'p:dark-steel', 8), [0.03 * side, 0.26, 0.012], [90, 0, 0]),
        place(puck(0.008, 0.006, 0.002, 'p:dark-steel', 8), [0.03 * side, 0.14, 0.012], [90, 0, 0]),
      ]),
      sweep(
        [
          [0, 0.2, 0.01],
          [0, 0.2, 0.26],
        ],
        0.019,
        'p:powder-grey',
        12,
        true,
      ),
      sweep(
        [
          [0, 0.12, 0.27],
          [0, 0.46, 0.27],
        ],
        0.02,
        'p:powder-grey',
        12,
        true,
      ),
      place(slab([0.07, 0.12, 0.06], 0.01, 'p:plastic-grey', 1), [0, 0.36, 0.3], [tilt - 90, 0, 0]),
      // Feed arm up to the receiver at the dish's focus, which looks back into the dish.
      sweep(
        [
          [0, 0.1, 0.42],
          [0, 0.16, 0.6],
          [0, 0.2, 0.72],
        ],
        0.011,
        'p:plastic-grey',
        8,
        true,
      ),
      place(puck(0.026, 0.09, 0.008, 'p:plastic-white', 16), [0, 0.2, 0.76], [-70, 0, 0]),
      place(
        lathe(
          [
            [0.012, 0],
            [0.032, 0.035],
            [0.032, 0.04],
            [0, 0.04],
          ],
          16,
          'p:plastic-grey',
        ),
        [0, 0.23, 0.68],
        [-70, 0, 0],
      ),
      cable(
        [
          [0, 0.19, 0.74],
          [0, 0.13, 0.62],
          [0, 0.1, 0.4],
          [0, 0.16, 0.26],
          [0.02, 0.15, 0.02],
          [0.02, -0.1, 0.02],
        ],
        'p:matte-black',
        0.004,
      ),
    ];
    return out;
  },
);

const doorbellCam = corner(
  'doorbell-cam',
  'street',
  'Video doorbell, glowing ring',
  'prop-small',
  'wall',
  [],
  "By a neighbour's door",
  () => [
    place(slab([0.06, 0.13, 0.025], 0.02, 'p:graphite', 3), [0, 0.065, 0.0125]),
    place(puck(0.012, 0.004, 0.002, 'p:gloss-black', 16), [0, 0.1, 0.026], [90, 0, 0]),
    place(
      lathe(
        [
          [0.016, 0],
          [0.02, 0],
          [0.02, 0.004],
          [0.016, 0.004],
        ],
        24,
        'p:cool-light',
      ),
      [0, 0.04, 0.025],
      [90, 0, 0],
    ),
    place(puck(0.015, 0.004, 0.002, 'p:charcoal', 20), [0, 0.04, 0.026], [90, 0, 0]),
  ],
);

/** A bistro chair, folded flat against something. */
export function foldedChair(at: Vec3, turn: number, lean: number): Part[] {
  const parts: Part[] = [];
  for (const s of [-1, 1])
    parts.push(
      sweep(
        [
          [s * 0.19, 0, 0],
          [s * 0.19, 0.86, 0.04],
        ],
        0.01,
        'p:street-green',
        8,
      ),
    );
  for (let i = 0; i < 5; i += 1)
    parts.push(place(slab([0.36, 0.05, 0.014], 0.005, 's:oak', 1, 'x'), [0, 0.5 + i * 0.07, 0.03]));
  return parts.map((part) => place(part, at, [lean, turn, 0]));
}

export function bistroTable(at: Vec3): Part[] {
  return [
    place(
      lathe(
        [
          [0, 0],
          [0.24, 0],
          [0.24, 0.015],
          [0.03, 0.04],
          [0, 0.04],
        ],
        28,
        'p:street-green',
      ),
      at,
    ),
    place(
      sweep(
        [
          [0, 0.03, 0],
          [0, 0.72, 0],
        ],
        0.022,
        'p:street-green',
        12,
      ),
      at,
    ),
    place(
      lathe(
        [
          [0, 0],
          [0.32, 0],
          [0.32, 0.025],
          [0, 0.025],
        ],
        36,
        's:marble',
      ),
      [at[0], at[1] + 0.72, at[2]],
    ),
  ];
}

export function patioHeater(at: Vec3): Part[] {
  return [
    lathe(
      [
        [0, 0],
        [0.24, 0],
        [0.24, 0.5],
        [0.06, 0.52],
        [0.04, 2.0],
        [0.4, 2.12],
        [0.4, 2.15],
        [0, 2.18],
      ],
      28,
      'p:dark-steel',
      { sharp: [2, 3, 5, 6] },
    ),
    place(
      lathe(
        [
          [0.06, 0],
          [0.12, 0],
          [0.12, 0.25],
          [0.06, 0.25],
        ],
        24,
        'p:warm-light',
      ),
      [0, 1.75, 0],
    ),
  ].map((part) => place(part, at));
}

const cafeTerrace = corner(
  'cafe-terrace',
  'street',
  'Café terrace: two tables, folded chairs, a heater',
  'furniture',
  'floor',
  ['film', 'snow'],
  'Outside the corner café',
  () => [
    ...bistroTable([-0.5, 0, 0]),
    ...bistroTable([0.6, 0, 0.2]),
    ...foldedChair([-0.5, 0, -0.42], 0, -12),
    ...foldedChair([-0.15, 0, -0.42], 4, -12),
    ...foldedChair([0.6, 0, -0.22], -5, -12),
    ...patioHeater([1.5, 0, -0.2]),
    ...mug('p:warm-white', [0.5, 0.745, 0.25]),
    snowCap([0.4, 0.4], 0.03, [-0.5, 0.745, 0]),
  ],
);

/* Market Row */

const hangingScale = market(
  'scale-hanging',
  'market',
  'Hanging scale with a swinging dish',
  'prop-small',
  'ceiling',
  ['film'],
  "Hooked over the greengrocer's stall bar",
  () => [
    sweep(
      filleted(
        [
          [0, 0.98, 0],
          [0, 1.06, 0],
          [0.05, 1.06, 0],
          [0.05, 1.01, 0],
        ],
        0.02,
        3,
      ),
      0.006,
      'p:brushed-steel',
      8,
    ),
    place(
      lathe(
        [
          [0, 0],
          [0.11, 0],
          [0.12, 0.02],
          [0.12, 0.05],
          [0.11, 0.07],
          [0, 0.07],
        ],
        28,
        'p:warm-white',
      ),
      [0, 0.86, 0.035],
      [-90, 0, 0],
    ),
    place(disc(0.1, 'label:art:4', 32), [0, 0.86, 0.037]),
    sweep(
      [
        [0, 0.74, 0],
        [0, 0.68, 0],
      ],
      0.005,
      'p:brushed-steel',
      8,
    ),
    ...[0, 120, 240].map((a) =>
      sweep(
        [
          [0, 0.68, 0],
          [Math.cos((a * Math.PI) / 180) * 0.15, 0.12, Math.sin((a * Math.PI) / 180) * 0.15],
        ],
        0.002,
        'p:brushed-steel',
        5,
      ),
    ),
    place(
      lathe(
        [
          [0, 0],
          [0.12, 0.005],
          [0.17, 0.04],
          [0.165, 0.045],
          [0.115, 0.01],
          [0, 0.006],
        ],
        32,
        'p:brushed-steel',
      ),
      [0, 0.08, 0],
    ),
  ],
);

const cashTin = market(
  'cash-tin',
  'market',
  'Cash tin and card reader',
  'prop-small',
  'surface',
  ['film'],
  'On the stall counter',
  () => [
    place(slab([0.28, 0.09, 0.2], 0.008, 'p:powder-grey', 2), [0, 0.045, 0]),
    place(
      place(slab([0.28, 0.02, 0.2], 0.008, 'p:powder-grey', 2), [0, 0.01, 0.1]),
      [0, 0.09, -0.1],
      [-100, 0, 0],
    ),
    ...[-0.08, 0, 0.08].map((x) =>
      place(slab([0.07, 0.04, 0.17], 0.004, 'p:dark-steel', 1), [x, 0.07, 0]),
    ),
    place(slab([0.075, 0.02, 0.14], 0.012, 'p:graphite', 2), [0.25, 0.01, 0.03], [0, -15, 0]),
    place(slab([0.05, 0.001, 0.04], 0.002, 'p:screen-on', 1), [0.25, 0.021, 0.0], [0, -15, 0]),
    cable(
      [
        [0.24, 0.01, 0.1],
        [0.2, 0.003, 0.16],
        [0.1, 0.002, 0.16],
        [0.0, 0.002, 0.13],
      ],
      'p:ink-blue',
      0.004,
    ),
  ],
);

const thermos = market(
  'keeper-thermos',
  'market',
  'Thermos and a steaming mug on a crate',
  'prop',
  'floor',
  ['film'],
  "Behind the stall: the keeper's tea",
  () => [
    ...crate([0, 0, 0], 0),
    place(
      lathe(
        [
          [0, 0],
          [0.04, 0],
          [0.042, 0.01],
          [0.042, 0.26],
          [0.034, 0.29],
          [0.034, 0.32],
          [0.038, 0.33],
          [0.038, 0.37],
          [0, 0.38],
        ],
        22,
        'p:deep-sage',
      ),
      [-0.08, 0.3, 0],
    ),
    ...mug('p:warm-white', [0.08, 0.3, 0.03], 40),
  ],
);

/** A slatted wooden crate, 0.5 x 0.3 x 0.35. */
export function crate(at: Vec3, turn: number): Part[] {
  const [w, h, d] = [0.5, 0.3, 0.35];
  const out: Part[] = [];
  for (const z of [-1, 1])
    for (let i = 0; i < 3; i += 1)
      out.push(
        place(slab([w, 0.07, 0.012], 0.003, 's:oak:wood-light', 1, 'x'), [
          0,
          0.05 + i * 0.1,
          (z * d) / 2,
        ]),
      );
  for (const x of [-1, 1]) {
    out.push(
      place(slab([0.012, h, d], 0.003, 's:oak:wood-light', 1, 'z'), [(x * w) / 2, h / 2, 0]),
    );
    out.push(
      place(slab([0.03, h, 0.03], 0.004, 's:oak:wood-light', 1, 'y'), [
        (x * (w - 0.04)) / 2,
        h / 2,
        (d - 0.04) / 2,
      ]),
    );
  }
  out.push(place(slab([w, 0.012, d], 0.003, 's:oak:wood-light', 1, 'x'), [0, 0.006, 0]));
  return out.map((part) => place(part, at, [0, turn, 0]));
}

const palletStack = market(
  'pallet-stack',
  'market',
  'Stack of pallets',
  'furniture',
  'floor',
  [],
  'Behind the stalls',
  () => {
    const pallet = (y: number, turn: number): Part[] => {
      const out: Part[] = [];
      for (let i = 0; i < 7; i += 1)
        out.push(
          place(slab([1.2, 0.022, 0.1], 0.003, 's:oak:sand', 1, 'x'), [
            0,
            y + 0.122,
            -0.39 + i * 0.13,
          ]),
        );
      for (const z of [-0.36, 0, 0.36])
        for (const x of [-0.5, 0, 0.5])
          out.push(place(slab([0.14, 0.078, 0.1], 0.004, 's:oak:sand', 1, 'y'), [x, y + 0.061, z]));
      for (const z of [-0.36, 0, 0.36])
        out.push(place(slab([1.2, 0.022, 0.1], 0.003, 's:oak:sand', 1, 'x'), [0, y + 0.011, z]));
      return out.map((part) => place(part, [0, 0, 0], [0, turn, 0]));
    };
    return [...pallet(0, 0), ...pallet(0.144, 3), ...pallet(0.288, -2), ...pallet(0.432, 5)];
  },
);

const doorstepCrates = market(
  'doorstep-crates',
  'market',
  'Stacked plastic crates on a doorstep',
  'prop',
  'floor',
  [],
  'On a shop doorstep',
  () => {
    const plasticCrate = (at: Vec3, colour: string, turn: number): Part[] => {
      const [w, h, d] = [0.4, 0.3, 0.3];
      const out: Part[] = [place(slab([w, 0.02, d], 0.006, colour, 1), [0, 0.01, 0])];
      for (const s of [-1, 1]) {
        out.push(place(slab([w, h, 0.016], 0.006, colour, 2), [0, h / 2, (s * d) / 2]));
        out.push(place(slab([0.016, h, d], 0.006, colour, 2), [(s * w) / 2, h / 2, 0]));
        out.push(
          place(
            slab([0.12, 0.035, 0.02], 0.012, 'p:charcoal', 2),
            [(s * w) / 2, h - 0.06, 0],
            [0, 90, 0],
          ),
        );
      }
      return out.map((part) => place(part, at, [0, turn, 0]));
    };
    return [
      ...plasticCrate([0, 0, 0], 'p:deep-sage', 0),
      ...plasticCrate([0, 0.3, 0], 'p:soft-blue', 4),
      ...plasticCrate([0.45, 0, 0.05], 'p:deep-sage', -6),
    ];
  },
);

const cctv = market(
  'cctv-dome',
  'market',
  'Small camera dome on a wall arm',
  'prop-small',
  'wall',
  [],
  'High on a building corner (no logo)',
  () => [
    // A small wall plate, a short arm with an elbow, and a dark smoked dome under a cap.
    place(slab([0.05, 0.07, 0.012], 0.004, 'p:graphite', 1), [0, 0, 0.006]),
    sweep(
      filleted(
        [
          [0, 0, 0.01],
          [0, 0, 0.07],
          [0, -0.025, 0.085],
        ],
        0.012,
      ),
      0.009,
      'p:graphite',
      10,
      true,
    ),
    place(puck(0.042, 0.018, 0.006, 'p:graphite', 24), [0, -0.045, 0.1]),
    place(
      lathe(
        [
          [0.038, 0],
          [0.036, -0.016],
          [0.026, -0.03],
          [0, -0.036],
        ],
        24,
        'p:gloss-black',
      ),
      [0, -0.045, 0.1],
    ),
  ],
);

function streetBin(at: Vec3): Part[] {
  return [
    lathe(
      [
        [0, 0],
        [0.2, 0],
        [0.22, 0.05],
        [0.22, 0.85],
        [0.205, 0.85],
        [0.2, 0.06],
        [0, 0.06],
      ],
      28,
      'p:street-green',
    ),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
      place(
        slab([0.04, 0.78, 0.012], 0.004, 'p:street-green', 1),
        [Math.cos((i * Math.PI) / 4) * 0.225, 0.45, Math.sin((i * Math.PI) / 4) * 0.225],
        [0, (-i * 180) / 4 + 90, 0],
      ),
    ),
    place(
      lathe(
        [
          [0.205, 0],
          [0.23, 0],
          [0.235, 0.02],
          [0.18, 0.12],
          [0.1, 0.14],
          [0.1, 0.13],
          [0.17, 0.11],
          [0.215, 0.025],
          [0.205, 0.02],
        ],
        28,
        'p:street-green',
      ),
      [0, 0.85, 0],
    ),
  ].map((part) => place(part, at));
}

const binOverflow = market(
  'bin-overflow',
  'market',
  'Street bin overflowing with cardboard',
  'prop',
  'floor',
  ['film'],
  'At the end of Market Row',
  () => [
    ...streetBin([0, 0, 0]),
    place(slab([0.42, 0.3, 0.02], 0.004, 'p:cardboard', 1), [0.05, 1.05, 0.02], [10, 20, -15]),
    place(slab([0.36, 0.26, 0.02], 0.004, 'p:cardboard', 1), [-0.08, 1.0, -0.06], [-12, -30, 18]),
    place(slab([0.3, 0.18, 0.22], 0.006, 'p:cardboard', 1), [0.25, 0.09, 0.25], [0, 25, 0]),
    place(slab([0.4, 0.012, 0.28], 0.004, 'p:cardboard', 1), [-0.3, 0.006, 0.2], [0, -10, 0]),
  ],
);

/* Fairlight Square */

const publicClock = square(
  'public-clock',
  'square',
  'Square clock on a post',
  'furniture',
  'floor',
  ['film', 'snow'],
  'In the square, set to the sim time',
  () => {
    const y = 3.0;
    const face = (turn: number): Part[] =>
      [
        place(disc(0.27, 'label:art:4', 40), [0, y, 0.081], [0, 0, 0]),
        place(
          lathe(
            [
              [0.27, 0],
              [0.31, 0],
              [0.31, 0.02],
              [0.27, 0.02],
            ],
            40,
            'p:brass',
          ),
          [0, y, 0.07],
          [90, 0, 0],
        ),
      ].map((part) => place(part, [0, 0, 0], [0, turn, 0]));
    return [
      lathe(
        [
          [0, 0],
          [0.22, 0],
          [0.22, 0.12],
          [0.14, 0.2],
          [0.1, 0.4],
          [0.07, 0.5],
          [0.07, 2.6],
          [0.1, 2.66],
          [0, 2.7],
        ],
        28,
        'p:cast-iron',
      ),
      place(
        lathe(
          [
            [0, 0],
            [0.32, 0],
            [0.32, 0.16],
            [0, 0.16],
          ],
          40,
          'p:cast-iron',
        ),
        [0, y, -0.08],
        [90, 0, 0],
      ),
      ...face(0),
      ...face(180),
      place(
        lathe(
          [
            [0, 0],
            [0.12, 0],
            [0.04, 0.2],
            [0.03, 0.26],
            [0, 0.3],
          ],
          20,
          'p:cast-iron',
        ),
        [0, y + 0.32, 0],
      ),
      place(cushion([0.2, 0.05, 0.16], 0.02, 0.5, 'p:snow', 2), [0, y + 0.33, 0]),
    ];
  },
);

const binSquare = square(
  'bin-square',
  'square',
  'Square bins, recycling split',
  'furniture',
  'floor',
  [],
  'Around the square',
  () =>
    [
      { x: -0.25, colour: 'p:graphite', mark: 'p:warm-white' },
      { x: 0.25, colour: 'p:graphite', mark: 'p:status-green' },
    ].flatMap(({ x, colour, mark }) => [
      place(slab([0.46, 0.95, 0.4], 0.03, colour, 2), [x, 0.475, 0]),
      place(slab([0.46, 0.04, 0.4], 0.02, 'p:brushed-steel', 2), [x, 0.97, 0]),
      place(slab([0.22, 0.08, 0.02], 0.02, 'p:gloss-black', 2), [x, 0.82, 0.201]),
      place(slab([0.3, 0.04, 0.004], 0.002, mark, 1), [x, 0.7, 0.201]),
    ]),
);

const bikeDock = square(
  'bike-share-dock',
  'square',
  'Bike dock, five stands',
  'furniture',
  'floor',
  ['film'],
  'On the edge of the square (unbranded)',
  () => {
    const out: Part[] = [place(slab([3.2, 0.05, 0.3], 0.02, 'p:dark-steel', 2), [0, 0.025, 0])];
    for (let i = 0; i < 5; i += 1) {
      const x = -1.4 + i * 0.7;
      out.push(place(slab([0.12, 0.8, 0.16], 0.04, 'p:graphite', 2), [x, 0.45, -0.05]));
      out.push(
        place(
          puck(0.02, 0.006, 0.002, i === 2 ? 'p:signal-red' : 'p:status-green', 12),
          [x, 0.75, 0.032],
          [90, 0, 0],
        ),
      );
    }
    out.push(place(slab([0.4, 1.8, 0.2], 0.05, 'p:graphite', 2), [1.85, 0.9, -0.05]));
    out.push(place(slab([0.3, 0.4, 0.004], 0.01, 'p:screen-on', 1), [1.85, 1.35, 0.052]));
    return out;
  },
);

export const STREET: readonly KitRecipe[] = [
  binsOut,
  gritBin,
  postBox,
  bookSwap,
  bollards,
  benchIron,
  scooter,
  satellite,
  doorbellCam,
  cafeTerrace,
  hangingScale,
  cashTin,
  thermos,
  palletStack,
  doorstepCrates,
  cctv,
  binOverflow,
  publicClock,
  binSquare,
  bikeDock,
];
