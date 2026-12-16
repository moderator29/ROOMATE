/**
 * The shop and food court kit, second round: a shopping trolley, a fitting
 * booth with its curtain, a shoe display, menu boards drawn in pictograms, a
 * napkin dispenser, a food court table with fixed stools, a lidded bin, a
 * price-tag rail, a mannequin bust and a cash wrap with its bag shelf.
 * Built at real shop sizes in the library's oak, steel and fabrics. No
 * lettering, no logos: a menu reads by its pictures, a price tag is blank.
 */

import { filleted, lathe, place, puck, slab, sweep, type Part, type Vec3 } from '../mesh.ts';
import { frame } from './forms.ts';
import { bend, sheet } from './shapes.ts';
import { cardTerminal, GOODS, seeded, shopKit } from './shop.ts';
import type { KitRecipe } from './types.ts';

const shop = shopKit('shop');
const food = shopKit('food');

/** A straight steel tube from `a` to `b`, few sides: the trolley's wire. */
const wire = (a: Vec3, b: Vec3, radius: number, material = 'p:chrome'): Part =>
  sweep([a, b], radius, material, 4, false);

/** One castor: a forked swivel plate and a grey wheel, its pivot at the floor. */
function castor(at: Vec3): Part[] {
  return [
    place(puck(0.04, 0.028, 0.008, 'p:rubber', 8), [0, 0.04, 0], [90, 0, 0]),
    place(slab([0.014, 0.07, 0.05], 0, 'p:chrome'), [0.022, 0.05, 0]),
    place(slab([0.014, 0.07, 0.05], 0, 'p:chrome'), [-0.022, 0.05, 0]),
    place(slab([0.07, 0.01, 0.07], 0, 'p:chrome'), [0, 0.09, 0]),
  ].map((part) => place(part, at));
}

/**
 * A shopping trolley: a tapered wire basket on a steel chassis, a child
 * seat flap at the back, a plastic-sleeved handle and four castors.
 */
function trolley(): Part[] {
  const [len, wide, narrow, deep] = [0.86, 0.54, 0.42, 0.42];
  const floor = 0.48;
  const out: Part[] = [];
  // The chassis: two rails from the front castors to the back, a cross bar.
  for (const sx of [-1, 1]) {
    out.push(
      sweep(
        filleted(
          [
            [sx * 0.19, 0.1, len / 2 - 0.04],
            [sx * 0.24, 0.1, -len / 2 + 0.08],
            [sx * 0.25, floor + deep + 0.1, -len / 2 - 0.08],
          ],
          0.06,
          3,
        ),
        0.012,
        'p:chrome',
        6,
      ),
    );
  }
  out.push(wire([-0.2, 0.1, len / 2 - 0.04], [0.2, 0.1, len / 2 - 0.04], 0.01));
  // The bottom tray rack.
  for (let i = 0; i < 5; i += 1) {
    const z = len / 2 - 0.08 - i * 0.14;
    out.push(wire([-0.2, 0.14, z], [0.2, 0.14, z], 0.004));
  }
  for (const [sx, sz] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ] as const)
    out.push(...castor([sx * (sz > 0 ? 0.19 : 0.24), 0, sz * (len / 2 - (sz > 0 ? 0.04 : 0.08))]));
  // The basket: a top rim and a floor, both tapering to the front, joined by uprights.
  const halfAt = (z: number): number => {
    const t = (z + len / 2) / len;
    return (wide + (narrow - wide) * t) / 2;
  };
  const rim = (y: number, inset: number, radius: number): void => {
    const f = len / 2 - inset;
    const b = -len / 2 + inset;
    out.push(
      wire([-halfAt(f), y, f], [halfAt(f), y, f], radius),
      wire([-halfAt(b), y, b], [halfAt(b), y, b], radius),
      wire([-halfAt(f), y, f], [-halfAt(b), y, b], radius),
      wire([halfAt(f), y, f], [halfAt(b), y, b], radius),
    );
  };
  rim(floor + deep, 0, 0.007);
  rim(floor, 0.06, 0.005);
  rim(floor + deep * 0.5, 0.03, 0.003);
  // Side uprights.
  for (let i = 0; i <= 8; i += 1) {
    const z = -len / 2 + 0.06 + (i * (len - 0.12)) / 8;
    for (const sx of [-1, 1])
      out.push(wire([sx * halfAt(z), floor, z], [sx * halfAt(z), floor + deep, z], 0.0035));
  }
  // Front and back uprights, and the floor grid.
  for (let i = 0; i <= 5; i += 1) {
    const u = -1 + (2 * i) / 5;
    const f = len / 2 - 0.06;
    out.push(
      wire([u * halfAt(f) * 0.95, floor, f], [u * halfAt(len / 2), floor + deep, len / 2], 0.0035),
      wire(
        [u * halfAt(-len / 2), floor, -len / 2 + 0.06],
        [u * halfAt(-len / 2), floor + deep, -len / 2],
        0.0035,
      ),
      wire(
        [u * halfAt(0) * 0.9, floor, len / 2 - 0.06],
        [u * halfAt(0) * 0.9, floor, -len / 2 + 0.06],
        0.003,
      ),
    );
  }
  // The child seat flap, folded up against the back, in the handle's colour.
  out.push(
    place(
      slab([0.36, 0.2, 0.012], 0.005, 'p:sage', 1),
      [0, floor + deep - 0.12, -len / 2 + 0.02],
      [-8, 0, 0],
    ),
  );
  // The handle: a bar across the back, sleeved in plastic.
  out.push(
    place(
      lathe(
        [
          [0, 0],
          [0.017, 0],
          [0.018, 0.01],
          [0.018, 0.5],
          [0.017, 0.51],
          [0, 0.51],
        ],
        8,
        'p:sage',
      ),
      [-0.255, floor + deep + 0.1, -len / 2 - 0.1],
      [0, 0, -90],
    ),
  );
  return out;
}

/**
 * A fitting booth: an oak frame with side panels, a full-height mirror on
 * the back wall, a hook and a small stool, and a linen curtain on a rail,
 * drawn most of the way across with soft folds gathered at one side.
 */
function fittingBooth(): Part[] {
  const [w, h, d] = [1.0, 2.1, 1.0];
  const post = 0.05;
  const out: Part[] = [];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      out.push(
        place(slab([post, h, post], 0.01, 's:oak', 1, 'y'), [
          sx * (w / 2 - post / 2),
          h / 2,
          sz * (d / 2 - post / 2),
        ]),
      );
  // The top frame and the two side panels, in pale lacquer.
  out.push(
    place(slab([w, 0.06, post], 0.01, 's:oak', 1, 'x'), [0, h - 0.03, d / 2 - post / 2]),
    place(slab([w, 0.06, post], 0.01, 's:oak', 1, 'x'), [0, h - 0.03, -d / 2 + post / 2]),
  );
  for (const sx of [-1, 1])
    out.push(
      place(slab([0.02, h - 0.12, d - post * 2], 0.006, 'p:cream', 1), [
        sx * (w / 2 - post / 2),
        h / 2 + 0.03,
        0,
      ]),
    );
  // The back: a panel with a tall mirror in a thin frame.
  out.push(
    place(slab([w - post * 2, h - 0.12, 0.02], 0.006, 'p:cream', 1), [
      0,
      h / 2 + 0.03,
      -d / 2 + post / 2,
    ]),
    place(slab([0.5, 1.5, 0.006], 0.003, 'p:mirror', 1), [0, 1.05, -d / 2 + post + 0.002]),
    ...frame(0.53, 1.53, 0.016, 0.012, 'p:brass').map((part) =>
      place(part, [0, 1.05, -d / 2 + post + 0.004]),
    ),
  );
  // A hook on the side wall and a little stool.
  out.push(
    sweep(
      [
        [w / 2 - post - 0.01, 1.62, -0.2],
        [w / 2 - post - 0.05, 1.62, -0.2],
        [w / 2 - post - 0.06, 1.66, -0.2],
      ],
      0.006,
      'p:brass',
      6,
    ),
    place(puck(0.17, 0.05, 0.015, 'p:sage', 16), [-0.22, 0.4, -0.2]),
    ...[0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2;
      return place(
        lathe(
          [
            [0, 0],
            [0.012, 0],
            [0.012, 0.4],
            [0, 0.4],
          ],
          6,
          's:oak',
        ),
        [-0.22 + Math.cos(a) * 0.11, 0, -0.2 + Math.sin(a) * 0.11],
      );
    }),
  );
  // The rail and the curtain, gathered toward the left post.
  const railY = h - 0.12;
  out.push(
    sweep(
      [
        [-w / 2 + post, railY, d / 2 - 0.06],
        [w / 2 - post, railY, d / 2 - 0.06],
      ],
      0.008,
      'p:brass',
      8,
      true,
    ),
  );
  const drawn = 0.78;
  out.push(
    sheet(
      (u, v) => {
        const x = -w / 2 + post + u * (w - post * 2) * drawn;
        const gather = 0.03 + 0.02 * (1 - u);
        const fold = Math.sin(u * Math.PI * 14) * gather;
        return [x, railY - 0.02 - v * (railY - 0.08), d / 2 - 0.06 + fold + v * v * 0.015];
      },
      28,
      4,
      0.004,
      's:linen:deep-sage',
      [w * drawn * 1.6, railY],
    ),
  );
  for (let i = 0; i < 8; i += 1)
    out.push(
      place(
        puck(0.014, 0.006, 0.002, 'p:brass', 8),
        [-w / 2 + post + 0.02 + (i * ((w - post * 2) * drawn)) / 7, railY, d / 2 - 0.06],
        [90, 0, 0],
      ),
    );
  return out;
}

/** One shoe, toe to +z, its pivot under the heel: a sole, a soft upper and a collar. */
function shoe(material: string, at: Vec3, turn: Vec3): Part[] {
  const length = 0.27;
  return [
    place(slab([0.09, 0.02, length], 0.008, 'p:warm-white', 1), [0, 0.01, length / 2 - 0.03]),
    place(
      lathe(
        [
          [0, 0],
          [0.045, 0],
          [0.046, 0.03],
          [0.036, 0.06],
          [0, 0.07],
        ],
        10,
        material,
      ),
      [0, 0.02, length / 2 - 0.03],
      [0, 0, 0],
      [1, 1, 2.9],
    ),
    place(
      lathe(
        [
          [0, 0],
          [0.034, 0],
          [0.032, 0.012],
          [0, 0.012],
        ],
        10,
        'p:charcoal',
      ),
      [0, 0.07, 0.01],
      [0, 0, 0],
      [1, 1, 1.3],
    ),
  ].map((part) => place(part, at, turn));
}

/** A shoe wall: an oak frame of five tilted shelves, each with a pair of shoes on show. */
function shoeDisplay(): Part[] {
  const [w, h, d] = [0.9, 1.8, 0.34];
  const out: Part[] = [
    place(slab([w, 0.08, d], 0.008, 'p:charcoal', 1), [0, 0.04, 0]),
    place(slab([w, h - 0.08, 0.02], 0.006, 'p:cream', 1), [0, h / 2 + 0.04, -d / 2 + 0.01]),
  ];
  for (const sx of [-1, 1])
    out.push(place(slab([0.03, h, d], 0.008, 's:oak', 1, 'y'), [sx * (w / 2 - 0.015), h / 2, 0]));
  out.push(place(slab([w, 0.03, d], 0.008, 's:oak', 1, 'x'), [0, h - 0.015, 0]));
  const colours = ['s:leather:wood-dark', 'p:sage', 'p:charcoal', 's:leather:wood-dark', 'p:clay'];
  for (let i = 0; i < 5; i += 1) {
    const y = 0.22 + i * 0.32;
    out.push(
      place(slab([w - 0.06, 0.018, d - 0.04], 0.005, 's:oak', 1, 'x'), [0, y, 0.01], [12, 0, 0]),
      place(slab([w - 0.06, 0.03, 0.012], 0.004, 'p:brass', 1), [0, y + 0.012, d / 2 - 0.02]),
    );
    const material = colours[i] ?? 'p:sage';
    out.push(
      ...shoe(material, [-0.1, y + 0.02, -0.08], [12, -8, 0]),
      ...shoe(material, [0.1, y + 0.02, -0.08], [12, 8, 0]),
    );
  }
  return out;
}

/** One menu board pictogram, built in the panel's plane at `at`. */
function pictogram(kind: 'burger' | 'cup' | 'bowl', at: Vec3): Part[] {
  const flat = (part: Part): Part => place(part, at, [90, 0, 0], [1, 0.2, 1]);
  if (kind === 'burger')
    return [
      flat(
        lathe(
          [
            [0, 0],
            [0.09, 0],
            [0.085, 0.03],
            [0.05, 0.06],
            [0, 0.065],
          ],
          14,
          'p:ochre',
        ),
      ),
      place(slab([0.19, 0.022, 0.004], 0.008, 'p:sage', 1), [at[0], at[1] - 0.035, at[2] + 0.004]),
      place(slab([0.18, 0.03, 0.004], 0.012, 'p:terracotta', 1), [
        at[0],
        at[1] - 0.06,
        at[2] + 0.004,
      ]),
      place(slab([0.17, 0.028, 0.004], 0.012, 'p:ochre', 1), [at[0], at[1] - 0.09, at[2] + 0.004]),
    ];
  if (kind === 'cup')
    return [
      place(slab([0.1, 0.15, 0.004], 0.012, 'p:warm-white', 1), [
        at[0],
        at[1] - 0.03,
        at[2] + 0.004,
      ]),
      place(slab([0.12, 0.022, 0.004], 0.008, 'p:terracotta', 1), [
        at[0],
        at[1] + 0.055,
        at[2] + 0.006,
      ]),
      place(
        slab([0.012, 0.08, 0.004], 0.004, 'p:warm-white', 1),
        [at[0] + 0.03, at[1] + 0.1, at[2] + 0.004],
        [0, 0, -14],
      ),
    ];
  return [
    flat(
      lathe(
        [
          [0, 0],
          [0.11, 0],
          [0.11, 0.004],
          [0, 0.004],
        ],
        14,
        'p:warm-white',
      ),
    ),
    place(slab([0.22, 0.03, 0.004], 0.012, 'p:warm-white', 1), [
      at[0],
      at[1] - 0.04,
      at[2] + 0.004,
    ]),
    place(slab([0.18, 0.04, 0.004], 0.02, 'p:sage', 1), [at[0], at[1] - 0.005, at[2] + 0.006]),
    place(
      slab([0.014, 0.14, 0.004], 0.005, 'p:ochre', 1),
      [at[0] + 0.05, at[1] + 0.06, at[2] + 0.008],
      [0, 0, -22],
    ),
  ];
}

/**
 * Three menu boards over a food counter, read by pictures only: a burger, a
 * drink and a bowl, each on a dark panel in an oak frame with a warm strip
 * of light along its top, and a row of plain dots where prices would be.
 */
function menuBoards(): Part[] {
  const [w, h] = [0.7, 0.5];
  const kinds = ['burger', 'cup', 'bowl'] as const;
  const out: Part[] = [];
  kinds.forEach((kind, i) => {
    const x = (i - 1) * (w + 0.04);
    out.push(
      place(slab([w, h, 0.03], 0.006, 'p:charcoal', 1), [x, 0, 0.015]),
      ...frame(w + 0.02, h + 0.02, 0.018, 0.04, 's:oak').map((part) => place(part, [x, 0, 0.02])),
      place(slab([w - 0.08, 0.01, 0.012], 0, 'p:led-warm'), [x, h / 2 - 0.02, 0.04]),
      ...pictogram(kind, [x - 0.12, 0.02, 0.031]),
    );
    for (let row = 0; row < 3; row += 1)
      out.push(
        place(slab([0.12, 0.012, 0.004], 0, 'p:warm-white'), [x + 0.17, 0.09 - row * 0.09, 0.033]),
        place(
          puck(0.014, 0.004, 0.001, 'p:ochre', 8),
          [x + 0.27, 0.09 - row * 0.09, 0.031],
          [90, 0, 0],
        ),
      );
  });
  // A steel bar the boards hang from.
  out.push(
    sweep(
      [
        [-1.15, h / 2 + 0.06, 0.02],
        [1.15, h / 2 + 0.06, 0.02],
      ],
      0.01,
      'p:brushed-steel',
      8,
      true,
    ),
  );
  return out.map((part) => place(part, [0, h / 2 + 0.01, 0]));
}

/** A steel napkin dispenser: a rounded box, an open slot with napkins peeping, rubber feet. */
function napkinDispenser(): Part[] {
  const [w, h, d] = [0.16, 0.14, 0.12];
  return [
    place(slab([w, h, d], 0.018, 'p:brushed-steel', 2), [0, h / 2 + 0.004, 0]),
    place(slab([w - 0.03, 0.012, 0.004], 0.004, 'p:charcoal', 1), [0, h * 0.62, d / 2 + 0.001]),
    place(
      slab([w - 0.07, 0.022, 0.002], 0.001, 'p:paper', 1),
      [0, h * 0.62 + 0.008, d / 2 + 0.006],
      [-24, 0, 0],
    ),
    place(slab([w - 0.03, 0.012, 0.004], 0.004, 'p:charcoal', 1), [0, h * 0.62, -d / 2 - 0.001]),
    place(
      slab([w - 0.07, 0.022, 0.002], 0.001, 'p:paper', 1),
      [0, h * 0.62 + 0.008, -d / 2 - 0.006],
      [24, 0, 0],
    ),
    ...[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) =>
        place(puck(0.01, 0.004, 0.001, 'p:rubber', 6), [
          sx * (w / 2 - 0.02),
          0,
          sz * (d / 2 - 0.02),
        ]),
      ),
    ),
  ];
}

/**
 * A food court table for four with fixed stools: a terrazzo top on a steel
 * pedestal, and four round seats on arms welded to the same foot, so the
 * set cannot be dragged about.
 */
function tableFixedStools(): Part[] {
  const top = 0.75;
  const out: Part[] = [
    place(slab([0.8, 0.03, 0.8], 0.012, 's:terrazzo', 2), [0, top - 0.015, 0]),
    place(slab([0.82, 0.012, 0.82], 0.005, 'p:brushed-steel', 1), [0, top - 0.034, 0]),
    place(
      lathe(
        [
          [0, 0],
          [0.04, 0],
          [0.04, top - 0.04],
          [0, top - 0.04],
        ],
        12,
        'p:powder-black',
      ),
      [0, 0, 0],
    ),
    place(puck(0.26, 0.02, 0.008, 'p:powder-black', 20), [0, 0, 0]),
  ];
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const [x, z] = [Math.cos(a) * 0.56, Math.sin(a) * 0.56];
    out.push(
      sweep(
        filleted(
          [
            [Math.cos(a) * 0.06, 0.06, Math.sin(a) * 0.06],
            [x * 0.9, 0.06, z * 0.9],
            [x, 0.12, z],
            [x, 0.42, z],
          ],
          0.06,
          3,
        ),
        0.018,
        'p:powder-black',
        8,
      ),
      place(puck(0.18, 0.045, 0.016, 'p:clay', 18), [x, 0.42, z]),
    );
  }
  return out;
}

/** A lidded bin: a steel drum on a plinth ring, a domed lid with a swing flap. */
function binLidded(): Part[] {
  const [r, h] = [0.2, 0.72];
  return [
    place(puck(r + 0.01, 0.04, 0.012, 'p:powder-black', 20), [0, 0, 0]),
    place(
      lathe(
        [
          [0, 0],
          [r - 0.01, 0],
          [r, 0.01],
          [r + 0.006, h - 0.06],
          [0, h - 0.06],
        ],
        20,
        'p:brushed-steel',
      ),
      [0, 0.03, 0],
    ),
    place(
      lathe(
        [
          [0, 0],
          [r + 0.016, 0],
          [r + 0.016, 0.02],
          [r - 0.02, 0.07],
          [r * 0.4, 0.1],
          [0, 0.104],
        ],
        20,
        'p:powder-black',
      ),
      [0, h - 0.04, 0],
    ),
    // The swing flap: a dark mouth with a hinged plate.
    place(slab([0.2, 0.1, 0.02], 0.01, 'p:matte-black', 1), [0, h + 0.02, r - 0.02], [-28, 0, 0]),
    place(
      slab([0.18, 0.085, 0.012], 0.008, 'p:brushed-steel', 1),
      [0, h + 0.022, r - 0.008],
      [-28, 0, 0],
    ),
  ];
}

/**
 * A price-tag rail: the clip strip that runs along a shelf's front edge,
 * with plain blank tags slid into it, warm white and a few in ochre for an
 * offer. Nothing is printed on them.
 */
function priceRail(): Part[] {
  const length = 1.2;
  const out: Part[] = [
    place(slab([length, 0.04, 0.012], 0.004, 'p:plastic-grey', 1), [0, 0.02, 0]),
    place(slab([length, 0.006, 0.02], 0.002, 'p:plastic-grey', 1), [0, 0.043, -0.004]),
  ];
  for (let i = 0; i < 8; i += 1) {
    const x = -length / 2 + 0.08 + i * 0.148 + (seeded(i, 71) - 0.5) * 0.02;
    const offer = seeded(i, 72) < 0.25;
    out.push(
      place(slab([0.07, 0.034, 0.002], 0.002, offer ? 'p:ochre' : 'p:warm-white', 1), [
        x,
        0.02,
        0.007,
      ]),
    );
  }
  return out;
}

/**
 * A mannequin bust for a counter or a window plinth: a gloss torso cut at
 * the shoulders and hips, a walnut neck cap, on a brass rod and a square
 * oak foot.
 */
function mannequinBust(): Part[] {
  const rod = 0.28;
  // The torso turned round, then pushed out across the shoulders and in at the waist.
  const smooth = (e0: number, e1: number, x: number): number => {
    const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  const torso = bend(
    lathe(
      [
        [0, 0],
        [0.11, 0],
        [0.135, 0.03],
        [0.13, 0.12],
        [0.115, 0.2],
        [0.14, 0.3],
        [0.15, 0.36],
        [0.14, 0.41],
        [0.08, 0.445],
        [0.045, 0.46],
        [0.045, 0.47],
        [0, 0.47],
      ],
      24,
      'p:porcelain',
    ),
    (x, y, z) => {
      const shoulders = 1 + 0.42 * smooth(0.26, 0.4, y) * (1 - smooth(0.43, 0.46, y));
      return [x * 1.05 * shoulders, y + rod, z * 0.66];
    },
  );
  return [
    torso,
    place(puck(0.045, 0.04, 0.01, 's:walnut', 16), [0, rod + 0.47, 0]),
    place(
      lathe(
        [
          [0, 0],
          [0.008, 0],
          [0.008, rod],
          [0, rod],
        ],
        8,
        'p:brass',
      ),
      [0, 0.03, 0],
    ),
    place(slab([0.22, 0.03, 0.18], 0.008, 's:walnut', 1, 'x'), [0, 0.015, 0]),
  ];
}

/** A flat stack of folded paper bags on a shelf, `count` high. */
function bagStack(count: number, material: string, at: Vec3, salt: number): Part[] {
  return Array.from({ length: count }, (_, i) =>
    place(
      slab([0.28, 0.008, 0.36], 0, material),
      [at[0] + (seeded(i, salt) - 0.5) * 0.01, at[1] + 0.004 + i * 0.009, at[2]],
      [0, (seeded(i, salt + 1) - 0.5) * 4, 0],
    ),
  );
}

/**
 * A cash wrap: a long oak-topped counter in cream lacquer, a brass kick at
 * the foot, a card terminal and a roll of tissue on the top, and on the
 * staff side an open shelf of folded paper bags in three sizes.
 */
function cashWrap(): Part[] {
  const [w, h, d] = [1.8, 0.95, 0.65];
  const out: Part[] = [
    place(slab([w - 0.06, 0.08, d - 0.08], 0.006, 'p:charcoal', 1), [0, 0.04, 0]),
    place(slab([w - 0.04, 0.012, 0.012], 0.004, 'p:brass', 1), [0, 0.085, d / 2 - 0.012]),
    // The customer face and two ends, in cream lacquer.
    place(slab([w, h - 0.13, 0.03], 0.008, 'p:cream', 2), [
      0,
      0.08 + (h - 0.13) / 2,
      d / 2 - 0.035,
    ]),
    place(slab([0.03, h - 0.13, d - 0.04], 0.008, 'p:cream', 1), [
      w / 2 - 0.015,
      0.08 + (h - 0.13) / 2,
      0,
    ]),
    place(slab([0.03, h - 0.13, d - 0.04], 0.008, 'p:cream', 1), [
      -w / 2 + 0.015,
      0.08 + (h - 0.13) / 2,
      0,
    ]),
    // The top.
    place(slab([w + 0.04, 0.05, d + 0.03], 0.012, 's:oak', 2, 'x'), [0, h - 0.025, 0]),
  ];
  // The customer face, broken into four bays by oak battens.
  for (let i = 0; i < 5; i += 1)
    out.push(
      place(slab([0.03, h - 0.14, 0.014], 0.005, 's:oak', 1, 'y'), [
        -w / 2 + 0.015 + (i * (w - 0.03)) / 4,
        0.08 + (h - 0.13) / 2,
        d / 2 - 0.013,
      ]),
    );
  // The staff side: two open shelves, a divider, bags folded flat in three sizes.
  out.push(
    place(slab([w - 0.06, 0.02, d - 0.1], 0.004, 's:oak', 1, 'x'), [0, 0.12, -0.02]),
    place(slab([w - 0.06, 0.02, d - 0.1], 0.004, 's:oak', 1, 'x'), [0, 0.5, -0.02]),
    place(slab([0.02, h - 0.2, d - 0.1], 0.004, 'p:cream', 1), [0, 0.1 + (h - 0.2) / 2, -0.02]),
  );
  out.push(
    ...bagStack(14, 'p:cardboard', [-0.6, 0.13, -0.04], 81),
    ...bagStack(10, 'p:cream', [-0.25, 0.13, -0.04], 83),
    ...bagStack(12, 'p:sage', [0.35, 0.51, -0.04], 85),
    ...bagStack(8, 'p:cardboard', [0.7, 0.51, -0.04], 87),
  );
  // On top: the terminal, a tissue roll on its spindle and a small stack of tissue sheets.
  out.push(
    ...cardTerminal([0.45, h, 0.1], -12),
    place(
      lathe(
        [
          [0, 0],
          [0.05, 0],
          [0.05, 0.42],
          [0, 0.42],
        ],
        16,
        'p:paper',
      ),
      [-0.5, h + 0.06, -0.12],
      [0, 0, 90],
    ),
    place(slab([0.03, 0.08, 0.08], 0.006, 'p:brass', 1), [-0.73, h + 0.04, -0.12]),
    place(slab([0.03, 0.08, 0.08], 0.006, 'p:brass', 1), [-0.27, h + 0.04, -0.12]),
    place(slab([0.36, 0.012, 0.26], 0.003, GOODS[8], 1), [-0.05, h + 0.006, -0.1], [0, 4, 0]),
  );
  return out;
}

export const SHOP_MORE: readonly KitRecipe[] = [
  shop(
    'trolley',
    'Shopping trolley',
    'prop',
    'floor',
    ['retail', 'grocer'],
    'Grocer doors, the trolley bay, shoppers pushing them',
    trolley,
  ),
  shop(
    'fitting-booth',
    'Fitting booth with curtain',
    'furniture',
    'floor',
    ['retail', 'fashion'],
    'The back of every fashion unit',
    fittingBooth,
  ),
  shop(
    'shoe-display',
    'Shoe display',
    'furniture',
    'floor',
    ['retail', 'fashion'],
    'Shoe shops and the side wall of a fashion unit',
    shoeDisplay,
  ),
  food(
    'menu-boards',
    'Menu boards, pictures only',
    'furniture',
    'wall',
    ['counter'],
    'Over every food counter',
    menuBoards,
  ),
  food(
    'napkin-dispenser',
    'Napkin dispenser',
    'prop-small',
    'surface',
    ['table'],
    'On food court tables and the condiment station',
    napkinDispenser,
  ),
  food(
    'table-fixed-stools',
    'Table with fixed stools',
    'furniture',
    'floor',
    ['seat', 'table'],
    'The food court floor, in rows',
    tableFixedStools,
  ),
  food(
    'bin-lidded',
    'Bin with a swing lid',
    'prop-small',
    'floor',
    ['bin'],
    'Beside the tables and at the ends of the rows',
    binLidded,
  ),
  shop(
    'price-rail',
    'Price-tag rail',
    'prop-small',
    'surface',
    ['retail', 'grocer'],
    'Along the front edge of any shop shelf',
    priceRail,
  ),
  shop(
    'mannequin-bust',
    'Mannequin bust',
    'prop',
    'surface',
    ['retail', 'fashion'],
    'Counters, window plinths and shelf tops',
    mannequinBust,
  ),
  shop(
    'cash-wrap',
    'Cash wrap with bag shelf',
    'furniture',
    'floor',
    ['retail', 'till'],
    'The till point of a larger shop',
    cashWrap,
  ),
];
