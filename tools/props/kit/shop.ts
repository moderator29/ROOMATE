/**
 * The shop kit: the fittings every mall unit is dressed from. Retail
 * shelving stocked with plain goods, a clothes rail of hung garments, a
 * table of folded knits, a dress form, a sales counter with its terminal
 * and screen, baskets, security gates, queue posts, an ottoman and paper
 * bags. Manufactured things, so built here at real shop sizes in the
 * library's oak, steel and fabrics. No lettering, no logos, no brand colours:
 * a shop's own identity comes from its sign, never from the kit.
 */

import { filleted, lathe, panel, place, puck, slab, sweep, type Part, type Vec3 } from '../mesh.ts';
import { frame } from './forms.ts';
import { sheet } from './shapes.ts';
import { legs, recipe, REG } from './recipe.ts';
import type { KitRecipe } from './types.ts';

/** A shop-group recipe in the `shop` (retail) or `food` (food court) family. */
export const shopKit =
  (family: 'shop' | 'food') =>
  (
    name: string,
    title: string,
    kind: KitRecipe['kind'],
    mount: KitRecipe['mount'],
    tags: readonly string[],
    use: string,
    build: () => Part[],
  ): KitRecipe =>
    recipe(
      'shop',
      `kit/${family}/${name}`,
      title,
      REG[family],
      kind,
      mount,
      [family, ...tags],
      use,
      build,
    );

const shop = shopKit('shop');

/** A repeatable 0..1 value for item `i`, so a rebuild stocks the same shelves. */
export const seeded = (i: number, salt: number): number => {
  const s = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** The plain goods colours: muted, warm and never a brand's. */
export const GOODS = [
  'p:terracotta',
  'p:ochre',
  'p:sage',
  'p:ink-blue',
  'p:cream',
  'p:soft-blue',
  'p:clay',
  'p:deep-sage',
  'p:warm-white',
  'p:charcoal',
] as const;

const goods = (i: number, salt: number): string =>
  GOODS[Math.floor(seeded(i, salt) * GOODS.length)] ?? 'p:cream';

/** A carton standing on `y`, its pivot at its base. */
export function carton(size: Vec3, material: string, at: Vec3, turn = 0): Part {
  return place(
    slab(size, Math.min(0.004, size[0] / 6), material, 1),
    [at[0], at[1] + size[1] / 2, at[2]],
    [0, turn, 0],
  );
}

/**
 * A plain label band on a pack's face: a second colour, nothing printed, so
 * a shelf reads as stocked goods rather than coloured blocks.
 */
function label(width: number, height: number, at: Vec3, i: number): Part {
  return place(panel(width, height, seeded(i, 41) < 0.5 ? 'p:warm-white' : 'p:cream'), at);
}

/** A plastic bottle with shoulders and a neck, standing on `at`. */
export function bottle(height: number, radius: number, material: string, at: Vec3): Part {
  return place(
    lathe(
      [
        [0, 0],
        [radius * 0.85, 0],
        [radius, 0.008],
        [radius, height * 0.62],
        [radius * 0.55, height * 0.8],
        [radius * 0.34, height * 0.86],
        [radius * 0.36, height],
        [0, height],
      ],
      8,
      material,
    ),
    at,
  );
}

/** A tin with rolled rims. */
export function tin(radius: number, height: number, material: string, at: Vec3): Part {
  return place(puck(radius, height, 0.004, material, 10), at);
}

/** Wall shelving 1.2 m wide: a plinth, a back panel, four shelves with front strips, stocked. */
function wallShelving(): Part[] {
  const w = 1.2;
  const d = 0.48;
  const out: Part[] = [
    place(slab([w, 0.12, d], 0.006, 'p:charcoal', 1), [0, 0.06, 0]),
    place(slab([w, 1.7, 0.03], 0.006, 'p:powder-grey', 1), [0, 0.12 + 0.85, -d / 2 + 0.015]),
  ];
  for (const sx of [-1, 1])
    out.push(
      place(slab([0.04, 1.84, 0.06], 0.008, 'p:powder-black', 1), [
        sx * (w / 2 - 0.02),
        0.92,
        -d / 2 + 0.03,
      ]),
    );
  const decks = [0.12, 0.54, 0.96, 1.38];
  decks.forEach((y, row) => {
    if (row > 0)
      out.push(
        place(slab([w - 0.08, 0.022, d - 0.06], 0.004, 'p:powder-grey', 1), [0, y - 0.011, 0]),
      );
    // The plain price strip along the front edge: a ticket rail with nothing printed on it.
    out.push(
      place(slab([w - 0.08, 0.034, 0.01], 0.003, 'p:warm-white', 1), [0, y - 0.02, d / 2 - 0.03]),
    );
  });
  // Bottom deck: big cartons.
  for (let i = 0, x = -0.54; ; i += 1) {
    const cw = 0.2 + seeded(i, 1) * 0.06;
    if (x + cw > 0.55) break;
    const ch = 0.26 + seeded(i, 2) * 0.06;
    out.push(
      carton([cw, ch, 0.3], i % 3 === 0 ? 'p:cardboard' : goods(i, 3), [x + cw / 2, 0.12, 0.02]),
      label(cw * 0.8, ch * 0.4, [x + cw / 2, 0.12 + ch * 0.55, 0.171], i),
    );
    x += cw + 0.02;
  }
  // Second: bottles in a row.
  for (let i = 0; i < 8; i += 1)
    out.push(
      bottle(0.22 + seeded(i, 4) * 0.06, 0.036, goods(i, 5), [-0.49 + i * 0.14, 0.54, 0.06]),
    );
  // Third: tall packets, faces out.
  for (let i = 0, x = -0.54; ; i += 1) {
    const cw = 0.12 + seeded(i, 6) * 0.04;
    if (x + cw > 0.55) break;
    const ch = 0.28 + seeded(i, 7) * 0.05;
    out.push(
      carton([cw, ch, 0.07], goods(i, 8), [x + cw / 2, 0.96, 0.1]),
      label(cw * 0.76, ch * 0.34, [x + cw / 2, 0.96 + ch * 0.42, 0.136], i + 7),
    );
    x += cw + 0.012;
  }
  // Top: tins, two of them stacked.
  for (let i = 0; i < 6; i += 1) {
    const material = goods(i, 9);
    const x = -0.45 + i * 0.18;
    out.push(tin(0.045, 0.11, material, [x, 1.38, 0.08]));
    if (i === 1 || i === 4) out.push(tin(0.045, 0.11, material, [x, 1.49, 0.08]));
  }
  return out;
}

/** One hung garment: a hanger on the rail at `x`, the garment's width across z. */
function garment(x: number, length: number, material: string, tilt: number): Part[] {
  const rail = 1.5;
  const hook = sweep(
    [
      [0, rail - 0.02, 0.012],
      [0, rail + 0.012, 0.012],
      [0, rail + 0.016, -0.004],
      [0, rail - 0.004, -0.014],
    ],
    0.0022,
    'p:chrome',
    6,
    true,
  );
  const shoulder = 0.21;
  const hanger = sweep(
    filleted(
      [
        [0, rail - 0.11, -shoulder],
        [0, rail - 0.045, 0],
        [0, rail - 0.11, shoulder],
      ],
      0.03,
      3,
    ),
    0.007,
    's:oak',
    6,
  );
  const top = rail - 0.1;
  const phase = seeded(Math.round(x * 100), 31) * Math.PI * 2;
  // The garment: one draped two-sided sheet, neck to hem, its width across z.
  // Narrow at the neck, sloping out to the shoulders, falling straight and
  // flaring a little at the hem; the folds deepen toward the bottom.
  const body = sheet(
    (u, v) => {
      const across = (u - 0.5) * 2;
      const neck = Math.min(1, v / 0.1);
      const half = (shoulder + 0.01) * (0.45 + 0.55 * neck) * (1 + 0.07 * v);
      const y = top - v * length - (1 - neck) * Math.abs(across) * 0.05;
      const fold = Math.sin(u * Math.PI * 5 + phase) * 0.009 * v;
      const depth = 0.006 + 0.012 * Math.min(1, v * 5) * (1 - across * across * 0.6);
      return [depth + fold, y, across * half];
    },
    7,
    8,
    0.016,
    material,
    [shoulder * 2, length],
  );
  return [hook, hanger, place(body, [0, 0, 0], [tilt, 0, 0])].map((part) => place(part, [x, 0, 0]));
}

/** A clothes rail: one bent steel tube on two flat feet, nine garments hung side-on. */
function clothesRail(): Part[] {
  const w = 1.4;
  const out: Part[] = [
    sweep(
      filleted(
        [
          [-w / 2, 0.05, 0],
          [-w / 2, 1.5, 0],
          [w / 2, 1.5, 0],
          [w / 2, 0.05, 0],
        ],
        0.06,
        4,
      ),
      0.0135,
      'p:chrome',
      12,
    ),
  ];
  for (const sx of [-1, 1]) {
    out.push(place(slab([0.05, 0.03, 0.52], 0.01, 'p:powder-black', 2), [sx * (w / 2), 0.04, 0]));
    for (const sz of [-1, 1])
      out.push(place(puck(0.022, 0.025, 0.006, 'p:rubber', 10), [sx * (w / 2), 0, sz * 0.22]));
  }
  const fabrics = [
    's:linen:cream',
    's:linen:terracotta',
    's:knit:charcoal',
    's:linen:ink-blue',
    's:linen:sand',
    's:knit:sage',
    's:linen:warm-white',
    's:linen:deep-sage',
    's:knit:oatmeal',
  ];
  fabrics.forEach((fabric, i) => {
    out.push(
      ...garment(-0.56 + i * 0.14, 0.72 + seeded(i, 11) * 0.28, fabric, (seeded(i, 12) - 0.5) * 3),
    );
  });
  return out;
}

/** A pile of folded knits on a table top at `at`: each fold a soft slab, a touch out of square. */
function foldedStack(count: number, material: string, at: Vec3, salt: number): Part[] {
  return Array.from({ length: count }, (_, i) =>
    place(
      slab([0.3, 0.042, 0.25], 0.016, material, 1),
      [at[0] + (seeded(i, salt) - 0.5) * 0.012, at[1] + 0.021 + i * 0.043, at[2]],
      [0, (seeded(i, salt + 1) - 0.5) * 5, 0],
    ),
  );
}

/** An oak display table with six stacks of folded knits. */
function displayTable(): Part[] {
  const [w, h, d] = [1.4, 0.78, 0.8];
  const out: Part[] = [
    place(slab([w, 0.04, d], 0.012, 's:oak', 2, 'x'), [0, h - 0.02, 0]),
    place(slab([w - 0.16, 0.08, 0.025], 0.006, 's:oak', 1, 'x'), [0, h - 0.08, d / 2 - 0.08]),
    place(slab([w - 0.16, 0.08, 0.025], 0.006, 's:oak', 1, 'x'), [0, h - 0.08, -d / 2 + 0.08]),
    ...legs(w, d, h - 0.04, 0.07, 's:oak', 0.024),
  ];
  const knits = [
    's:knit:oatmeal',
    's:knit:sage',
    's:knit:terracotta',
    's:knit:charcoal',
    's:knit:cream',
    's:knit:ink-blue',
  ];
  knits.forEach((knit, i) => {
    const x = -0.45 + (i % 3) * 0.45;
    const z = i < 3 ? -0.17 : 0.17;
    out.push(...foldedStack(3 + Math.floor(seeded(i, 13) * 3), knit, [x, h, z], 20 + i * 3));
  });
  return out;
}

/** A tailor's dress form: a linen torso on a turned neck, a steel pole and an oak foot. */
function dressForm(): Part[] {
  const base = 0.92;
  const torso = place(
    lathe(
      [
        [0, 0],
        [0.13, 0],
        [0.165, 0.04],
        [0.17, 0.12],
        [0.135, 0.28],
        [0.125, 0.33],
        [0.155, 0.45],
        [0.16, 0.5],
        [0.15, 0.56],
        [0.12, 0.6],
        [0.06, 0.635],
        [0.05, 0.66],
        [0, 0.66],
      ],
      28,
      's:linen:oatmeal',
    ),
    [0, base, 0],
    [0, 0, 0],
    [1, 1, 0.72],
  );
  return [
    torso,
    place(puck(0.052, 0.05, 0.012, 's:walnut', 20), [0, base + 0.66, 0]),
    place(puck(0.03, 0.025, 0.008, 'p:brass', 16), [0, base - 0.02, 0]),
    place(
      lathe(
        [
          [0, 0],
          [0.011, 0],
          [0.011, base],
          [0, base],
        ],
        12,
        'p:brass',
      ),
      [0, 0, 0],
    ),
    place(puck(0.2, 0.035, 0.012, 's:oak', 32), [0, 0, 0]),
  ];
}

/** A payment terminal in its dock, screen up, tilted to the customer. */
export function cardTerminal(at: Vec3, turn: number): Part[] {
  const body: Part[] = [
    place(slab([0.078, 0.17, 0.022], 0.009, 'p:graphite', 2), [0, 0.085, 0]),
    place(slab([0.066, 0.07, 0.002], 0.004, 'p:screen-on', 1), [0, 0.125, 0.011]),
  ];
  for (let row = 0; row < 4; row += 1)
    for (let col = 0; col < 3; col += 1)
      body.push(
        place(
          slab([0.016, 0.009, 0.004], 0, row === 3 && col !== 1 ? 'p:plastic-grey' : 'p:charcoal'),
          [(col - 1) * 0.021, 0.024 + (3 - row) * 0.014, 0.012],
        ),
      );
  return [
    place(slab([0.09, 0.03, 0.09], 0.012, 'p:graphite', 2), [0, 0.015, 0]),
    ...body.map((part) => place(part, [0, 0.022, -0.012], [-22, 0, 0])),
  ].map((part) => place(part, at, [0, turn, 0]));
}

/** The till: a slim screen on a turned stand, a receipt printer beside it. */
function tillScreen(at: Vec3, turn: number): Part[] {
  return [
    place(puck(0.075, 0.012, 0.004, 'p:graphite', 20), [0, 0, 0]),
    place(
      lathe(
        [
          [0, 0],
          [0.016, 0],
          [0.012, 0.2],
          [0, 0.2],
        ],
        12,
        'p:graphite',
      ),
      [0, 0, 0],
    ),
    place(slab([0.3, 0.2, 0.016], 0.006, 'p:graphite', 2), [0, 0.28, 0], [-12, 0, 0]),
    place(slab([0.276, 0.176, 0.002], 0.003, 'p:screen-on', 1), [0, 0.28, 0.008], [-12, 0, 0]),
    place(slab([0.12, 0.1, 0.16], 0.02, 'p:plastic-white', 2), [0.26, 0.05, 0.02]),
    place(slab([0.07, 0.002, 0.05], 0, 'p:paper'), [0.26, 0.1, 0.1], [-40, 0, 0]),
  ].map((part) => place(part, at, [0, turn, 0]));
}

/**
 * The outline of a paper bag at height fraction `v`, walked once round by
 * `u` in 0..1: front, the right gusset folding in to its crease, back, the
 * left gusset. The gussets tuck in more toward the top, as a standing bag's
 * sides do, and the bottom rounds a little where the base is folded under.
 */
function bagOutline(u: number, v: number, w: number, d: number): [number, number] {
  const tuck = d * (0.16 + 0.3 * v);
  const soft = 1 - 0.05 * Math.max(0, 1 - v / 0.08) ** 2;
  const hw = (w / 2) * soft;
  const hd = (d / 2) * soft;
  const corners: [number, number][] = [
    [-hw, hd],
    [hw, hd],
    [hw - tuck, 0],
    [hw, -hd],
    [-hw, -hd],
    [-hw + tuck, 0],
  ];
  // Front and back take a third of the walk each, each gusset half-fold a twelfth.
  const spans = [1 / 3, 1 / 12, 1 / 12, 1 / 3, 1 / 12, 1 / 12];
  let t = u;
  for (let i = 0; i < spans.length; i += 1) {
    const span = spans[i] ?? 0;
    if (t <= span || i === spans.length - 1) {
      const f = Math.min(1, t / span);
      const [ax, az] = corners[i] ?? [0, 0];
      const [bx, bz] = corners[(i + 1) % corners.length] ?? [0, 0];
      return [ax + (bx - ax) * f, az + (bz - az) * f];
    }
    t -= span;
  }
  return [0, 0];
}

/**
 * A paper carrier bag with rope handles, standing at `at`: the walls one
 * sheet of paper with tucked side gussets, a few soft creases, a folded-over
 * cuff round the mouth and a soft folded base.
 */
export function paperBag(size: Vec3, material: string, at: Vec3, turn: number): Part[] {
  const [w, h, d] = size;
  const salt = Math.round((w + h + d) * 100);
  const crease = (u: number, v: number): number =>
    0.0025 * Math.sin(u * Math.PI * 14 + seeded(salt, 3) * 6) * Math.sin(v * Math.PI * 2.4) +
    0.002 * Math.sin(v * Math.PI * 5 + u * 9 + seeded(salt, 4) * 6);
  // Walls: the outline pushed out along its own normal by the crease field.
  const wall = (v0: number, v1: number, grow: number): Part =>
    sheet(
      (u, v) => {
        const y = v0 + (v1 - v0) * v;
        const [x, z] = bagOutline(u, y / h, w + grow, d + grow);
        const bulge = 1 + crease(u, y / h) / Math.max(0.01, Math.hypot(x, z));
        return [x * bulge, y, z * bulge];
      },
      24,
      Math.max(1, Math.round((v1 - v0) * 11)),
      0.0012,
      material,
    );
  const cuff = 0.04;
  const handle = (z: number): Part =>
    sweep(
      filleted(
        [
          [-w * 0.22, h - 0.012, z],
          [-w * 0.2, h + 0.09, z],
          [w * 0.2, h + 0.09, z],
          [w * 0.22, h - 0.012, z],
        ],
        0.04,
        2,
      ),
      0.0035,
      'p:charcoal',
      4,
    );
  return [
    // The soft base: the folded bottom, a little rounded, just inside the walls.
    place(slab([w * 0.97, 0.012, d * 0.95], 0, material), [0, 0.006, 0]),
    wall(0, h, 0),
    // The cuff: the mouth turned over on itself, standing just proud of the wall.
    wall(h - cuff, h - 0.001, 0.005),
    // The handles' knots, pressed inside the cuff on each face.
    handle(d / 2 - 0.006),
    handle(-d / 2 + 0.006),
  ].map((part) => place(part, at, [0, turn, 0]));
}

/** A sales counter: fluted oak front, terrazzo top, a recessed plinth, the till and a terminal. */
function salesCounter(): Part[] {
  const [w, h, d] = [1.6, 0.95, 0.6];
  const out: Part[] = [
    place(slab([w - 0.08, 0.08, d - 0.1], 0.006, 'p:charcoal', 1), [0, 0.04, -0.02]),
    place(slab([w - 0.04, h - 0.12, d - 0.06], 0.01, 's:oak', 1, 'y'), [
      0,
      0.08 + (h - 0.12) / 2,
      -0.03,
    ]),
    place(slab([w + 0.04, 0.04, d + 0.04], 0.012, 's:terrazzo', 2), [0, h - 0.02, 0]),
  ];
  // The fluting: half-round staves across the front.
  const staves = 16;
  for (let i = 0; i < staves; i += 1) {
    const x = -w / 2 + 0.06 + (i * (w - 0.12)) / (staves - 1);
    out.push(
      place(
        lathe(
          [
            [0, 0],
            [0.026, 0],
            [0.026, h - 0.14],
            [0, h - 0.14],
          ],
          10,
          's:oak',
          { arc: Math.PI, grain: 'y' },
        ),
        [x, 0.09, d / 2 - 0.06],
        [0, -90, 0],
      ),
    );
  }
  out.push(...tillScreen([-0.3, h, -0.05], 0), ...cardTerminal([0.25, h, 0.12], -10));
  out.push(...paperBag([0.26, 0.3, 0.1], 'p:cardboard', [0.62, h, -0.08], 8));
  return out;
}

/** A plastic shopping basket: a slatted tapered tub with two folding handles. */
function basket(): Part[] {
  const [w, h, d] = [0.42, 0.22, 0.3];
  const flare = 0.03;
  const out: Part[] = [
    place(slab([w - flare * 2, 0.012, d - flare * 2], 0.008, 'p:charcoal', 1), [0, 0.006, 0]),
  ];
  const wall = (length: number, bars: number, along: 'x' | 'z', side: number): void => {
    const parts: Part[] = [
      place(slab([length, 0.03, 0.012], 0.005, 'p:charcoal', 1), [0, h - 0.015, 0]),
      place(slab([length - flare, 0.03, 0.012], 0.005, 'p:charcoal', 1), [0, 0.025, 0]),
    ];
    for (let i = 0; i < bars; i += 1)
      parts.push(
        place(slab([0.026, h - 0.06, 0.008], 0, 'p:charcoal'), [
          -length / 2 + 0.03 + (i * (length - 0.06)) / (bars - 1),
          h / 2,
          0,
        ]),
      );
    for (const part of parts) {
      const tilted = place(part, [0, 0, 0], [side * -8, 0, 0]);
      out.push(
        along === 'x'
          ? place(tilted, [0, 0, side * (d / 2 - flare / 2)])
          : place(tilted, [side * (w / 2 - flare / 2), 0, 0], [0, 90, 0]),
      );
    }
  };
  wall(w, 8, 'x', 1);
  wall(w, 8, 'x', -1);
  wall(d, 6, 'z', 1);
  wall(d, 6, 'z', -1);
  for (const side of [-1, 1])
    out.push(
      sweep(
        filleted(
          [
            [side * (w / 2 - 0.02), h - 0.02, -0.06],
            [side * 0.06, h + 0.16, -0.06],
            [side * 0.06, h + 0.16, 0.06],
            [side * (w / 2 - 0.02), h - 0.02, 0.06],
          ],
          0.03,
          3,
        ),
        0.006,
        'p:sage',
        6,
      ),
    );
  return out;
}

/**
 * One security pedestal, centred on x = 0, its LED strip on the `aisle` side
 * (-1 or 1): a weighted plinth with a steel kick band, a rounded steel frame
 * round a frosted panel, a faint grid of antenna lines inside the glass on
 * both faces, and a soft warm strip up the aisle edge and along the cap.
 */
function securityPedestal(aisle: number): Part[] {
  const [w, h, d] = [0.42, 1.5, 0.05];
  const plinth = 0.08;
  const rail = 0.03;
  const inner = [w - rail * 2, h - plinth - rail * 2] as const;
  const centreY = plinth + (h - plinth) / 2;
  const out: Part[] = [
    // The plinth: a dark weighted foot with a brushed kick band round its waist.
    place(slab([w + 0.08, plinth, 0.24], 0.022, 'p:powder-black', 2), [0, plinth / 2, 0]),
    place(slab([w + 0.084, 0.016, 0.244], 0.006, 'p:brushed-steel', 1), [0, plinth * 0.62, 0]),
    place(slab([w * 0.6, 0.012, 0.06], 0.005, 'p:rubber', 1), [0, plinth + 0.006, 0]),
    // The frame: four rounded steel rails round the opening.
    ...frame(w, h - plinth, rail, d, 'p:brushed-steel').map((part) => place(part, [0, centreY, 0])),
    // The frosted panel, set in the frame's middle.
    place(slab([inner[0] + 0.01, inner[1] + 0.01, 0.012], 0.004, 'glass:frosted', 1), [
      0,
      centreY,
      0,
    ]),
    // The cap: a rounded top piece over the frame.
    place(slab([w + 0.012, 0.03, d + 0.012], 0.012, 'p:brushed-steel', 2), [0, h + 0.01, 0]),
  ];
  // The faint grid: the antenna loop's lines, inside the glass on both faces.
  const lines = 'p:stone';
  for (const face of [-1, 1]) {
    const z = face * 0.0075;
    for (const sx of [-1, 1])
      out.push(
        place(slab([0.003, inner[1] - 0.06, 0.002], 0, lines), [
          sx * (inner[0] / 2 - 0.04),
          centreY,
          z,
        ]),
      );
    for (let i = 0; i < 4; i += 1)
      out.push(
        place(slab([inner[0] - 0.08, 0.003, 0.002], 0, lines), [
          0,
          plinth + rail + 0.05 + (i * (inner[1] - 0.1)) / 3,
          z,
        ]),
      );
    out.push(place(slab([0.003, inner[1] - 0.1, 0.002], 0, lines), [0, centreY, z]));
  }
  // The soft LED: a diffused strip up the aisle edge, and a line along the cap.
  out.push(
    place(slab([0.012, h - plinth - 0.12, 0.022], 0.005, 'p:led-warm', 1), [
      aisle * (w / 2 + 0.006),
      centreY,
      0,
    ]),
    place(slab([w - 0.06, 0.008, 0.02], 0.003, 'p:led-warm', 1), [0, h + 0.028, 0]),
  );
  return out;
}

/** A pair of security pedestals either side of a shop door's walkway, LEDs facing in. */
function securityGates(): Part[] {
  return [-1, 1].flatMap((sx) =>
    securityPedestal(-sx).map((part) => place(part, [sx * 0.48, 0, 0])),
  );
}

/** One queue post: weighted foot, turned post, the belt cassette at the head. */
function queuePost(x: number): Part[] {
  return [
    place(puck(0.16, 0.03, 0.012, 'p:powder-black', 28), [x, 0, 0]),
    place(
      lathe(
        [
          [0, 0],
          [0.028, 0],
          [0.028, 0.9],
          [0, 0.9],
        ],
        16,
        'p:brushed-steel',
      ),
      [x, 0.03, 0],
    ),
    place(puck(0.034, 0.07, 0.01, 'p:powder-black', 16), [x, 0.88, 0]),
  ];
}

/** Two queue posts with the belt drawn between them. */
function queuePosts(): Part[] {
  const span = 1.6;
  return [
    ...queuePost(-span / 2),
    ...queuePost(span / 2),
    place(slab([span - 0.06, 0.05, 0.003], 0, 'p:ink-blue'), [0, 0.92, 0]),
  ];
}

/** A round boucle ottoman on an oak plinth ring. */
function ottoman(): Part[] {
  const r = 0.42;
  return [
    place(puck(r - 0.04, 0.06, 0.01, 's:oak', 40), [0, 0, 0]),
    lathe(
      [
        [0, 0.05],
        [r - 0.05, 0.05],
        [r - 0.01, 0.08],
        [r + 0.005, 0.16],
        [r + 0.01, 0.28],
        [r - 0.005, 0.37],
        [r - 0.05, 0.415],
        [r - 0.14, 0.43],
        [0, 0.432],
      ],
      40,
      's:boucle:oatmeal',
    ),
  ];
}

/** Three paper bags with rope handles, leaning together on the floor. */
function bagTrio(): Part[] {
  return [
    ...paperBag([0.32, 0.38, 0.12], 'p:cardboard', [-0.17, 0, 0], 6),
    ...paperBag([0.3, 0.34, 0.11], 'p:cream', [0.13, 0, 0.04], -8),
    ...paperBag([0.24, 0.28, 0.1], 'p:sage', [0.02, 0, -0.12], 14),
  ];
}

export const SHOP: readonly KitRecipe[] = [
  shop(
    'wall-shelving',
    'Wall shelving, stocked',
    'furniture',
    'floor',
    ['retail'],
    'Grocer and pharmacy walls in the mall',
    wallShelving,
  ),
  shop(
    'clothes-rail',
    'Clothes rail with garments',
    'furniture',
    'floor',
    ['retail', 'fashion'],
    'Fashion units in the mall',
    clothesRail,
  ),
  shop(
    'display-table',
    'Display table of folded knits',
    'furniture',
    'floor',
    ['retail', 'fashion'],
    'The front of a fashion unit',
    displayTable,
  ),
  shop(
    'dress-form',
    'Dress form',
    'prop',
    'floor',
    ['retail', 'fashion'],
    'Shop windows and fashion units',
    dressForm,
  ),
  shop(
    'sales-counter',
    'Sales counter with till',
    'furniture',
    'floor',
    ['retail', 'till'],
    'Every shop unit: where the till person stands',
    salesCounter,
  ),
  shop(
    'card-terminal',
    'Card terminal',
    'prop-small',
    'surface',
    ['retail', 'till', 'food'],
    'On every counter in the mall and food court',
    () => cardTerminal([0, 0, 0], 0),
  ),
  shop(
    'basket',
    'Shopping basket',
    'prop',
    'floor',
    ['retail'],
    'Stacked by a grocer door, carried by shoppers',
    basket,
  ),
  shop(
    'security-gates',
    'Security gates',
    'furniture',
    'floor',
    ['retail'],
    'Inside each shop door',
    securityGates,
  ),
  shop(
    'queue-posts',
    'Queue posts with belt',
    'prop',
    'floor',
    ['retail', 'food'],
    'Queues at tills and food counters',
    queuePosts,
  ),
  shop(
    'ottoman',
    'Round boucle ottoman',
    'furniture',
    'floor',
    ['retail', 'seat'],
    'Fitting areas and shoe shops',
    ottoman,
  ),
  shop(
    'bag-trio',
    'Paper bags with rope handles',
    'prop',
    'floor',
    ['retail'],
    'By a bench, in a shopper hand, behind a counter',
    bagTrio,
  ),
];
