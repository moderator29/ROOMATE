/**
 * The rest of the street set (docs/SMALL-DETAILS.md §7 to §9): the hero
 * corner's bike, wreath and tree pit; Market Row's stalls; Fairlight
 * Square's benches, terrace, planters, food truck and stage. Hard parts are
 * modelled here; produce, bread, flowers and greenery are Poly Haven scans
 * (CC0) set into them, as the kit's rule for soft and organic things asks.
 */

import {
  lathe,
  place,
  puck,
  recomputeNormals,
  slab,
  sweep,
  type Part,
  type Vec3,
} from '../mesh.ts';
import { REG } from './recipe.ts';
import { sheet } from './shapes.ts';
import { bistroTable, crate, foldedChair, patioHeater, snowCap, street } from './street.ts';
import type { KitRecipe, KitSourced, SourcePiece } from './types.ts';

const corner = street('street');
const market = street('market');
const square = street('square');

const sourced = (
  family: string,
  name: string,
  title: string,
  kind: KitSourced['kind'],
  mount: KitSourced['mount'],
  tags: readonly string[],
  use: string,
  pieces: readonly SourcePiece[],
  extra?: () => Part[],
): KitSourced => ({
  id: `kit/${family}/${name}`,
  name: title,
  group: 'street',
  register: REG.street,
  kind,
  mount,
  tags: [family, ...tags],
  use,
  source: 'sourced',
  pieces,
  ...(extra ? { extra } : {}),
});

/** A closed circle in a plane: `axis` 'y' lies flat, 'x' stands facing x. */
function ring(radius: number, centre: Vec3, axis: 'x' | 'y', steps = 40): Vec3[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    const [c, s] = [Math.cos(a) * radius, Math.sin(a) * radius];
    return axis === 'y'
      ? ([centre[0] + c, centre[1], centre[2] + s] as Vec3)
      : ([centre[0], centre[1] + c, centre[2] + s] as Vec3);
  });
}

/* The hero corner */

/** A city bike seen side on along z: wheels, diamond frame, bars, saddle, a chain guard. */
function bicycle(): Part[] {
  const r = 0.34;
  const [rear, front] = [-0.52, 0.52];
  const hub = r + 0.02;
  const frame = 'p:ink-blue';
  const out: Part[] = [];
  for (const z of [rear, front]) {
    out.push(sweep(ring(r, [0, hub, z], 'x', 48), 0.02, 'p:rubber', 8, false));
    out.push(sweep(ring(r - 0.025, [0, hub, z], 'x', 48), 0.008, 'p:chrome', 6, false));
    out.push(place(puck(0.03, 0.09, 0.01, 'p:dark-steel', 12), [-0.045, hub, z], [0, 0, 90]));
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      out.push(
        sweep(
          [
            [0, hub, z],
            [0, hub + Math.cos(a) * (r - 0.03), z + Math.sin(a) * (r - 0.03)],
          ],
          0.0015,
          'p:chrome',
          4,
        ),
      );
    }
  }
  const crank: Vec3 = [0, hub - 0.02, -0.05];
  const seat: Vec3 = [0, hub + 0.48, -0.17];
  const head: Vec3 = [0, hub + 0.5, 0.36];
  for (const [a, b] of [
    [crank, seat],
    [seat, head],
    [crank, head],
    [crank, [0, hub, rear]],
    [seat, [0, hub, rear]],
    [head, [0, hub, front]],
  ] as [Vec3, Vec3][])
    out.push(sweep([a, b], 0.017, frame, 10));
  out.push(sweep([head, [0, hub + 0.66, 0.32]], 0.013, 'p:chrome', 8));
  out.push(
    sweep(
      [
        [-0.26, hub + 0.68, 0.3],
        [0.26, hub + 0.68, 0.3],
      ],
      0.011,
      'p:chrome',
      8,
    ),
  );
  for (const s of [-1, 1])
    out.push(
      place(puck(0.017, 0.1, 0.006, 'p:rubber', 10), [s * 0.31, hub + 0.68, 0.3], [0, 0, 90]),
    );
  out.push(sweep([seat, [0, hub + 0.6, -0.2]], 0.012, 'p:chrome', 8));
  out.push(place(slab([0.15, 0.05, 0.26], 0.025, 's:leather:charcoal', 2), [0, hub + 0.62, -0.2]));
  out.push(
    place(puck(0.09, 0.012, 0.004, 'p:dark-steel', 24), [0.04, hub - 0.02, -0.05], [0, 0, 90]),
  );
  out.push(place(slab([0.01, 0.06, 0.5], 0.004, 'p:dark-steel', 1), [0.055, hub - 0.01, -0.28]));
  // A rear rack and a front basket of wire.
  out.push(place(slab([0.16, 0.012, 0.3], 0.004, 'p:dark-steel', 1), [0, hub + 0.36, rear + 0.04]));
  for (let i = 0; i < 4; i += 1)
    out.push(
      sweep(
        ring(0.15, [0, hub + 0.55 + i * 0.05, front + 0.08], 'y', 24),
        0.003,
        'p:dark-steel',
        4,
        false,
      ),
    );
  return out;
}

const bikeRailing = corner(
  'bike-railing',
  'street',
  'Bike locked to the railing, snow on the saddle',
  'furniture',
  'floor',
  ['film'],
  'Against the front railing of Number 14',
  () => {
    const out: Part[] = bicycle().map((part) => place(part, [0, 0, 0], [0, 0, 6]));
    // The railing behind: rail, posts and spear tops.
    out.push(
      sweep(
        [
          [-0.25, 0.95, -1.0],
          [-0.25, 0.95, 1.0],
        ],
        0.014,
        'p:cast-iron',
        8,
      ),
    );
    out.push(
      sweep(
        [
          [-0.25, 0.12, -1.0],
          [-0.25, 0.12, 1.0],
        ],
        0.014,
        'p:cast-iron',
        8,
      ),
    );
    for (let i = 0; i <= 16; i += 1) {
      const z = -1 + i * 0.125;
      out.push(
        sweep(
          [
            [-0.25, 0, z],
            [-0.25, 1.05, z],
          ],
          0.009,
          'p:cast-iron',
          6,
        ),
      );
      out.push(
        place(
          lathe(
            [
              [0, 0],
              [0.018, 0.01],
              [0.006, 0.05],
              [0, 0.06],
            ],
            8,
            'p:cast-iron',
          ),
          [-0.25, 1.05, z],
        ),
      );
    }
    // The lock: a D through the frame and a railing post.
    out.push(sweep(ring(0.07, [-0.14, 0.62, -0.08], 'y', 18), 0.009, 'p:safety-orange', 6, false));
    out.push(snowCap([0.14, 0.24], 0.03, [0, 1.06, -0.2]));
    return out;
  },
);

const doorWreath = corner(
  'door-wreath',
  'street',
  "Wreath on a neighbour's door",
  'prop-small',
  'wall',
  [],
  'Hung on a front door at eye height',
  () => {
    const out: Part[] = [
      sweep(ring(0.18, [0, 0.2, 0.03], 'x', 32), 0.035, 'p:leaf-dark', 8, false),
    ];
    // Sprigs: small bent leaves round the ring, three greens, tips pointing the same way round.
    for (let i = 0; i < 40; i += 1) {
      const a = (i / 40) * Math.PI * 2;
      const rr = 0.18 + ((i * 7) % 5) * 0.008 - 0.016;
      const [y, x] = [0.2 + Math.cos(a) * rr, Math.sin(a) * rr];
      const tone = ['p:leaf', 'p:leaf-dark', 'p:deep-sage'][i % 3] ?? 'p:leaf';
      out.push(
        place(
          sheet(
            (u, v) => [
              (u - 0.5) * 0.04 * Math.sin(v * Math.PI),
              v * 0.11,
              0.012 * Math.sin(u * Math.PI),
            ],
            4,
            4,
            0.0015,
            tone,
          ),
          [x, y, 0.05 + (i % 2) * 0.012],
          [0, 0, (-a * 180) / Math.PI - 70],
        ),
      );
    }
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2 + 0.3;
      out.push(
        place(
          puck(0.012, 0.014, 0.006, 'p:signal-red', 10),
          [Math.sin(a) * 0.16, 0.2 + Math.cos(a) * 0.16, 0.07],
          [90, 0, 0],
        ),
      );
    }
    // A ribbon bow at the bottom.
    for (const s of [-1, 1])
      out.push(
        place(
          sheet(
            (u, v) => [
              s * u * 0.07,
              -0.02 * Math.sin(u * Math.PI) + v * 0.035,
              0.008 * Math.sin(v * Math.PI),
            ],
            6,
            3,
            0.002,
            'p:signal-red',
          ),
          [0, 0.0, 0.08],
        ),
      );
    out.push(place(slab([0.02, 0.022, 0.012], 0.006, 'p:signal-red', 1), [0, 0.015, 0.085]));
    out.push(place(slab([0.015, 0.05, 0.004], 0.002, 'p:brass', 1), [0, 0.42, 0.002]));
    return out;
  },
);

const treePit = corner(
  'tree-pit',
  'street',
  'Tree pit: cast-iron grate and guard, snow in the gaps',
  'prop',
  'floor',
  ['film'],
  'Round each street tree on the pavement; the tree stands in the middle',
  () => {
    const out: Part[] = [place(slab([1.2, 0.04, 1.2], 0.004, 'p:concrete', 1), [0, -0.018, 0])];
    // The grate: concentric rings and radial bars in two halves.
    for (const r of [0.14, 0.24, 0.34, 0.44])
      out.push(
        sweep(
          ring(r, [0, 0.012, 0], 'y', 48),
          [
            [-0.012, -0.012],
            [0.012, -0.012],
            [0.012, 0.01],
            [-0.012, 0.01],
          ],
          'p:cast-iron',
          4,
          false,
        ),
      );
    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * Math.PI * 2;
      out.push(
        sweep(
          [
            [Math.cos(a) * 0.12, 0.01, Math.sin(a) * 0.12],
            [Math.cos(a) * 0.56, 0.01, Math.sin(a) * 0.56],
          ],
          0.009,
          'p:cast-iron',
          5,
        ),
      );
    }
    out.push(place(slab([1.16, 0.024, 0.03], 0.004, 'p:cast-iron', 1), [0, 0.012, 0]));
    // The guard: four posts and two rings, bent in at the top.
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      out.push(
        sweep(
          [
            [Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36],
            [Math.cos(a) * 0.36, 1.2, Math.sin(a) * 0.36],
            [Math.cos(a) * 0.3, 1.32, Math.sin(a) * 0.3],
          ],
          0.016,
          'p:cast-iron',
          8,
        ),
      );
    }
    for (const y of [0.5, 1.2])
      out.push(sweep(ring(0.36, [0, y, 0], 'y', 40), 0.012, 'p:cast-iron', 6, false));
    out.push(sweep(ring(0.3, [0, 1.32, 0], 'y', 40), 0.012, 'p:cast-iron', 6, false));
    for (let i = 0; i < 5; i += 1)
      out.push(
        snowCap([0.18, 0.12], 0.02, [Math.cos(i * 1.3) * 0.3, 0.02, Math.sin(i * 1.3) * 0.3]),
      );
    return out;
  },
);

const railing = corner(
  'railing-iron',
  'street',
  'Front railing, cast iron, 2 m',
  'prop',
  'floor',
  [],
  'Along a front area or the basement light well, end to end',
  () => {
    const out: Part[] = [
      sweep(
        [
          [-1, 0.95, 0],
          [1, 0.95, 0],
        ],
        [
          [-0.02, -0.01],
          [0.02, -0.01],
          [0.02, 0.012],
          [-0.02, 0.012],
        ],
        'p:cast-iron',
        4,
      ),
      sweep(
        [
          [-1, 0.1, 0],
          [1, 0.1, 0],
        ],
        0.012,
        'p:cast-iron',
        8,
      ),
      place(slab([2, 0.12, 0.22], 0.01, 'p:stone', 2), [0, -0.06, 0]),
    ];
    for (let i = 0; i <= 16; i += 1) {
      const x = -1 + i * 0.125;
      out.push(
        sweep(
          [
            [x, 0, 0],
            [x, 1.08, 0],
          ],
          0.01,
          'p:cast-iron',
          6,
        ),
      );
      out.push(
        place(
          lathe(
            [
              [0, 0],
              [0.02, 0.012],
              [0.007, 0.05],
              [0, 0.065],
            ],
            8,
            'p:cast-iron',
          ),
          [x, 1.08, 0],
        ),
      );
    }
    for (const x of [-1, 1])
      out.push(place(slab([0.06, 1.12, 0.06], 0.008, 'p:cast-iron', 2), [x, 0.56, 0]));
    return out;
  },
);

const bikeStands = corner(
  'bike-stands',
  'street',
  'Bike stands, three steel hoops',
  'prop',
  'floor',
  [],
  'On a wide pavement by the shops',
  () =>
    [-0.8, 0, 0.8].flatMap((x) => [
      sweep(
        [
          [x, -0.05, -0.32],
          ...Array.from({ length: 13 }, (_, i): Vec3 => {
            const a = Math.PI + (i / 12) * Math.PI;
            return [x, 0.7 + Math.sin(a) * -0.18, Math.cos(a) * -0.32];
          }),
          [x, -0.05, 0.32],
        ],
        0.024,
        'p:brushed-steel',
        12,
      ),
      place(
        lathe(
          [
            [0, 0],
            [0.05, 0],
            [0.04, 0.012],
            [0, 0.012],
          ],
          16,
          'p:dark-steel',
        ),
        [x, 0, -0.32],
      ),
      place(
        lathe(
          [
            [0, 0],
            [0.05, 0],
            [0.04, 0.012],
            [0, 0.012],
          ],
          16,
          'p:dark-steel',
        ),
        [x, 0, 0.32],
      ),
    ]),
);

/* Market Row */

const cheeseWheels = market(
  'cheese-wheels',
  'market',
  'Cheese wheels and a wire cutter on a board',
  'prop',
  'surface',
  [],
  'On the cheese stall counter',
  () => {
    const wheel = (r: number, h: number, rind: string): Part =>
      lathe(
        [
          [0, 0],
          [r - 0.012, 0],
          [r, 0.01],
          [r + 0.004, h / 2],
          [r, h - 0.01],
          [r - 0.012, h],
          [0, h],
        ],
        36,
        rind,
      );
    const out: Part[] = [
      place(slab([0.7, 0.03, 0.42], 0.008, 's:oak', 2, 'x'), [0, 0.015, 0]),
      place(wheel(0.16, 0.1, 'p:ochre'), [-0.15, 0.03, 0]),
      place(wheel(0.11, 0.08, 'p:cream'), [0.18, 0.03, 0.08]),
      place(wheel(0.11, 0.08, 'p:cream'), [0.17, 0.11, 0.07], [0, 20, 0]),
    ];
    // A wedge cut out of the big wheel, lying beside it, pale inside.
    out.push(
      place(
        lathe(
          [
            [0, 0],
            [0.155, 0],
            [0.155, 0.098],
            [0, 0.098],
          ],
          6,
          'p:lemon',
          { arc: Math.PI / 5 },
        ),
        [0.02, 0.03, -0.14],
        [0, 140, 0],
      ),
    );
    // The wire cutter: a handle and a taut wire.
    out.push(place(puck(0.012, 0.1, 0.004, 's:walnut', 10), [0.05, 0.045, 0.16], [0, 0, 90]));
    out.push(
      sweep(
        [
          [0.1, 0.045, 0.16],
          [0.3, 0.032, 0.16],
        ],
        0.0008,
        'p:chrome',
        4,
      ),
    );
    return out;
  },
);

const patioHeaterStall = market(
  'patio-heater-stall',
  'market',
  'Patio heater glowing by the hot-drinks stall',
  'prop',
  'floor',
  ['film'],
  'Beside the hot-drinks stall, where people stand and warm their hands',
  () => {
    const out = patioHeater([0, 0, 0]);
    out.push(place(puck(0.12, 0.3, 0.02, 'p:warm-light', 20), [0, 1.7, 0]));
    out.push(snowCap([0.5, 0.5], 0.03, [0, 2.18, 0]));
    return out;
  },
);

const trolleyShopping = market(
  'trolley-shopping',
  'market',
  'Two-wheeled shopping trolley, checked fabric',
  'prop',
  'floor',
  [],
  'Pulled by an elder along the stalls; parked by the bread stall',
  () => {
    const out: Part[] = [
      place(slab([0.34, 0.55, 0.24], 0.06, 's:linen:ink-blue', 2), [0, 0.42, 0]),
      place(slab([0.36, 0.06, 0.26], 0.03, 's:linen:terracotta', 2), [0, 0.72, 0]),
    ];
    // Check bands on the bag.
    for (const y of [0.25, 0.4, 0.55])
      out.push(place(slab([0.345, 0.03, 0.245], 0.012, 'p:cream', 1), [0, y, 0]));
    for (const s of [-1, 1]) {
      out.push(
        sweep(
          [
            [s * 0.15, 0.12, -0.16],
            [s * 0.15, 1.0, -0.2],
          ],
          0.01,
          'p:dark-steel',
          8,
        ),
      );
      out.push(place(puck(0.09, 0.04, 0.012, 'p:rubber', 20), [s * 0.2, 0.09, -0.14], [0, 0, 90]));
    }
    out.push(
      sweep(
        [
          [-0.15, 1.0, -0.2],
          [0.15, 1.0, -0.2],
        ],
        0.014,
        'p:rubber',
        8,
      ),
    );
    out.push(
      sweep(
        [
          [-0.15, 0.12, -0.16],
          [-0.15, 0.12, 0.14],
          [0.15, 0.12, 0.14],
          [0.15, 0.12, -0.16],
        ],
        0.008,
        'p:dark-steel',
        6,
      ),
    );
    return out.map((part) => place(part, [0, 0, 0], [12, 0, 0]));
  },
);

/* Fairlight Square */

const benchesRing = square(
  'benches-ring',
  'square',
  'Four curved benches round the fountain',
  'furniture',
  'floor',
  ['film'],
  'A ring round the fountain; people sit facing out',
  () => {
    const out: Part[] = [];
    const radius = 2.1;
    for (let b = 0; b < 4; b += 1) {
      const mid = (b / 4) * Math.PI * 2;
      const span = 0.9;
      const along = (t: number, r: number, y: number): Vec3 => {
        const a = mid - span / 2 + t * span;
        return [Math.cos(a) * r, y, Math.sin(a) * r];
      };
      const arc = (r: number, y: number): Vec3[] =>
        Array.from({ length: 17 }, (_, i) => along(i / 16, r, y));
      for (let s = 0; s < 5; s += 1)
        out.push(
          sweep(
            arc(radius + 0.06 + s * 0.09, 0.45),
            [
              [-0.035, -0.018],
              [0.035, -0.018],
              [0.035, 0.018],
              [-0.035, 0.018],
            ],
            's:oak:wood-light',
            4,
          ),
        );
      for (const t of [0.08, 0.5, 0.92]) {
        const [a, b2] = [along(t, radius + 0.06, 0), along(t, radius + 0.42, 0)];
        out.push(sweep([a, [a[0], 0.43, a[2]], [b2[0], 0.43, b2[2]], b2], 0.022, 'p:cast-iron', 8));
      }
      out.push(snowCap([0.4, 0.2], 0.025, along(0.3, radius + 0.25, 0.47)));
    }
    return out;
  },
);

const cafeTerraceSquare = square(
  'cafe-terrace-square',
  'square',
  'Café terrace with a heater and blankets on the chairs',
  'furniture',
  'floor',
  ['film'],
  'Outside the café on the square',
  () => {
    const out: Part[] = [
      ...bistroTable([-0.7, 0, 0]),
      ...bistroTable([0.8, 0, 0.2]),
      ...patioHeater([0.05, 0, -0.9]),
    ];
    const chairs: [Vec3, number][] = [
      [[-1.2, 0, 0.05], 90],
      [[-0.2, 0, -0.05], -90],
      [[0.8, 0, 0.75], 180],
      [[0.85, 0, -0.35], 0],
    ];
    chairs.forEach(([at, turn], i) => {
      out.push(...foldedChair(at, turn, 0));
      // A blanket over the chair back.
      const colour = i % 2 === 0 ? 's:knit:terracotta' : 's:knit:oatmeal';
      out.push(
        place(
          sheet(
            (u, v) => {
              const s = v * 0.9;
              const [y, z] = s < 0.42 ? [0.86 - (0.42 - s), 0.045] : [0.86 - (s - 0.44), -0.03];
              return [(u - 0.5) * 0.4, y + 0.02 * Math.sin(u * 9), z];
            },
            10,
            12,
            0.004,
            colour,
            [0.4, 0.9],
          ),
          at,
          [0, turn, 0],
        ),
      );
    });
    return out;
  },
);

const foodTruck = square(
  'food-truck',
  'square',
  'Food truck, hatch open, steam from the counter',
  'furniture',
  'floor',
  ['film'],
  'Parked on the square for the market and the festival',
  () => {
    const [l, h, w] = [4.6, 2.5, 2.0];
    const body = 'p:sage';
    const out: Part[] = [
      place(slab([l, h - 0.5, w], 0.12, body, 3), [0, 0.5 + (h - 0.5) / 2, 0]),
      place(slab([l - 0.2, 0.12, w - 0.1], 0.02, 'p:dark-steel', 1), [0, 0.42, 0]),
      // The cab's windscreen and side windows.
      place(slab([0.05, 0.6, w - 0.3], 0.02, 'glass', 1), [l / 2 + 0.005, 1.7, 0]),
      place(slab([0.5, 0.5, 0.04], 0.02, 'glass', 1), [l / 2 - 0.4, 1.72, w / 2 + 0.005]),
      // The serving hatch: an opening, the flap propped up as an awning, the counter.
      place(slab([2.0, 0.9, 0.05], 0.01, 'p:gloss-black', 1), [-0.5, 1.55, w / 2 - 0.02]),
      place(slab([2.1, 0.04, 0.9], 0.01, body, 2), [-0.5, 2.15, w / 2 + 0.42], [-12, 0, 0]),
      place(slab([2.0, 0.05, 0.32], 0.01, 'p:brushed-steel', 1), [-0.5, 1.12, w / 2 + 0.14]),
      place(slab([0.7, 0.5, 0.03], 0.01, 'p:charcoal', 1), [1.0, 1.55, w / 2 + 0.02]),
      place(slab([4.0, 0.08, 0.02], 0.01, 'p:cream', 1), [0, 0.95, w / 2 + 0.005]),
    ];
    // Props over the posts holding the flap.
    for (const x of [-1.45, 0.45])
      out.push(
        sweep(
          [
            [x, 1.12, w / 2 + 0.28],
            [x, 2.08, w / 2 + 0.82],
          ],
          0.012,
          'p:brushed-steel',
          8,
        ),
      );
    // Wheels with arches.
    for (const x of [-1.4, 1.4])
      for (const z of [-1, 1])
        out.push(
          place(puck(0.38, 0.26, 0.06, 'p:rubber', 28), [x, 0.38, z * (w / 2 - 0.12)], [90, 0, 0]),
        );
    for (const x of [-1.4, 1.4])
      out.push(
        place(puck(0.18, 0.27, 0.02, 'p:brushed-steel', 20), [x, 0.38, w / 2 - 0.115], [90, 0, 0]),
      );
    // Cups and a steaming pot on the counter.
    for (let i = 0; i < 4; i += 1)
      out.push(
        place(
          lathe(
            [
              [0, 0],
              [0.035, 0],
              [0.045, 0.11],
              [0, 0.11],
            ],
            14,
            'p:paper',
          ),
          [-1.2 + i * 0.1, 1.145, w / 2 + 0.16],
        ),
      );
    out.push(
      place(
        lathe(
          [
            [0, 0],
            [0.13, 0],
            [0.14, 0.22],
            [0, 0.22],
          ],
          20,
          'p:brushed-steel',
        ),
        [-0.2, 1.145, w / 2 + 0.18],
      ),
    );
    for (let i = 0; i < 3; i += 1)
      out.push(
        place(
          lathe(
            [
              [0, 0],
              [0.06 + i * 0.02, 0.06],
              [0.04 + i * 0.03, 0.16],
              [0, 0.2],
            ],
            12,
            'p:snow',
          ),
          [-0.2 + i * 0.03, 1.42 + i * 0.2, w / 2 + 0.2],
        ),
      );
    return out;
  },
);

const stageSmall = square(
  'stage-small',
  'square',
  'Small festival stage with a mic stand',
  'furniture',
  'floor',
  [],
  'On the square for the festival, facing the benches',
  () => {
    const [w, d, h] = [4.0, 2.6, 0.6];
    const out: Part[] = [
      place(slab([w, 0.05, d], 0.01, 's:oak:wood-dark', 2, 'x'), [0, h - 0.025, 0]),
    ];
    out.push(
      place(slab([w - 0.06, h - 0.05, d - 0.06], 0.004, 'p:charcoal', 1), [0, (h - 0.05) / 2, 0]),
    );
    for (let i = 0; i < 3; i += 1)
      out.push(
        place(slab([0.9, 0.2, 0.3], 0.01, 's:oak:wood-dark', 1), [
          1.3,
          0.1 + i * 0.2,
          d / 2 + 0.75 - i * 0.3,
        ]),
      );
    // Mic stand: tripod, pole, boom and the mic.
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2;
      out.push(
        sweep(
          [
            [0, h + 0.15, 0.4],
            [Math.cos(a) * 0.25, h, 0.4 + Math.sin(a) * 0.25],
          ],
          0.008,
          'p:matte-black',
          6,
        ),
      );
    }
    out.push(
      sweep(
        [
          [0, h + 0.15, 0.4],
          [0, h + 1.45, 0.4],
          [0, h + 1.5, 0.65],
        ],
        0.01,
        'p:matte-black',
        8,
      ),
    );
    out.push(
      place(
        lathe(
          [
            [0, 0],
            [0.016, 0],
            [0.02, 0.06],
            [0.025, 0.12],
            [0.02, 0.16],
            [0, 0.17],
          ],
          14,
          'p:dark-steel',
        ),
        [0, h + 1.5, 0.65],
        [70, 0, 0],
      ),
    );
    // Two wedge monitors and a pair of speaker stacks.
    for (const x of [-0.6, 0.6])
      out.push(
        place(slab([0.5, 0.3, 0.4], 0.03, 'p:matte-black', 2), [x, h + 0.14, 1.0], [-25, 0, 0]),
      );
    for (const x of [-w / 2 + 0.3, w / 2 - 0.3]) {
      out.push(place(slab([0.5, 1.1, 0.45], 0.03, 'p:matte-black', 2), [x, h + 0.55, -0.6]));
      for (const y of [0.3, 0.8])
        out.push(place(puck(0.17, 0.02, 0.006, 'p:graphite', 24), [x, h + y, -0.37], [90, 0, 0]));
    }
    return out;
  },
);

/**
 * A clipped evergreen: a cone of small leaf facets, each nudged a little in
 * and out so the clipped surface reads dense and leafy, never smooth.
 */
function topiary(height: number, radius: number, at: Vec3): Part {
  const rows = 14;
  const profile: [number, number][] = [[0, 0]];
  for (let i = 0; i <= rows; i += 1) {
    const t = i / rows;
    profile.push([radius * (1 - t) ** 0.9 * (0.94 + 0.06 * Math.sin(i * 2.3)), t * height]);
  }
  const cone = lathe(profile, 28, 'p:leaf-dark');
  const p = cone.position;
  for (let i = 0; i < p.length; i += 3) {
    const jitter =
      1 + 0.07 * Math.sin((p[i] ?? 0) * 61 + (p[i + 1] ?? 0) * 47) * Math.cos((p[i + 2] ?? 0) * 53);
    p[i] = (p[i] ?? 0) * jitter;
    p[i + 2] = (p[i + 2] ?? 0) * jitter;
  }
  recomputeNormals(cone);
  return place(cone, at);
}

const squarePlanters = square(
  'square-planters',
  'square',
  'Big planter with a clipped evergreen',
  'furniture',
  'floor',
  ['film'],
  'In pairs round the square and by the café',
  () => [
    place(slab([0.9, 0.7, 0.9], 0.03, 's:concrete:stone', 2), [0, 0.35, 0]),
    place(slab([0.96, 0.05, 0.96], 0.02, 's:concrete:stone', 2), [0, 0.72, 0]),
    place(slab([0.82, 0.02, 0.82], 0.005, 'p:soil', 1), [0, 0.7, 0]),
    place(puck(0.05, 0.12, 0.01, 'p:wood-dark', 10), [0, 0.7, 0]),
    topiary(1.3, 0.36, [0, 0.8, 0]),
    snowCap([0.3, 0.12], 0.02, [0.35, 0.745, 0]),
  ],
);

/* Sourced: produce, bread, flowers, a junk stall, evergreens */

const cratesProduce = sourced(
  'market',
  'crates-produce',
  'Crates of apples, pears and limes',
  'furniture',
  'floor',
  ['film'],
  "On the greengrocer's tilted display",
  [
    { from: 'polyhaven', slug: 'food_apple_01', height: 0.075, at: [-0.4, 0.3, 0.02] },
    { from: 'polyhaven', slug: 'food_pears_asian_01', height: 0.09, at: [0.12, 0.3, 0.0] },
  ],
  () => {
    const out: Part[] = [
      ...crate([-0.3, 0, 0], 0),
      ...crate([0.25, 0, 0], 0),
      ...crate([0.8, 0, 0], 0),
    ];
    // Each crate heaped with fruit of its kind; the scans above sit on the heap as the close ones.
    const fruit: [number, string, number][] = [
      [-0.3, 'p:apple', 0.037],
      [0.25, 'p:lemon', 0.04],
      [0.8, 'p:leaf', 0.03],
    ];
    for (const [x, colour, r] of fruit)
      for (let i = 0; i < 14; i += 1) {
        const [fx, fz] = [((i % 5) - 2) * 0.09, (Math.floor(i / 5) - 1) * 0.1];
        const body: [number, number][] = Array.from({ length: 7 }, (_, k) => {
          const a = -Math.PI / 2 + (k / 6) * Math.PI;
          return [Math.cos(a) * r, r + Math.sin(a) * r];
        });
        out.push(
          place(lathe(body, 8, colour), [x + fx + (i % 2) * 0.01, 0.24 + (i % 3) * 0.012, fz]),
        );
      }
    return out;
  },
);

const breadStall = sourced(
  'market',
  'bread-stall',
  'Loaves and croissants in baskets, a bread knife',
  'prop',
  'surface',
  ['film'],
  'On the bread stall counter',
  [
    { from: 'polyhaven', slug: 'hamburger_buns', height: 0.08, at: [-0.22, 0.03, 0] },
    { from: 'polyhaven', slug: 'croissant', height: 0.05, at: [0.2, 0.03, 0.02] },
  ],
  () => {
    const basket = (at: Vec3, r: number): Part[] => [
      place(
        lathe(
          [
            [0, 0],
            [r * 0.85, 0],
            [r, 0.07],
            [r - 0.008, 0.075],
            [r * 0.83, 0.012],
            [0, 0.012],
          ],
          28,
          's:knit:sand',
        ),
        at,
      ),
      place(sweep(ring(r, [0, 0.072, 0], 'y', 28), 0.006, 'p:wood-light', 6, false), at),
    ];
    return [
      place(slab([0.8, 0.02, 0.4], 0.006, 's:oak', 2, 'x'), [0, 0.01, 0]),
      ...basket([-0.22, 0.02, 0], 0.15),
      ...basket([0.2, 0.02, 0], 0.13),
      place(
        slab([0.22, 0.004, 0.03], 0.0015, 'p:brushed-steel', 1),
        [0.0, 0.024, 0.16],
        [0, 15, 0],
      ),
      place(slab([0.11, 0.018, 0.026], 0.006, 's:walnut', 1), [-0.16, 0.03, 0.2], [0, 15, 0]),
    ];
  },
);

const flowerBuckets = sourced(
  'market',
  'flower-buckets',
  'Flower buckets, water on the ground',
  'prop',
  'floor',
  ['film'],
  'In front of the flower stall',
  [
    {
      from: 'polyhaven',
      slug: 'flower_gazania',
      part: 'flower_gazania_a_LOD0',
      height: 0.3,
      at: [-0.25, 0.3, 0],
    },
    {
      from: 'polyhaven',
      slug: 'flower_ursinia',
      part: 'flower_ursinia_b_LOD0',
      height: 0.32,
      at: [0.1, 0.3, 0.05],
    },
    {
      from: 'polyhaven',
      slug: 'celandine_01',
      part: 'celandine_01_a_LOD0',
      height: 0.25,
      at: [0.42, 0.3, -0.02],
    },
  ],
  () => {
    const bucket = (x: number): Part =>
      place(
        lathe(
          [
            [0, 0],
            [0.1, 0],
            [0.105, 0.01],
            [0.14, 0.3],
            [0.145, 0.31],
            [0.135, 0.31],
            [0.13, 0.28],
            [0, 0.28],
          ],
          28,
          's:brushed:brushed-steel',
        ),
        [x, 0, 0],
      );
    return [
      bucket(-0.25),
      bucket(0.1),
      bucket(0.42),
      place(puck(0.5, 0.002, 0.001, 'p:water', 32), [0.05, 0, 0.25], [0, 0, 0], [1, 1, 0.5]),
    ];
  },
);

const junkStall = sourced(
  'market',
  'junk-stall',
  'Junk stall: an old radio, a lamp, a pot and records',
  'furniture',
  'surface',
  [],
  "On the junk dealer's trestle table",
  [
    { from: 'polyhaven', slug: 'boombox', height: 0.22, at: [-0.4, 0.02, 0] },
    { from: 'polyhaven', slug: 'brass_pot_01', height: 0.16, at: [0.05, 0.02, 0.05] },
    { from: 'polyhaven', slug: 'industrial_pipe_lamp', height: 0.4, at: [0.45, 0.02, -0.05] },
  ],
  () => {
    const out: Part[] = [place(slab([1.2, 0.02, 0.55], 0.004, 'p:cardboard', 1), [0, 0.01, 0])];
    // A box of records, sleeves on end.
    out.push(place(slab([0.34, 0.2, 0.34], 0.006, 'p:cardboard', 1), [0.1, 0.12, -0.12]));
    const sleeves = ['p:ink-blue', 'p:terracotta', 'p:cream', 'p:charcoal', 'p:ochre', 'p:sage'];
    for (let i = 0; i < 18; i += 1)
      out.push(
        place(
          slab([0.31, 0.31, 0.004], 0.001, sleeves[i % sleeves.length] ?? 'p:cream', 1),
          [0.1, 0.17, -0.27 + i * 0.016],
          [-8, 0, 0],
        ),
      );
    return out;
  },
);

export const STREET_MORE_RECIPES: readonly KitRecipe[] = [
  bikeRailing,
  doorWreath,
  treePit,
  railing,
  bikeStands,
  cheeseWheels,
  patioHeaterStall,
  trolleyShopping,
  benchesRing,
  cafeTerraceSquare,
  foodTruck,
  stageSmall,
  squarePlanters,
];

// Small scans with their own maps each: small textures keep them inside their download budgets.
const small = (prop: KitSourced, textureSize: number): KitSourced => ({ ...prop, textureSize });

export const STREET_MORE_SOURCED: readonly KitSourced[] = [
  small(cratesProduce, 256),
  small(breadStall, 256),
  small(flowerBuckets, 256),
  small(junkStall, 512),
];
