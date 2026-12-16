/**
 * The rest of the street set (docs/SMALL-DETAILS.md §7 to §9): the hero
 * corner's bike, wreath and tree pit; Market Row's stalls; Fairlight
 * Square's benches, terrace, planters, food truck and stage. Hard parts are
 * modelled here; produce, bread, flowers and greenery are Poly Haven scans
 * (CC0) set into them, as the kit's rule for soft and organic things asks.
 */

import {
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
import { REG } from './recipe.ts';
import { cable } from './flat-living-small.ts';
import { bend, sheet } from './shapes.ts';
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
  'Food truck, hatch open under its awning, steam from the counter',
  'building',
  'floor',
  ['film'],
  'Parked on the square for the market and the festival',
  () => {
    const w = 2.1;
    const side = w / 2;
    const [cream, sage] = ['p:cream', 'p:sage'];
    const sill = 0.62;
    const out: Part[] = [
      // Chassis, the box body and a sage band along its foot.
      place(slab([4.6, 0.16, 1.7], 0.03, 'p:dark-steel', 1), [0.05, 0.5, 0]),
      place(slab([3.4, 2.2, w], 0.1, cream, 3), [-0.7, sill + 1.1, 0]),
      place(slab([3.42, 0.3, w + 0.02], 0.05, sage, 2), [-0.7, sill + 0.15, 0]),
      place(slab([3.3, 0.06, w - 0.1], 0.03, 'p:powder-grey', 1), [-0.7, sill + 2.22, 0]),
      place(slab([0.6, 0.18, 0.5], 0.04, 'p:powder-grey', 1), [-1.4, sill + 2.32, 0]),
      // Bumpers and tail lights.
      place(slab([0.12, 0.16, w - 0.1], 0.04, 'p:matte-black', 1), [-2.45, 0.5, 0]),
      place(slab([0.14, 0.18, w - 0.2], 0.05, 'p:matte-black', 1), [2.62, 0.52, 0]),
    ];
    for (const z of [-1, 1])
      out.push(
        place(slab([0.03, 0.18, 0.1], 0.01, 'p:signal-red', 1), [-2.41, sill + 0.5, z * 0.85]),
      );
    // The cab: a raked windscreen above a short bonnet.
    const cabH = 1.75;
    out.push(
      place(
        bend(slab([1.2, cabH, w - 0.04], 0.1, cream, 3), (x, y, z) => {
          const rise = (y + cabH / 2) / cabH;
          return [x - Math.max(0, x / 0.6) * 0.42 * rise ** 1.4, y, z];
        }),
        [1.6, sill + cabH / 2, 0],
      ),
      place(slab([0.45, 0.62, w - 0.14], 0.12, cream, 3), [2.35, sill + 0.31, 0]),
      place(slab([0.47, 0.3, w - 0.12], 0.06, sage, 2), [2.36, sill + 0.15, 0]),
      place(slab([0.03, 0.66, w - 0.36], 0.04, 'glass', 1), [1.94, sill + 1.32, 0], [0, 0, 16]),
      place(slab([0.02, 0.12, 1.0], 0.01, 'p:charcoal', 1), [2.58, sill + 0.42, 0]),
    );
    for (const z of [-1, 1]) {
      // Headlights, a door with its window, handle and mirror on each side.
      out.push(
        place(puck(0.09, 0.04, 0.01, 'p:chrome', 20), [2.58, sill + 0.42, z * 0.72], [0, 0, -90]),
        place(
          puck(0.07, 0.02, 0.01, 'p:warm-white', 20),
          [2.62, sill + 0.42, z * 0.72],
          [0, 0, -90],
        ),
        place(slab([0.66, 0.5, 0.02], 0.04, 'glass', 1), [1.52, sill + 1.32, z * (side - 0.012)]),
        place(slab([0.9, 0.012, 0.012], 0.004, 'p:charcoal', 1), [
          1.5,
          sill + 0.98,
          z * (side - 0.008),
        ]),
        place(slab([0.012, 1.0, 0.012], 0.004, 'p:charcoal', 1), [
          1.05,
          sill + 0.55,
          z * (side - 0.008),
        ]),
        place(slab([0.012, 1.4, 0.012], 0.004, 'p:charcoal', 1), [
          1.95,
          sill + 0.75,
          z * (side - 0.03),
        ]),
        place(slab([0.14, 0.03, 0.03], 0.01, 'p:brushed-steel', 1), [
          1.25,
          sill + 0.88,
          z * (side + 0.01),
        ]),
        sweep(
          [
            [1.95, sill + 1.2, z * side],
            [2.0, sill + 1.25, z * (side + 0.2)],
          ],
          0.012,
          'p:matte-black',
          6,
        ),
        place(slab([0.04, 0.22, 0.14], 0.02, 'p:matte-black', 1), [
          2.0,
          sill + 1.2,
          z * (side + 0.26),
        ]),
      );
      // Wheels at a real size under dark arch trims, with hub caps.
      for (const x of [-1.6, 1.75]) {
        out.push(
          sweep(
            Array.from({ length: 15 }, (_, i): Vec3 => {
              const a = 0.4 + (i / 14) * (Math.PI - 0.8);
              return [x + Math.cos(a) * 0.52, 0.42 + Math.sin(a) * 0.52, z * (side + 0.006)];
            }),
            0.03,
            'p:matte-black',
            8,
          ),
          place(
            puck(0.42, 0.28, 0.07, 'p:rubber', 32),
            [x, 0.42, z * (side + 0.02)],
            [z * -90, 0, 0],
          ),
          place(
            puck(0.2, 0.03, 0.01, 'p:brushed-steel', 20),
            [x, 0.42, z * (side + 0.045)],
            [z * -90, 0, 0],
          ),
        );
      }
    }
    // The serving hatch: a lit opening with a shelf, the counter, and the flap propped out as an awning.
    const hatch = { x: -0.8, w: 2.0, low: sill + 0.82, high: sill + 1.78 };
    const face = side + 0.004;
    out.push(
      place(slab([hatch.w, hatch.high - hatch.low, 0.02], 0.01, 'p:charcoal', 1), [
        hatch.x,
        (hatch.low + hatch.high) / 2,
        face - 0.012,
      ]),
      place(slab([hatch.w - 0.2, 0.04, 0.02], 0.01, 'p:warm-light', 1), [
        hatch.x,
        hatch.high - 0.06,
        face,
      ]),
      place(slab([hatch.w - 0.3, 0.025, 0.1], 0.005, 'p:brushed-steel', 1), [
        hatch.x,
        hatch.low + 0.5,
        face,
      ]),
      place(slab([hatch.w + 0.1, 0.05, 0.36], 0.012, 'p:brushed-steel', 1), [
        hatch.x,
        hatch.low,
        face + 0.16,
      ]),
    );
    for (let i = 0; i < 5; i += 1)
      out.push(
        place(
          lathe(
            [
              [0, 0],
              [0.05, 0],
              [0.055, 0.16],
              [0, 0.16],
            ],
            12,
            i % 2 ? 'p:terracotta' : 'p:sage',
          ),
          [hatch.x - 0.6 + i * 0.3, hatch.low + 0.515, face + 0.03],
        ),
      );
    // The flap, hinged above the hatch, held out by two stays, with a scalloped valance.
    const flapDepth = 0.95;
    out.push(
      place(
        place(slab([hatch.w + 0.2, 0.04, flapDepth], 0.015, cream, 2), [0, 0, flapDepth / 2]),
        [hatch.x, hatch.high + 0.04, face],
        [-14, 0, 0],
      ),
      sheet(
        (u, v) => {
          const drop = 0.07 + 0.05 * Math.abs(Math.sin(u * Math.PI * 9));
          return [
            hatch.x + (u - 0.5) * (hatch.w + 0.2),
            hatch.high + 0.27 - v * drop,
            face + flapDepth * 0.97,
          ];
        },
        90,
        2,
        0.004,
        's:linen:deep-sage',
        [hatch.w + 0.2, 0.12],
      ),
    );
    for (const dx of [-1, 1])
      out.push(
        sweep(
          [
            [hatch.x + dx * (hatch.w / 2 - 0.05), hatch.low + 0.03, face + 0.05],
            [hatch.x + dx * (hatch.w / 2 - 0.05), hatch.high + 0.24, face + flapDepth * 0.94],
          ],
          0.01,
          'p:brushed-steel',
          8,
        ),
      );
    // A menu board beside the hatch: oak frame, dark board, pale lines of chalk (no lettering).
    out.push(
      place(slab([0.62, 0.82, 0.04], 0.01, 's:oak', 1, 'y'), [0.75, sill + 1.25, face + 0.02]),
      place(slab([0.54, 0.74, 0.01], 0.004, 'p:charcoal', 1), [0.75, sill + 1.25, face + 0.042]),
    );
    for (let i = 0; i < 6; i += 1)
      out.push(
        place(slab([0.2 + ((i * 7) % 5) * 0.05, 0.016, 0.004], 0.002, 'p:warm-white', 1), [
          0.65,
          sill + 1.5 - i * 0.1,
          face + 0.05,
        ]),
      );
    // Cups, a steaming pot on the counter.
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
        [hatch.x + 0.5, hatch.low + 0.025, face + 0.18],
      ),
    );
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
          [hatch.x - 0.7 + i * 0.1, hatch.low + 0.025, face + 0.2],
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
          [hatch.x + 0.5 + i * 0.03, hatch.low + 0.3 + i * 0.2, face + 0.2],
        ),
      );
    // A gas bottle strapped in a cage on the back.
    const bottle = lathe(
      [
        [0, 0],
        [0.15, 0],
        [0.16, 0.02],
        [0.16, 0.5],
        [0.13, 0.58],
        [0.06, 0.62],
        [0.035, 0.64],
        [0, 0.64],
      ],
      24,
      'p:powder-grey',
    );
    out.push(
      place(bottle, [-2.62, 0.62, 0.55]),
      place(puck(0.03, 0.08, 0.01, 'p:brass', 12), [-2.62, 1.25, 0.55]),
      place(puck(0.1, 0.1, 0.01, 'p:matte-black', 16), [-2.62, 1.21, 0.55], [0, 0, 0], [1, 0.5, 1]),
      place(slab([0.4, 0.03, 0.4], 0.008, 'p:dark-steel', 1), [-2.6, 0.6, 0.55]),
      sweep(ring(0.17, [-2.62, 0.9, 0.55], 'y', 20), 0.008, 'p:dark-steel', 6, false),
      sweep(
        filleted(
          [
            [-2.42, 0.6, 0.36],
            [-2.42, 1.0, 0.36],
          ],
          0.02,
        ),
        0.012,
        'p:dark-steel',
        6,
      ),
      cable(
        [
          [-2.62, 1.29, 0.55],
          [-2.58, 1.4, 0.55],
          [-2.45, 1.4, 0.3],
        ],
        'p:matte-black',
        0.008,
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
 * A clipped evergreen: a cone of dense leaves, its clipped surface pushed in
 * and out in soft clumps the way a real trimmed yew or box is, wearing the
 * drawn leaf surface so the foliage reads leaf by leaf up close.
 */
function topiary(height: number, radius: number, at: Vec3): Part {
  const rows = 20;
  const profile: [number, number][] = [[0, 0]];
  for (let i = 0; i <= rows; i += 1) {
    const t = i / rows;
    // Full at the base, rounded at the shoulder, a soft blunt tip.
    const r = radius * Math.min(1, (1 - t) ** 0.85 * 1.08) * Math.sqrt(Math.min(1, t * 6 + 0.25));
    profile.push([Math.max(0.004, r), t * height]);
  }
  profile.push([0, height + 0.02]);
  const cone = lathe(profile, 40, 's:leaves:leaf-dark');
  const p = cone.position;
  for (let i = 0; i < p.length; i += 3) {
    const [x, y, z] = [p[i] ?? 0, p[i + 1] ?? 0, p[i + 2] ?? 0];
    const a = Math.atan2(x, z);
    const clump =
      0.08 * Math.sin(a * 7 + y * 9) * Math.cos(y * 13 - a * 3) + 0.035 * Math.sin(a * 17 + y * 31);
    p[i] = x * (1 + clump);
    p[i + 2] = z * (1 + clump);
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
    // A coping frame round the top, the soil sitting just below it.
    ...[-1, 1].flatMap((side) => [
      place(slab([0.98, 0.05, 0.09], 0.02, 's:concrete:stone', 2), [0, 0.72, side * 0.445]),
      place(slab([0.09, 0.05, 0.8], 0.02, 's:concrete:stone', 2), [side * 0.445, 0.72, 0]),
    ]),
    place(slab([0.82, 0.03, 0.82], 0.01, 'p:soil', 1), [0, 0.69, 0]),
    topiary(1.35, 0.4, [0, 0.71, 0]),
    snowCap([0.3, 0.12], 0.02, [0.35, 0.745, 0]),
  ],
);

/* Sourced: produce, bread, flowers, a junk stall, evergreens */

/** Height of a market trestle table's top, cloth included. */
const TABLE = 0.78;

/**
 * A folding trestle table: an oak top on two splayed A-frames, under a cloth
 * that covers the top and falls in soft folds down the front.
 */
function trestle(width: number, depth: number, cloth: string): Part[] {
  const top = TABLE - 0.012;
  const out: Part[] = [
    place(slab([width, 0.028, depth], 0.008, 's:oak', 2, 'x'), [0, top - 0.014, 0]),
  ];
  for (const side of [-1, 1]) {
    const x = side * (width / 2 - 0.14);
    for (const z of [-1, 1])
      out.push(
        sweep(
          [
            [x, top - 0.03, z * 0.06],
            [x, 0, z * (depth / 2 - 0.04)],
          ],
          0.016,
          'p:wood-light',
          8,
        ),
      );
    out.push(
      place(slab([0.03, 0.03, depth - 0.2], 0.008, 'p:wood-light', 1), [x, 0.32, 0]),
      place(slab([0.05, 0.035, depth * 0.3], 0.01, 'p:dark-steel', 1), [x, top - 0.045, 0]),
    );
  }
  // The cloth: flat over the top, rounding the front edge, then falling in folds.
  const drop = 0.34;
  const over = 0.03;
  out.push(
    sheet(
      (u, v) => {
        const x = (u - 0.5) * (width + 2 * over);
        // The first half of v runs over the top, ending exactly on the front edge; the second half falls.
        if (v <= 0.5) return [x, top + 0.003, -depth / 2 + (v / 0.5) * (depth + 0.006)];
        const fall = ((v - 0.5) / 0.5) * drop;
        const fold = Math.sin(u * Math.PI * 14) * 0.012 * Math.min(1, fall / 0.12);
        return [x, top + 0.003 - fall, depth / 2 + 0.006 + fold];
      },
      56,
      12,
      0.003,
      cloth,
      [width + 2 * over, depth + drop],
    ),
  );
  return out;
}

/** Lifts parts laid out at floor level onto the table top. */
const onTable = (parts: readonly Part[]): Part[] => parts.map((part) => place(part, [0, TABLE, 0]));

/** Lifts a scan's position onto the table top. */
const tablePiece = (piece: SourcePiece): SourcePiece => ({
  ...piece,
  at: [piece.at?.[0] ?? 0, (piece.at?.[1] ?? 0) + TABLE, piece.at?.[2] ?? 0],
});

const cratesProduce = sourced(
  'market',
  'crates-produce',
  'Crates of apples, lemons and limes',
  'furniture',
  'floor',
  ['film'],
  "On the greengrocer's tilted display",
  [{ from: 'polyhaven', slug: 'food_apple_01', height: 0.075, at: [-0.4, 0.3, 0.02] }],
  () => {
    const out: Part[] = [
      ...crate([-0.3, 0, 0], 0),
      ...crate([0.25, 0, 0], 0),
      ...crate([0.8, 0, 0], 0),
    ];
    // Each crate heaped with fruit of its kind: one surface of packed round tops, which reads as
    // a heap at street distance and stays one seamless mesh the game's simplifier can thin.
    const fruit: [number, string, number][] = [
      [-0.3, 'p:apple', 0.037],
      [0.25, 'p:lemon', 0.04],
      [0.8, 'p:leaf', 0.03],
    ];
    for (const [x, colour, r] of fruit) {
      const centres: [number, number][] = [];
      for (let row = 0; row < 4; row += 1)
        for (let col = 0; col < 6; col += 1)
          centres.push([(col - 2.5) * r * 2.05 + (row % 2) * r, (row - 1.5) * r * 1.85]);
      const [sx, sz] = [0.46, 0.3];
      out.push(
        sheet(
          (u, v) => {
            const [px, pz] = [(u - 0.5) * sx, (v - 0.5) * sz];
            let top = 0;
            for (const [cx, cz] of centres) {
              const d = Math.hypot(px - cx, pz - cz);
              if (d < r) top = Math.max(top, Math.sqrt(r * r - d * d));
            }
            return [x + px, 0.265 + top, pz];
          },
          36,
          24,
          0.002,
          colour,
          [sx, sz],
        ),
      );
    }
    return out;
  },
);

const breadStall = sourced(
  'market',
  'bread-stall',
  'Bread stall: loaves and croissants on a trestle, under an awning',
  'furniture',
  'floor',
  ['film'],
  'The bread stall on Market Row',
  (
    [
      { from: 'polyhaven', slug: 'hamburger_buns', height: 0.08, at: [-0.3, 0.03, 0] },
      { from: 'polyhaven', slug: 'croissant', height: 0.05, at: [0.25, 0.03, 0.02] },
    ] satisfies SourcePiece[]
  ).map(tablePiece),
  () => {
    const [width, depth] = [1.4, 0.7];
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
    const out: Part[] = [
      ...trestle(width, depth, 's:linen:cream'),
      ...onTable([
        place(slab([0.5, 0.02, 0.3], 0.006, 's:oak', 2, 'x'), [-0.05, 0.01, 0.15]),
        ...basket([-0.3, 0.02, 0], 0.15),
        ...basket([0.25, 0.02, 0], 0.13),
        place(
          slab([0.22, 0.004, 0.03], 0.0015, 'p:brushed-steel', 1),
          [0.0, 0.024, 0.2],
          [0, 15, 0],
        ),
        place(slab([0.11, 0.018, 0.026], 0.006, 's:walnut', 1), [-0.16, 0.03, 0.24], [0, 15, 0]),
      ]),
    ];
    // A small awning on two posts at the back, sloping down over the front, with a scalloped edge.
    const back = -depth / 2 - 0.05;
    for (const x of [-width / 2 + 0.05, width / 2 - 0.05])
      out.push(
        sweep(
          [
            [x, 0, back],
            [x, 1.98, back],
          ],
          0.018,
          'p:matte-black',
          10,
        ),
      );
    const front = depth / 2 + 0.25;
    out.push(
      sheet(
        (u, v) => [(u - 0.5) * (width + 0.1), 1.96 - v * 0.28, back + v * (front - back)],
        24,
        8,
        0.004,
        's:linen:deep-sage',
        [width + 0.1, front - back],
      ),
      sheet(
        (u, v) => {
          const scallop = 0.05 + 0.05 * Math.abs(Math.sin(u * Math.PI * 7));
          return [(u - 0.5) * (width + 0.1), 1.68 - v * scallop, front];
        },
        84,
        2,
        0.004,
        's:linen:deep-sage',
        [width + 0.1, 0.1],
      ),
    );
    return out;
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
  'Junk stall: an old radio, a lamp, a pot and records on a trestle',
  'furniture',
  'floor',
  [],
  "The junk dealer's pitch on Market Row",
  (
    [
      { from: 'polyhaven', slug: 'boombox', height: 0.22, at: [-0.45, 0.0, 0] },
      { from: 'polyhaven', slug: 'brass_pot_01', height: 0.16, at: [0.05, 0.0, 0.12] },
      { from: 'polyhaven', slug: 'industrial_pipe_lamp', height: 0.4, at: [0.5, 0.0, -0.08] },
    ] satisfies SourcePiece[]
  ).map(tablePiece),
  () => {
    const out: Part[] = [...trestle(1.5, 0.7, 's:linen:terracotta')];
    // A box of records, sleeves on end.
    const records: Part[] = [
      place(slab([0.34, 0.2, 0.34], 0.006, 'p:cardboard', 1), [0.1, 0.1, -0.12]),
    ];
    const sleeves = ['p:ink-blue', 'p:terracotta', 'p:cream', 'p:charcoal', 'p:ochre', 'p:sage'];
    for (let i = 0; i < 18; i += 1)
      records.push(
        place(
          slab([0.31, 0.31, 0.004], 0.001, sleeves[i % sleeves.length] ?? 'p:cream', 1),
          [0.1, 0.15, -0.27 + i * 0.016],
          [-8, 0, 0],
        ),
      );
    out.push(...onTable(records));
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
  small(junkStall, 256),
];
