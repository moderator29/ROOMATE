/**
 * The loft's kitchen, cut to a raccoon: every top at 0.60 m, and everything
 * a paw must touch within 0.08 m of the front edge.
 *
 * One long run under the windows with the range in the middle of it, an
 * island off to the side, and the evidence: flour from a burst bag with one
 * set of prints leading away from it, and a sink nobody has got round to.
 * Navy joinery, oak tops, handmade tile, copper and brass.
 */

import { BufferAttribute, BufferGeometry, Color } from 'three';
import { REST, type InteriorObjectDef } from '@roomate/content';
import { ball, box, cylinder, lathe, soft, tube, type Part, type Vec3 } from '../../shapes.tsx';
import { cloth } from '../../softForms.ts';
import { bead, C, CLOTH, GLOSS, leaf, made, stock, TIMBER } from './kit.ts';

const K = {
  navy: '#2f4653',
  navyDark: '#22343e',
  oak: '#b98c5c',
  enamel: '#eadfc8',
  copper: '#a35a35',
  steel: '#a9aca8',
  china: '#f1ece0',
  chinaBlue: '#5f86a0',
  flour: '#f6f1e6',
  black: '#1d1d1f',
} as const;

const TOP = 0.044;
const PLINTH = 0.07;

/** One framed door or drawer front, its brass pull along the top where a paw finds it. */
function front(
  x: number,
  y: number,
  wide: number,
  tall: number,
  z: number,
  colour: string,
): Part[] {
  const rail = 0.042;
  return [
    box(colour, [x, y, z], [wide, tall, 0.02]),
    box(K.navyDark, [x, y, z + 0.0105], [wide - rail * 2, tall - rail * 2, 0.002]),
    box(colour, [x, y + tall / 2 - rail / 2, z + 0.012], [wide, rail, 0.008]),
    box(colour, [x, y - tall / 2 + rail / 2, z + 0.012], [wide, rail, 0.008]),
    ...[-1, 1].map((s) =>
      box(colour, [x + s * (wide / 2 - rail / 2), y, z + 0.012], [rail, tall, 0.008]),
    ),
    cylinder(
      C.brass,
      [x, y + tall / 2 - rail / 2, z + 0.034],
      [0.006, 0.006, Math.min(0.13, wide * 0.4)],
      {
        ...GLOSS,
        turn: [0, 0, Math.PI / 2],
      },
    ),
  ];
}

/** Oak staves glued up into a worktop, its front edge eased by years of elbows. */
function worktop(w: number, d: number, h: number, over = 0.02): Part[] {
  const staves = 4;
  return Array.from({ length: staves }, (_, i) =>
    box(
      i % 2 === 0 ? K.oak : '#ad8152',
      [0, h - TOP / 2, -d / 2 + ((i + 0.5) * (d + over)) / staves],
      [w, TOP, (d + over) / staves - 0.0015],
      TIMBER,
    ),
  );
}

function carcass(w: number, d: number, h: number): Part[] {
  return [
    box(K.navyDark, [0, PLINTH / 2, -0.03], [w, PLINTH, d - 0.08]),
    box(K.navy, [0, (h - TOP + PLINTH) / 2, -0.012], [w, h - TOP - PLINTH, d - 0.028]),
  ];
}

/** A stretch of the run: doors, with a drawer over every other one. */
export function kitchenRun(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const doors = Math.max(1, Math.round(w / 0.5));
  const each = w / doors;
  const z = d / 2 - 0.014;
  const parts = [...carcass(w, d, h), ...worktop(w, d, h)];
  const low = PLINTH + 0.006;
  const high = h - TOP - 0.008;
  for (let i = 0; i < doors; i += 1) {
    const x = -w / 2 + (i + 0.5) * each;
    if (i % 2 === 0) {
      parts.push(...front(x, (low + high) / 2, each - 0.012, high - low, z, K.navy));
    } else {
      const split = high - 0.14;
      parts.push(
        ...front(x, (split + 0.006 + high) / 2, each - 0.012, high - split - 0.006, z, K.navy),
        ...front(x, (low + split) / 2, each - 0.012, split - low - 0.004, z, K.navy),
      );
    }
  }
  return parts;
}

/** An open bay in the run with nothing in it but a hook: where the step stool goes home. */
export function stoolBay(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    ...worktop(w, d, h),
    box(K.navyDark, [0, h / 2 - 0.02, -d / 2 + 0.02], [w, h - 0.05, 0.02]),
    ...[-1, 1].map((s) =>
      box(K.navy, [s * (w / 2 - 0.012), (h - TOP) / 2, 0], [0.024, h - TOP, d - 0.02]),
    ),
    box(K.navy, [0, h - TOP - 0.03, d / 2 - 0.024], [w - 0.05, 0.05, 0.02]),
    /* Bill-Payer's label, and the hook he means. */
    box(C.paper, [0, h - TOP - 0.03, d / 2 - 0.012], [0.16, 0.036, 0.002], { turn: [0, 0, 0.03] }),
    tube(
      C.brass,
      [0, 0.34, -d / 2 + 0.03],
      [
        [0, 0.03, 0],
        [0, 0, 0.03],
        [0, 0.02, 0.055],
      ],
      0.006,
      GLOSS,
    ),
  ];
}

const PLATE = [
  [0.001, 0.004],
  [0.055, 0.002],
  [0.098, 0.014],
  [0.1, 0.018],
  [0.056, 0.008],
  [0.001, 0.009],
] as const;

const plate = (at: Vec3, turn: Vec3, colour: string = K.china): Part =>
  lathe(colour, at, PLATE, { ...GLOSS, sides: 18, turn });

const mug = (at: Vec3, colour: string, turn: Vec3 = [0, 0, 0]): Part[] => [
  lathe(
    colour,
    at,
    [
      [0.001, 0.002],
      [0.032, 0],
      [0.036, 0.02],
      [0.037, 0.075],
      [0.032, 0.075],
      [0.03, 0.012],
      [0.001, 0.01],
    ],
    { ...GLOSS, sides: 12, turn },
  ),
];

/** The sink under the window, and the washing-up somebody has left in it and beside it. */
export function bigSink(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const f = d / 2;
  const bowl = w - 0.12;
  const deep = 0.17;
  const parts: Part[] = [
    box(K.navyDark, [0, PLINTH / 2, -0.03], [w, PLINTH, d - 0.08]),
    box(
      K.navy,
      [0, (h - deep - 0.02 + PLINTH) / 2, -0.012],
      [w, h - deep - 0.02 - PLINTH, d - 0.028],
    ),
    ...front(-w / 4, 0.23, w / 2 - 0.012, 0.3, f - 0.014, K.navy),
    ...front(w / 4, 0.23, w / 2 - 0.012, 0.3, f - 0.014, K.navy),
    /* A white sink with a front of its own, stood proud of the doors: rim at the worktop. */
    soft(K.china, [0, h - 0.1, f + 0.004], [bowl + 0.05, 0.2, 0.045], 0.016, {
      ...GLOSS,
      smooth: true,
    }),
    soft(K.china, [0, h - 0.1, -f + 0.17], [bowl + 0.05, 0.2, 0.04], 0.014, GLOSS),
    ...[-1, 1].map((s) =>
      soft(K.china, [s * (bowl / 2 + 0.006), h - 0.1, 0.08], [0.04, 0.2, d - 0.2], 0.014, GLOSS),
    ),
    box('#dcd6c8', [0, h - deep, 0.08], [bowl, 0.012, d - 0.2], GLOSS),
    /* Oak either side and behind. */
    box(K.oak, [0, h - TOP / 2, -f + 0.07], [w, TOP, 0.14], TIMBER),
    ...[-1, 1].map((s) =>
      box(K.oak, [s * (w / 2 - 0.016), h - TOP / 2, 0.07], [0.034, TOP, d - 0.12], TIMBER),
    ),
    /* Grey water, and what is under it. */
    box('#8fa3a4', [0, h - 0.055, 0.08], [bowl - 0.02, 0.004, d - 0.22], GLOSS),
    /* The tap: a brass swan off the back, its lever where a short arm gets it. */
    cylinder(C.brass, [0, h + 0.012, -f + 0.09], [0.024, 0.028, 0.024], GLOSS),
    tube(
      C.brass,
      [0, h, -f + 0.09],
      [
        [0, 0.02, 0],
        [0, 0.2, 0.0],
        [0, 0.27, 0.06],
        [0, 0.24, 0.14],
        [0, 0.17, 0.155],
      ],
      0.0115,
      { ...GLOSS, sides: 8 },
    ),
    tube(
      C.brass,
      [bowl / 2 + 0.006, h, f - 0.05],
      [
        [0, 0, 0],
        [0, 0.04, 0],
        [0.0, 0.055, -0.05],
      ],
      0.0085,
      GLOSS,
    ),
  ];
  /* The pile: a pan soaking, plates leant any way they fell, a mug on top of it all. */
  parts.push(
    lathe(
      K.steel,
      [0.17, h - 0.1, 0.1],
      [
        [0.001, 0],
        [0.1, 0.004],
        [0.112, 0.1],
        [0.106, 0.1],
        [0.096, 0.012],
        [0.001, 0.012],
      ],
      { ...GLOSS, sides: 18, turn: [0.12, 0, -0.16] },
    ),
    tube(
      K.black,
      [0.26, h + 0.004, 0.14],
      [
        [0, 0, 0],
        [0.08, 0.035, 0.04],
        [0.15, 0.05, 0.08],
      ],
      0.011,
      { sides: 6 },
    ),
    plate([-0.16, h - 0.05, 0.04], [0.3, 0, 0.5]),
    plate([-0.13, h - 0.035, 0.07], [0.36, 0.2, 0.62], K.chinaBlue),
    plate([-0.09, h - 0.02, 0.05], [0.5, 0.1, 0.72]),
    plate([-0.04, h - 0.01, 0.1], [0.9, 0.3, 0.4], '#d9a24a'),
    ...mug([0.04, h - 0.03, 0.17], C.rust, [0.7, 0, 0.8]),
    cylinder(C.brass, [-0.2, h + 0.03, 0.12], [0.004, 0.005, 0.19], {
      ...GLOSS,
      turn: [0.5, 0, 0.5],
    }),
    cylinder(K.steel, [-0.02, h + 0.03, 0.0], [0.004, 0.005, 0.19], {
      ...GLOSS,
      turn: [-0.3, 0, -0.4],
    }),
  );
  const next = stock(63);
  for (let i = 0; i < 26; i += 1) {
    const a = next() * Math.PI * 2;
    const r = Math.sqrt(next());
    parts.push(
      bead(
        '#fbfaf5',
        [Math.cos(a) * r * (bowl / 2 - 0.06), h - 0.05, 0.08 + Math.sin(a) * r * 0.13],
        0.012 + next() * 0.017,
        { ...GLOSS, scale: [1, 0.7, 1] },
      ),
    );
  }
  return parts;
}

/** The ones already on the drainer: a stack of plates, two bowls and a mug upside down, all dirty. */
export function dirtyStack(o: InteriorObjectDef): Part[] {
  const next = stock(o.id.length * 7 + 3);
  const parts: Part[] = [];
  let y = 0;
  const glaze = [K.china, K.chinaBlue, K.china, '#d9a24a', K.china, '#7e9a86'];
  for (let i = 0; i < 6; i += 1) {
    parts.push(
      plate(
        [(next() - 0.5) * 0.022, y, (next() - 0.5) * 0.022],
        [0.02 * next(), 0, 0.03 * (next() - 0.5)],
        glaze[i],
      ),
    );
    y += 0.0125;
  }
  parts.push(
    lathe(
      C.rust,
      [0.01, y, 0],
      [
        [0.03, 0],
        [0.066, 0.045],
        [0.06, 0.045],
        [0.024, 0.008],
        [0.001, 0.008],
      ],
      { ...GLOSS, sides: 16, turn: [0.05, 0, 0.09] },
    ),
    ...mug([0.0, y + 0.03, 0.0], K.chinaBlue, [0.1, 0.4, 0.22]),
    cylinder(K.steel, [0.05, y + 0.05, 0.01], [0.004, 0.005, 0.18], {
      ...GLOSS,
      turn: [0.4, 0, -0.9],
    }),
  );
  return parts;
}

/** Where the four rings of the range are, from its middle: the front two in easy reach. */
export const RINGS: readonly (readonly [number, number])[] = [
  [-0.23, 0.12],
  [0.23, 0.12],
  [-0.23, -0.13],
  [0.23, -0.13],
];

/** The range: cream enamel, a brass rail with the tea towel on it, iron rings, supper on two of them. */
export function range(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const f = d / 2;
  const parts: Part[] = [
    box(K.black, [0, 0.03, -0.03], [w - 0.04, 0.06, d - 0.1]),
    soft(
      K.enamel,
      [0, (h - 0.03 + 0.06) / 2, -0.008],
      [w - 0.006, h - 0.09, d - 0.03],
      0.016,
      GLOSS,
    ),
    /* The hob: a dark plate, its front lip in brass. */
    box(K.black, [0, h - 0.018, 0], [w, 0.034, d + 0.01], GLOSS),
    box(C.brass, [0, h - 0.018, f + 0.008], [w, 0.012, 0.008], GLOSS),
  ];
  /* Two ovens, one lit. */
  for (const [x, wide, lit] of [
    [-0.13, w - 0.33, true],
    [w / 2 - 0.135, 0.22, false],
  ] as const) {
    parts.push(
      soft(K.enamel, [x, 0.25, f - 0.012], [wide, 0.34, 0.03], 0.012, GLOSS),
      box(lit ? '#c96f28' : K.black, [x, 0.25, f + 0.0045], [wide - 0.12, 0.17, 0.002], {
        surface: lit ? 'glow' : 'gloss',
      }),
      ...(lit
        ? [0.21, 0.27].map((y) =>
            box('#5a2f14', [x, y, f + 0.0062], [wide - 0.13, 0.006, 0.001], { surface: 'glow' }),
          )
        : []),
    );
  }
  /* Knobs, along the front where a paw is. */
  for (let i = 0; i < 6; i += 1) {
    const x = -w / 2 + 0.1 + (i * (w - 0.2)) / 5;
    parts.push(
      cylinder(K.black, [x, h - 0.075, f + 0.006], [0.019, 0.019, 0.012], {
        ...GLOSS,
        turn: [Math.PI / 2, 0, 0],
      }),
      box(C.brass, [x, h - 0.075, f + 0.016], [0.006, 0.03, 0.012], {
        ...GLOSS,
        turn: [0, 0, i === 0 || i === 3 ? 0.9 : 0],
      }),
    );
  }
  /* The rail, and the towel somebody dried his paws on. */
  const rail = h - 0.125;
  parts.push(
    cylinder(C.brass, [0, rail, f + 0.045], [0.0075, 0.0075, w - 0.08], {
      ...GLOSS,
      turn: [0, 0, Math.PI / 2],
    }),
    ...[-1, 1].map((s) =>
      cylinder(C.brass, [s * (w / 2 - 0.06), rail, f + 0.022], [0.006, 0.006, 0.05], {
        ...GLOSS,
        turn: [Math.PI / 2, 0, 0],
      }),
    ),
    made(
      '#e8ddc6',
      [0.12, 0, f + 0.045],
      cloth(
        [
          [0, rail - 0.21, -0.014],
          [0, rail, -0.0125],
          [0, rail + 0.0125, 0],
          [0, rail, 0.0125],
          [0, rail - 0.3, 0.02],
        ],
        0.2,
        { folds: 3, depth: 0.006, flare: 1.06, steps: 10 },
      ),
      CLOTH,
    ),
    box(C.rust, [0.12, rail - 0.255, f + 0.071], [0.205, 0.012, 0.002]),
    box(C.rust, [0.12, rail - 0.228, f + 0.0705], [0.205, 0.006, 0.002]),
  );
  for (const [x, z] of RINGS) {
    parts.push(
      cylinder('#2c2c2e', [x, h + 0.006, z], [0.052, 0.058, 0.01]),
      ...[0, 1].map((k) =>
        box(K.black, [x, h + 0.02, z], [0.2, 0.009, 0.012], {
          turn: [0, (k * Math.PI) / 2 + Math.PI / 4, 0],
        }),
      ),
    );
  }
  /* Something red in the big pot, its lid pushed over, and an egg gone hard in the pan. Both at the front, where he can reach. */
  const [potX, potZ] = RINGS[1] ?? [0, 0];
  const [panX, panZ] = RINGS[0] ?? [0, 0];
  parts.push(
    lathe(
      K.copper,
      [potX, h + 0.026, potZ],
      [
        [0.001, 0],
        [0.1, 0.002],
        [0.108, 0.015],
        [0.108, 0.125],
        [0.114, 0.13],
        [0.102, 0.13],
        [0.1, 0.014],
        [0.001, 0.012],
      ],
      { ...GLOSS, sides: 22 },
    ),
    cylinder('#a63d22', [potX, h + 0.026 + 0.1, potZ], [0.101, 0.101, 0.004], GLOSS),
    ...[-1, 1].map((s) =>
      tube(
        C.brass,
        [potX + s * 0.11, h + 0.115, potZ],
        [
          [0, 0, -0.03],
          [s * 0.03, 0.006, 0],
          [0, 0, 0.03],
        ],
        0.0065,
        GLOSS,
      ),
    ),
    lathe(
      K.copper,
      [potX + 0.05, h + 0.158, potZ - 0.012],
      [
        [0.112, 0],
        [0.1, 0.014],
        [0.03, 0.028],
        [0.001, 0.03],
      ],
      { ...GLOSS, sides: 22, turn: [0, 0, -0.16] },
    ),
    ball(C.brass, [potX + 0.055, h + 0.198, potZ - 0.012], 0.013, GLOSS),
    cylinder(C.oak, [potX - 0.05, h + 0.19, potZ + 0.03], [0.006, 0.008, 0.24], {
      turn: [0.25, 0, 0.42],
    }),
    lathe(
      K.black,
      [panX, h + 0.026, panZ],
      [
        [0.001, 0],
        [0.095, 0.001],
        [0.122, 0.034],
        [0.117, 0.034],
        [0.092, 0.008],
        [0.001, 0.007],
      ],
      { ...GLOSS, sides: 22 },
    ),
    tube(
      K.black,
      [panX, h + 0.054, panZ],
      [
        [-0.08, 0, 0.09],
        [-0.13, 0.014, 0.15],
        [-0.18, 0.018, 0.21],
      ],
      0.011,
      { sides: 7 },
    ),
    cylinder(K.china, [panX + 0.02, h + 0.0365, panZ - 0.01], [0.052, 0.056, 0.006]),
    ball('#e8a62e', [panX + 0.028, h + 0.04, panZ - 0.014], 0.019, {
      ...GLOSS,
      scale: [1, 0.6, 1],
    }),
  );
  return parts;
}

/** The copper hood: a wide skirt on brass straps, a flue up to the ceiling, and what hangs off its rail. */
export function copperHood(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const skirt = 0.42;
  const top = 0.32;
  /*
   * Beaten copper: the skirt is worked in panels, each catching the room a
   * little differently, brightest where the window finds it and dark at the
   * turn. Paint cannot do that flat, so the light is in the vertices.
   */
  const positions: number[] = [];
  const shades: number[] = [];
  const next = stock(57);
  const face = (
    a: readonly [Vec3, Vec3],
    b: readonly [Vec3, Vec3],
    columns: number,
    light: (u: number, v: number) => number,
  ): void => {
    const rows = 5;
    const mixed = (p: Vec3, q: Vec3, t: number): Vec3 => [
      p[0] + (q[0] - p[0]) * t,
      p[1] + (q[1] - p[1]) * t,
      p[2] + (q[2] - p[2]) * t,
    ];
    const dents = Array.from({ length: (columns + 1) * (rows + 1) }, () => (next() - 0.5) * 0.14);
    for (let j = 0; j < rows; j += 1) {
      for (let i = 0; i < columns; i += 1) {
        const corner = (du: number, dv: number): void => {
          const u = (i + du) / columns;
          const v = (j + dv) / rows;
          positions.push(...mixed(mixed(a[0], a[1], u), mixed(b[0], b[1], u), v));
          const lit = light(u, v) + (dents[(j + dv) * (columns + 1) + i + du] ?? 0);
          shades.push(lit, lit, lit * 0.96);
        };
        for (const [du, dv] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0],
          [1, 1],
          [0, 1],
        ] as const)
          corner(du, dv);
      }
    }
  };
  const band = (u: number, at: number, wide: number): number => Math.exp(-(((u - at) / wide) ** 2));
  const front = d / 2;
  const back = -d / 2;
  const neck = back + 0.26;
  face(
    [
      [-w / 2, 0.07, front],
      [w / 2, 0.07, front],
    ],
    [
      [-top / 2, skirt, neck],
      [top / 2, skirt, neck],
    ],
    12,
    (u, v) => 0.66 + 0.95 * band(u, 0.3, 0.11) + 0.35 * band(u, 0.78, 0.14) + 0.2 * v,
  );
  for (const s of [-1, 1] as const) {
    const near: Vec3 = [(s * w) / 2, 0.07, s === 1 ? front : back];
    const far: Vec3 = [(s * w) / 2, 0.07, s === 1 ? back : front];
    const nearUp: Vec3 = [(s * top) / 2, skirt, s === 1 ? neck : back];
    const farUp: Vec3 = [(s * top) / 2, skirt, s === 1 ? back : neck];
    face([near, far], [nearUp, farUp], 5, (u, v) => 0.5 + 0.55 * band(u, 0.35, 0.2) + 0.15 * v);
  }
  /* The flue, the same copper with the same light down it. */
  face(
    [
      [-top / 2, skirt, neck],
      [top / 2, skirt, neck],
    ],
    [
      [-top / 2, h, neck],
      [top / 2, h, neck],
    ],
    8,
    (u) => 0.62 + 0.9 * band(u, 0.3, 0.14) + 0.25 * band(u, 0.85, 0.12),
  );
  for (const s of [-1, 1] as const) {
    const x = (s * top) / 2;
    face(
      [
        [x, skirt, s === 1 ? neck : back],
        [x, skirt, s === 1 ? back : neck],
      ],
      [
        [x, h, s === 1 ? neck : back],
        [x, h, s === 1 ? back : neck],
      ],
      3,
      (u) => 0.52 + 0.4 * band(u, 0.4, 0.3),
    );
  }
  const body = new BufferGeometry();
  body.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  body.setAttribute('color', new BufferAttribute(new Float32Array(shades), 3));
  body.setAttribute('uv', new BufferAttribute(new Float32Array((positions.length / 3) * 2), 2));
  body.computeVertexNormals();
  const rail = 0.012;
  const parts: Part[] = [
    made(K.copper, [0, 0, 0], body, GLOSS),
    box(K.copper, [0, 0.035, d / 2 - 0.006], [w, 0.07, 0.012], GLOSS),
    ...[-1, 1].map((s) => box(K.copper, [s * (w / 2 - 0.006), 0.035, 0], [0.012, 0.07, d], GLOSS)),
    box(K.black, [0, 0.062, 0], [w - 0.03, 0.006, d - 0.03]),
    ...[0.006, 0.066].map((y) =>
      box(C.brass, [0, y, d / 2 + 0.001], [w + 0.006, 0.01, 0.008], GLOSS),
    ),
    ...[skirt + 0.01, h * 0.62].map((y) =>
      box(C.brass, [0, y, -d / 2 + 0.132], [top + 0.012, 0.022, 0.272], GLOSS),
    ),
    /* A lamp in the skirt, over the pan. */
    cylinder('#ffe1ab', [0, 0.056, 0.04], [0.05, 0.05, 0.004], { surface: 'glow' }),
    cylinder(C.brass, [0, -0.02, d / 2 - 0.02], [rail / 2, rail / 2, w - 0.06], {
      ...GLOSS,
      turn: [0, 0, Math.PI / 2],
    }),
  ];
  /* A ladle, a slice, a whisk, a sieve: one hook empty. */
  const hang = (x: number, long: number, foot: Part): Part[] => [
    tube(
      C.brass,
      [x, -0.02, d / 2 - 0.02],
      [
        [0, 0.008, 0],
        [0, -0.012, 0.012],
        [0, -0.03, 0],
      ],
      0.003,
      { sides: 4 },
    ),
    cylinder(K.steel, [x, -0.05 - long / 2, d / 2 - 0.02], [0.004, 0.005, long], GLOSS),
    foot,
  ];
  const at = (x: number, long: number): Vec3 => [x, -0.05 - long, d / 2 - 0.02];
  parts.push(
    ...hang(
      -0.34,
      0.17,
      lathe(
        K.steel,
        [at(-0.34, 0.2)[0], at(-0.34, 0.2)[1] - 0.02, at(-0.34, 0.2)[2]],
        [
          [0.001, 0],
          [0.03, 0.012],
          [0.036, 0.034],
          [0.033, 0.034],
          [0.026, 0.014],
        ],
        { ...GLOSS, sides: 12 },
      ),
    ),
    ...hang(
      -0.22,
      0.15,
      box(
        K.steel,
        [at(-0.22, 0.19)[0], at(-0.22, 0.19)[1], at(-0.22, 0.19)[2]],
        [0.062, 0.085, 0.003],
        GLOSS,
      ),
    ),
    ...hang(
      0.24,
      0.13,
      lathe(
        K.copper,
        [at(0.24, 0.24)[0], at(0.24, 0.24)[1], at(0.24, 0.24)[2]],
        [
          [0.001, 0],
          [0.028, 0.03],
          [0.03, 0.06],
          [0.006, 0.11],
        ],
        { ...GLOSS, sides: 9, folds: [9, 0.12] },
      ),
    ),
    ...hang(
      0.36,
      0.1,
      lathe(
        K.steel,
        [at(0.36, 0.13)[0], at(0.36, 0.13)[1] - 0.05, at(0.36, 0.13)[2]],
        [
          [0.001, 0],
          [0.04, 0.02],
          [0.058, 0.055],
          [0.055, 0.055],
        ],
        { ...GLOSS, sides: 14, turn: [0.3, 0, 0] },
      ),
    ),
  );
  return parts;
}

/** Handmade tile over the worktop: no two quite the same green, nor quite flat, so the light runs along them. */
export function tiles(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const across = Math.max(1, Math.round(w / 0.13));
  const up = Math.max(1, Math.round(h / 0.065));
  const tw = w / across;
  const th = h / up;
  const next = stock(Math.round(o.x * 100));
  const positions: number[] = [];
  const normals: number[] = [];
  const colours: number[] = [];
  const colour = new Color();
  const greens = ['#7fa08a', '#8fae97', '#6f927d', '#9bb8a0', '#7c9d8c'];
  for (let j = 0; j < up; j += 1) {
    /* Laid like brick: every other course steps half a tile, its ends cut. */
    const step = j % 2 === 0 ? 0 : tw / 2;
    for (let i = j % 2 === 0 ? 0 : -1; i < across; i += 1) {
      const x0 = Math.max(-w / 2, -w / 2 + i * tw + step) + 0.0018;
      const x1 = Math.min(w / 2, -w / 2 + (i + 1) * tw + step) - 0.0018;
      if (x1 - x0 < 0.012) continue;
      const y0 = j * th + 0.0018;
      const y1 = (j + 1) * th - 0.0018;
      const z = 0.012 + next() * 0.0015;
      for (const [x, y] of [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y0],
        [x1, y1],
        [x0, y1],
      ] as const)
        positions.push(x, y, z);
      const lean = [(next() - 0.5) * 0.09, (next() - 0.5) * 0.09];
      const long = Math.hypot(lean[0] ?? 0, lean[1] ?? 0, 1);
      colour
        .set(greens[Math.floor(next() * greens.length)] ?? '#7fa08a')
        .multiplyScalar(0.92 + next() * 0.16);
      for (let k = 0; k < 6; k += 1) {
        normals.push((lean[0] ?? 0) / long, (lean[1] ?? 0) / long, 1 / long);
        colours.push(colour.r, colour.g, colour.b);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array((positions.length / 3) * 2), 2));
  return [
    box('#cfc8b6', [0, h / 2, 0.004], [w, h, 0.012]),
    made('#ffffff', [0, 0, 0], geometry, GLOSS),
  ];
}

/** The island: cream sides, a thick oak block, cookbooks in its end and a rail for the towel. */
export function island(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const slab = 0.07;
  const cream = '#e3d8c0';
  const over = 0.24;
  /* The stools go under the south side: the box stands back from it. */
  const bodyZ = -over / 2;
  const deep = d - over;
  const body = h - slab;
  const east = w / 2 - 0.05;
  const parts: Part[] = [
    ...Array.from({ length: 6 }, (_, i) =>
      box(
        i % 2 === 0 ? K.oak : '#a97c4e',
        [0, h - slab / 2, -d / 2 + ((i + 0.5) * d) / 6],
        [w, slab, d / 6 - 0.002],
        TIMBER,
      ),
    ),
    box(K.navyDark, [0, 0.035, bodyZ], [w - 0.16, 0.07, deep - 0.06]),
    box(cream, [-0.14, (body + 0.07) / 2, bodyZ], [w - 0.38, body - 0.07, deep]),
    /* The open end, facing the cooker. */
    box(cream, [east - 0.12, 0.08, bodyZ], [0.24, 0.024, deep]),
    box(cream, [east - 0.12, body - 0.012, bodyZ], [0.24, 0.024, deep]),
    ...[-1, 1].map((s) =>
      box(
        cream,
        [east - 0.12, (body + 0.07) / 2, bodyZ + s * (deep / 2 - 0.012)],
        [0.24, body - 0.07, 0.024],
      ),
    ),
    ...[-1, 0, 1].map((k) =>
      box(
        cream,
        [-0.14 + k * (w / 3.2), (body + 0.07) / 2, d / 2 - over + 0.006],
        [w / 3.6, body - 0.16, 0.012],
      ),
    ),
  ];
  const next = stock(29);
  const spines = [C.rust, C.ochre, K.chinaBlue, C.cream, C.glaze, C.plum, '#6d7a80'];
  let z = bodyZ - deep / 2 + 0.04;
  while (z < bodyZ + deep / 2 - 0.12) {
    const thick = 0.022 + next() * 0.03;
    const tall = 0.24 + next() * 0.11;
    parts.push(
      box(
        spines[Math.floor(next() * 7)] ?? C.rust,
        [east - 0.09, 0.092 + tall / 2, z + thick / 2],
        [0.17, tall, thick - 0.002],
      ),
    );
    z += thick;
  }
  parts.push(
    box(C.plum, [east - 0.09, 0.092 + 0.14, z + 0.05], [0.17, 0.29, 0.03], { turn: [-0.3, 0, 0] }),
    /* On top: a board with the end of a loaf, a jar of spoons, somebody's half a sandwich. */
    soft('#8d5f38', [0.62, h + 0.012, -0.1], [0.42, 0.024, 0.27], 0.01, TIMBER),
    soft('#b87b3e', [0.55, h + 0.07, -0.1], [0.19, 0.1, 0.12], 0.042, { smooth: true }),
    ...[0, 1, 2].map((i) =>
      soft(
        i === 0 ? '#e9cf9e' : '#dcb981',
        [0.68 + i * 0.03, h + 0.03 + i * 0.004, -0.09 + i * 0.012],
        [0.014, 0.088, 0.112],
        0.006,
        {
          turn: [0, 0.1 * i, -1.25 - i * 0.05],
        },
      ),
    ),
    cylinder(K.steel, [0.62, h + 0.03, 0.02], [0.0035, 0.0035, 0.27], {
      ...GLOSS,
      turn: [0, 0.2, Math.PI / 2],
    }),
    plate([0.22, h, 0.22], [0, 0, 0], K.china),
    soft('#dcb981', [0.21, h + 0.035, 0.22], [0.1, 0.034, 0.07], 0.012, { turn: [0, 0.5, 0] }),
    box('#7fa35a', [0.21, h + 0.036, 0.22], [0.106, 0.006, 0.075], { turn: [0, 0.5, 0] }),
  );
  return parts;
}

/** An island stool: a dished oak seat, and a brass ring for the feet a chair's height under it. */
export function islandStool(o: InteriorObjectDef): Part[] {
  const h = o.height;
  const r = o.width / 2;
  const foot = h - REST.seat.cut.cushionM;
  const spread = (y: number): number => r * (0.92 - 0.3 * (y / h));
  return [
    lathe(
      K.oak,
      [0, h - 0.04, 0],
      [
        [0.02, 0],
        [r * 0.94, 0.008],
        [r, 0.026],
        [r * 0.93, 0.04],
        [0.001, 0.032],
      ],
      { ...TIMBER, sides: 20 },
    ),
    ...Array.from({ length: 4 }, (_, i) => {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const at = (y: number): Vec3 => [Math.cos(a) * spread(y), y, Math.sin(a) * spread(y)];
      return tube(C.iron, [0, 0, 0], [at(0.004), at(h / 2), at(h - 0.03)], 0.009, { sides: 5 });
    }),
    tube(
      C.brass,
      [0, foot, 0],
      Array.from({ length: 12 }, (_, i): Vec3 => {
        const a = (i / 12) * Math.PI * 2;
        return [Math.cos(a) * spread(foot), 0, Math.sin(a) * spread(foot)];
      }),
      0.0075,
      { ...GLOSS, sides: 5, closed: true },
    ),
  ];
}

/** Three enamel domes in a row over the island, on brass. The object is the whole row. */
export function domeRow(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [-1, 0, 1].flatMap((k) => {
    const x = (k * (w - 0.36)) / 2;
    return [
      cylinder(K.black, [x, h / 2 + 0.12, 0], [0.004, 0.004, h - 0.24], {}),
      cylinder(C.brass, [x, h - 0.008, 0], [0.045, 0.045, 0.016], GLOSS),
      cylinder(C.brass, [x, 0.205, 0], [0.02, 0.026, 0.07], GLOSS),
      lathe(
        K.navy,
        [x, 0, 0],
        [
          [0.172, 0],
          [0.176, 0.012],
          [0.15, 0.075],
          [0.09, 0.14],
          [0.03, 0.172],
        ],
        { ...GLOSS, sides: 24 },
      ),
      lathe(
        '#f7e7c4',
        [x, 0.002, 0],
        [
          [0.03, 0.165],
          [0.086, 0.134],
          [0.146, 0.07],
          [0.169, 0],
        ],
        { sides: 24 },
      ),
      ball('#ffe2a8', [x, 0.05, 0], 0.036, { surface: 'glow' }),
    ];
  });
}

/** The flour: the bag that burst, what came out of it, and whoever it was, walking away. */
export function flourSpill(o: InteriorObjectDef): Part[] {
  const h = o.height;
  const f = o.depth / 2;
  const next = stock(90);
  const dust = (at: Vec3, r: number, opacity: number): Part => ({
    shape: { form: 'disc', radius: r },
    colour: K.flour,
    at,
    surface: 'soft',
    opacity,
    scale: [1, 1, 0.7 + next() * 0.4],
    turn: [0, next() * 3, 0],
  });
  const parts: Part[] = [
    /* On its side, its mouth to the edge. */
    soft('#d9c7a2', [-0.06, h + 0.065, -0.08], [0.24, 0.13, 0.17], 0.03, {
      turn: [0, 0.35, 0.02],
      smooth: true,
    }),
    box('#b3512f', [-0.028, h + 0.068, 0.004], [0.13, 0.07, 0.003], { turn: [0, 0.35, 0.02] }),
    lathe(
      K.flour,
      [0.1, h, -0.02],
      [
        [0.13, 0],
        [0.09, 0.016],
        [0.035, 0.046],
        [0.001, 0.052],
      ],
      { sides: 14, folds: [5, 0.12] },
    ),
    dust([0.1, h + 0.0022, 0.02], 0.2, 0.75),
    dust([-0.1, h + 0.0026, 0.05], 0.13, 0.5),
    dust([0.16, 0.0045, f + 0.14], 0.2, 0.75),
    dust([-0.06, 0.005, f + 0.2], 0.24, 0.5),
    dust([0.3, 0.0055, f + 0.22], 0.12, 0.6),
    lathe(
      K.flour,
      [0.14, 0.002, f + 0.12],
      [
        [0.09, 0],
        [0.04, 0.014],
        [0.001, 0.02],
      ],
      { sides: 12, folds: [4, 0.16] },
    ),
  ];
  return parts;
}

/**
 * Floury prints from the spill to wherever he thought he was going. The
 * object's width is the length of the walk; they fade as the flour runs out.
 */
export function flourPrints(o: InteriorObjectDef): Part[] {
  const { width: w } = o;
  const stride = 0.3;
  const count = Math.floor(w / stride);
  const pad = (x: number, z: number, r: number, opacity: number): Part => ({
    shape: { form: 'disc', radius: r },
    colour: K.flour,
    at: [x, 0.0035, z],
    surface: 'soft',
    opacity,
  });
  return Array.from({ length: count }, (_, i) => {
    const x = -w / 2 + (i + 0.5) * stride;
    const side = i % 2 === 0 ? -0.07 : 0.07;
    /* He looked round, half way. */
    const drift = 0.16 * Math.sin((i / count) * Math.PI * 1.5);
    const strength = 0.92 * (1 - i / count) ** 0.8 + 0.08;
    const z = side + drift;
    return [
      { ...pad(x, z, 0.047, strength), scale: [1.15, 1, 0.95] as Vec3 },
      ...[-1, 0, 1].map((t) =>
        pad(x + 0.086 - Math.abs(t) * 0.016, z + t * 0.041, 0.018, strength),
      ),
    ];
  }).flat();
}

/** Shopping, put down for a second an hour ago: the bag over, two apples and an onion making for the door. */
export function groceries(o: InteriorObjectDef): Part[] {
  const { width: w } = o;
  const apple = (x: number, z: number, colour: string): Part[] => [
    ball(colour, [x, 0.034, z], 0.036, { ...GLOSS, scale: [1, 0.92, 1] }),
    cylinder('#5a4030', [x + 0.004, 0.072, z], [0.002, 0.003, 0.018], { turn: [0.2, 0, 0.3] }),
  ];
  return [
    soft('#b98f5f', [-w * 0.2, 0.09, 0], [0.34, 0.18, 0.2], 0.02, { turn: [0, 0.3, 0] }),
    box('#8d6a42', [-w * 0.2 + 0.158, 0.09, -0.052], [0.02, 0.15, 0.165], { turn: [0, 0.3, 0] }),
    ...[0.03, -0.04].map((dz) =>
      box('#a67c4d', [-w * 0.2 + 0.19, 0.16, -0.055 + dz], [0.07, 0.003, 0.14], {
        turn: [0, 0.3, 0.5],
      }),
    ),
    ...apple(0.1, 0.05, '#a8321f'),
    ...apple(0.22, -0.09, '#b7472a'),
    ...apple(0.34, 0.12, '#8fa04a'),
    ball('#c98d4a', [0.18, 0.036, 0.16], 0.037, { scale: [1, 0.9, 1] }),
    cylinder(K.chinaBlue, [0.02, 0.034, -0.12], [0.034, 0.034, 0.1], {
      ...GLOSS,
      turn: [Math.PI / 2, 0, 0.6],
    }),
    /* A leek, because there is always a leek. */
    cylinder('#e9eccf', [0.06, 0.022, 0.2], [0.018, 0.02, 0.18], { turn: [0, 0.5, Math.PI / 2] }),
    ...[-1, 0, 1].map((k) =>
      leaf(k === 0 ? C.leaf : C.leafDark, [0.2, 0.03 + k * 0.006, 0.13 + k * 0.016], 0.22, [
        0,
        0.5 + k * 0.2,
        0.1,
      ]),
    ),
    box(C.paper, [0.28, 0.003, 0.02], [0.05, 0.001, 0.14], { turn: [0, 0.8, 0] }),
  ];
}

/** Two bowls on a little mat: hers. One is empty and she would like that noted. */
export function catBowls(o: InteriorObjectDef): Part[] {
  const bowl = (x: number, inside: string): Part[] => [
    lathe(
      C.ochre,
      [x, 0.006, 0],
      [
        [0.07, 0],
        [0.058, 0.045],
        [0.05, 0.045],
        [0.044, 0.016],
        [0.001, 0.014],
      ],
      { ...GLOSS, sides: 16 },
    ),
    cylinder(inside, [x, 0.028, 0], [0.046, 0.046, 0.004], GLOSS),
  ];
  return [
    soft(K.navy, [0, 0.004, 0], [o.width, 0.008, o.depth], 0.003),
    ...bowl(-0.09, '#9fb7bc'),
    ...bowl(0.09, '#b07e2c'),
  ];
}

/** Herbs along the sill: three pots, one of them only just alive. */
export function sillHerbs(o: InteriorObjectDef): Part[] {
  const next = stock(17);
  return [-1, 0, 1].flatMap((k) => {
    const x = (k * o.width) / 3;
    const lively = k !== 1;
    const parts: Part[] = [
      lathe(
        k === 0 ? K.china : '#a9603f',
        [x, 0, 0],
        [
          [0.036, 0],
          [0.05, 0.075],
          [0.044, 0.075],
          [0.04, 0.06],
          [0.001, 0.06],
        ],
        { sides: 14 },
      ),
    ];
    for (let i = 0; i < (lively ? 16 : 5); i += 1) {
      const a = next() * Math.PI * 2;
      const up = 0.08 + next() * 0.13;
      parts.push(
        leaf(
          lively ? (next() > 0.5 ? C.leaf : '#6d9455') : '#a99a4e',
          [x + Math.cos(a) * 0.035, up, Math.sin(a) * 0.035],
          0.075,
          [0.2, -a, lively ? 0.7 : -0.5],
        ),
      );
    }
    return parts;
  });
}

/** A shelf on iron brackets: jars with everybody's name on the lid, and the good plates. */
export function jarShelf(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const parts: Part[] = [];
  const fills = ['#d9b77a', '#8c5a34', '#e6dfcd', '#a8442a', '#7d8a4e', '#c99a45'];
  [0, 0.34].forEach((y, row) => {
    parts.push(
      box(K.oak, [0, y, 0], [w, 0.03, d], TIMBER),
      ...[-1, 1].map((s) =>
        box(C.iron, [s * (w / 2 - 0.1), y - 0.06, -d / 2 + 0.05], [0.016, 0.1, 0.09]),
      ),
    );
    const count = Math.floor(w / 0.125);
    for (let i = 0; i < count; i += 1) {
      const x = -w / 2 + 0.075 + i * 0.125;
      if (row === 1 && i % 3 === 2) {
        parts.push(plate([x, y + 0.115, -0.06], [1.32, 0, 0], i % 2 === 0 ? K.chinaBlue : K.china));
        continue;
      }
      const tall = 0.11 + ((i * 7 + row * 3) % 4) * 0.016;
      parts.push(
        cylinder(
          fills[(i + row * 2) % 6] ?? '#d9b77a',
          [x, y + 0.015 + tall * 0.4, 0.02],
          [0.041, 0.041, tall * 0.8],
          GLOSS,
        ),
        cylinder(K.oak, [x, y + 0.015 + tall + 0.006, 0.02], [0.042, 0.042, 0.022]),
        box(C.paper, [x, y + 0.015 + tall * 0.42, 0.0625], [0.045, 0.032, 0.002]),
      );
    }
  });
  return parts;
}

/** The Freeloader's board, parked where everybody walks. */
export function skateboard(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const wheel = 0.026;
  return [
    soft('#c65a34', [0, 0.072, 0], [w * 0.68, 0.014, d], 0.006),
    ...[-1, 1].map((s) =>
      soft('#c65a34', [s * w * 0.41, 0.086, 0], [w * 0.19, 0.014, d * 0.94], 0.006, {
        turn: [0, 0, s * 0.3],
      }),
    ),
    box('#26272b', [0, 0.0797, 0], [w * 0.66, 0.002, d * 0.94]),
    box(C.ochre, [0, 0.0812, 0], [w * 0.16, 0.001, d * 0.94]),
    ...[-1, 1].flatMap((s) => [
      box(K.steel, [s * w * 0.29, 0.05, 0], [0.05, 0.026, d * 0.6], GLOSS),
      ...[-1, 1].map((side) =>
        cylinder(C.cream, [s * w * 0.29, wheel, side * d * 0.4], [wheel, wheel, 0.03], {
          turn: [Math.PI / 2, 0, 0],
        }),
      ),
    ]),
  ];
}

/** The dial on the kitchen clock's stomach: its middle and its size, for whatever draws the hands. */
export const TAIL_CLOCK = { dial: 0.19, middle: 0.2, tail: [0, 0.075, 0.012] as Vec3 } as const;

/** A raccoon with a clock for a stomach. His tail is apart, because it swings (`home/TailClock.tsx`). */
export function tailClock(o: InteriorObjectDef): Part[] {
  const fur = '#6f5a48';
  const dark = '#33281f';
  const pale = '#d8c6a6';
  const { middle, dial } = TAIL_CLOCK;
  const face = { turn: [Math.PI / 2, 0, 0] as Vec3 };
  const top = o.height - 0.12;
  return [
    ball(fur, [0, middle, 0], 0.125, { scale: [1, 1.04, 0.42] }),
    ball(fur, [0, top, 0.006], 0.092, { scale: [1.14, 0.9, 0.5] }),
    ...[-1, 1].flatMap((s) => [
      ball(dark, [s * 0.074, top + 0.075, 0], 0.033, { scale: [1, 1, 0.5] }),
      ball(pale, [s * 0.073, top + 0.071, 0.01], 0.019, { scale: [1, 1, 0.5] }),
      ball(dark, [s * 0.039, top + 0.004, 0.036], 0.034, {
        scale: [1.15, 0.72, 0.4],
        turn: [0, 0, s * 0.4],
      }),
      ball('#f6e9c6', [s * 0.037, top + 0.006, 0.047], 0.0145, GLOSS),
      ball('#17130f', [s * 0.034, top + 0.004, 0.0585], 0.0068, GLOSS),
    ]),
    ball(pale, [0, top - 0.034, 0.04], 0.03, { scale: [1.2, 0.8, 0.6] }),
    ball('#17130f', [0, top - 0.026, 0.06], 0.0105, GLOSS),
    cylinder(C.brass, [0, middle, 0.05], [dial / 2 + 0.01, dial / 2 + 0.01, 0.012], {
      ...GLOSS,
      ...face,
    }),
    cylinder('#efe4cb', [0, middle, 0.055], [dial / 2, dial / 2, 0.008], face),
    ...Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      const r = dial * 0.42;
      return box(
        dark,
        [Math.sin(a) * r, middle + Math.cos(a) * r, 0.0595],
        [0.004, i % 3 === 0 ? 0.016 : 0.009, 0.001],
        {
          turn: [0, 0, -a],
        },
      );
    }),
  ];
}

/** The tail alone, hung from its root at the origin: five rings and a dark tip. */
export const ringedTail = (): Part[] =>
  Array.from({ length: 7 }, (_, i) =>
    lathe(
      i % 2 === 0 ? '#6f5a48' : '#33281f',
      [0, -0.03 * (i + 1) - 0.004, 0],
      [
        [0.014 + 0.0024 * Math.min(i + 1, 5), 0],
        [0.017 + 0.0024 * Math.min(i, 5), 0.016],
        [0.014 + 0.0024 * Math.min(i, 5), 0.031],
      ],
      { sides: 10, scale: [1, 1, 0.55] },
    ),
  );
