/**
 * FLAT-LUXE: the finished-home layer from the founder's interior level
 * (DECISIONS, 15 December: bigger, fuller, cove-lit flats). Warm cove light,
 * downlights, paired sconces, woven pendants, one statement light; marble and
 * terrazzo floors, fluted joinery, thin brass, relief art in sets; dressing,
 * study, library, dining and terrace furniture. The level is the reference's,
 * the forms are ours. Soft pieces (sofas, armchairs, palms) are sourced, in
 * `flat-sourced.ts`.
 */

import { bottle } from './forms.ts';
import { hungCloth } from './flat-closeups.ts';
import {
  cushion,
  filleted,
  lathe,
  panel,
  place,
  puck,
  recomputeNormals,
  slab,
  sweep,
  type Part,
  type Vec3,
} from '../mesh.ts';
import { fronts, recipe, REG } from './recipe.ts';
import { prism, sheet } from './shapes.ts';
import type { KitRecipe } from './types.ts';

const luxe =
  (register: readonly [string, string], tags: readonly string[]) =>
  (
    name: string,
    title: string,
    kind: KitRecipe['kind'],
    mount: KitRecipe['mount'],
    use: string,
    build: () => Part[],
  ): KitRecipe =>
    recipe('flat', `kit/luxe/${name}`, title, register, kind, mount, ['luxe', ...tags], use, build);

const light = luxe(REG.light, ['living', 'kitchen', 'bedroom', 'hall']);
const surface = luxe(REG.decor, ['living', 'hall', 'kitchen']);
const living = luxe(REG.living, ['living']);
const dressing = luxe(REG.bedroom, ['bedroom', 'dressing']);
const study = luxe(REG.work, ['study', 'living']);
const terrace = luxe(REG.hall, ['balcony', 'terrace']);

/** A closed circle path in the xz plane at height y. */
function circle(radius: number, y: number, steps = 48): Vec3[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return [Math.cos(a) * radius, y, Math.sin(a) * radius] as Vec3;
  });
}

const SPINES = [
  'ink-blue',
  'cream',
  'terracotta',
  'deep-sage',
  'oatmeal',
  'charcoal',
  'ochre',
  'sand',
];

/** A lean row of books for long shelves: chamfered blocks, so a full wall stays inside its budget. */
function shelfBooks(width: number, height: number, depth: number, seed: number, at: Vec3): Part[] {
  const out: Part[] = [];
  let x = -width / 2;
  for (let i = 0; x < width / 2 - 0.04; i += 1) {
    const n = (seed * 7 + i * 13) % 17;
    const t = 0.02 + (n % 5) * 0.007;
    const h = height * (0.78 + ((n * 3) % 7) * 0.035);
    const colour = SPINES[(seed + i * 5) % SPINES.length] ?? 'cream';
    // Every seventh gap leans a book over, the way a lived-in shelf looks.
    const lean = n % 7 === 0 ? 8 : 0;
    const [hw, hd] = [t / 2, (depth * (0.85 + (n % 3) * 0.05)) / 2];
    const outline: [number, number][] = [
      [hw, hd],
      [-hw, hd],
      [-hw, -hd],
      [hw, -hd],
    ];
    out.push(
      place(
        prism(outline, h, `p:${colour}`, 0.0012),
        [at[0] + x + t / 2, at[1], at[2]],
        [0, 0, lean],
      ),
    );
    x += t + 0.0015 + (lean ? 0.012 : 0);
  }
  return out;
}

/* Lighting */

/**
 * A dropped-ceiling edge with a warm LED cove, `length` metres along x. The
 * fascia faces +z into the room; the light washes up over the lip onto the
 * ceiling. The top is the ceiling line, so it mounts on the ceiling.
 */
const COVE = { drop: 0.16, soffit: 0.34, lip: 0.06 };

/** One run of cove from x0 to x1: fascia at z = 0, the trough behind it, the LED strip in the trough. */
function coveRun(x0: number, x1: number, lipTo = x1): Part[] {
  const { drop, soffit, lip } = COVE;
  const length = x1 - x0;
  const mid = (x0 + x1) / 2;
  return [
    place(slab([length, drop, 0.014], 0.003, 'p:warm-white', 1), [mid, -drop / 2, 0]),
    place(slab([length, 0.014, soffit], 0.003, 'p:warm-white', 1), [mid, -drop, -soffit / 2]),
    place(slab([lipTo - x0, lip, 0.012], 0.003, 'p:warm-white', 1), [
      (x0 + lipTo) / 2,
      -drop + lip / 2,
      -soffit,
    ]),
    place(slab([lipTo - x0 - 0.01, 0.008, 0.012], 0.002, 'p:led-warm', 1), [
      (x0 + lipTo) / 2,
      -drop + 0.012,
      -soffit + 0.03,
    ]),
  ];
}

const coveEdge = (length: number): Part[] => coveRun(-length / 2, length / 2);

const cove1 = light(
  'cove-1m',
  'Cove ceiling edge with warm LED, 1 m',
  'prop',
  'ceiling',
  'Round a dropped ceiling: lay pieces end to end',
  () => coveEdge(1),
);
const cove2 = light(
  'cove-2m',
  'Cove ceiling edge with warm LED, 2 m',
  'prop',
  'ceiling',
  'Round a dropped ceiling: lay pieces end to end',
  () => coveEdge(2),
);
const coveCorner = light(
  'cove-corner',
  'Cove ceiling corner, 0.5 m each way',
  'prop',
  'ceiling',
  'The outside corner of a dropped ceiling',
  // Two runs meeting at the outside corner (the origin): the second is the first mirrored
  // across the diagonal, so its fascia faces +x; both trough lips stop where they meet.
  () => [
    ...coveRun(-0.5, 0, -COVE.soffit),
    ...coveRun(-0.5, 0, -COVE.soffit).map((part) =>
      place(part, [0, 0, 0], [0, -90, 0], [1, 1, -1]),
    ),
  ],
);

// Flush with the ceiling: a white trim, a brushed reflector ring and the lit lens, seen from below.
const downlight = light(
  'downlight',
  'Recessed downlight',
  'prop-small',
  'ceiling',
  'In rows across a dropped ceiling, about 1.2 m apart',
  () => [
    place(puck(0.052, 0.008, 0.003, 'p:warm-white', 20), [0, 0.002, 0]),
    place(puck(0.044, 0.002, 0.0008, 'p:brushed-steel', 20), [0, 0.0012, 0]),
    puck(0.034, 0.002, 0.0008, 'p:warm-light', 16),
  ],
);

function sconce(at: Vec3): Part[] {
  return [
    place(puck(0.045, 0.012, 0.004, 'p:brass', 28), [0, 0, 0.006], [90, 0, 0]),
    sweep(
      filleted(
        [
          [0, 0, 0.012],
          [0, 0, 0.09],
          [0, 0.04, 0.12],
        ],
        0.03,
        4,
      ),
      0.007,
      'p:brass',
      10,
    ),
    place(
      lathe(
        [
          [0, 0],
          [0.026, 0],
          [0.026, 0.004],
          [0.03, 0.008],
          [0, 0.008],
        ],
        24,
        'p:brass',
      ),
      [0, 0.04, 0.12],
    ),
    place(
      lathe(
        [
          [0.03, 0],
          [0.034, 0.01],
          [0.036, 0.12],
          [0.03, 0.13],
          [0, 0.13],
        ],
        28,
        'p:warm-light',
      ),
      [0, 0.048, 0.12],
    ),
  ].map((part) => place(part, at));
}

const sconces = light(
  'sconce-pair',
  'Wall sconces, brass and opal glass, a pair',
  'prop-small',
  'wall',
  'Either side of art, a bed or a mirror, at about 1.7 m',
  () => [...sconce([-0.32, 0.1, 0]), ...sconce([0.32, 0.1, 0])],
);

/**
 * A woven rattan shade: meridians and rings following `radius(t)` from the
 * top (t = 0) to the rim (t = 1), over `height`, so it reads as cane work.
 */
function wovenShade(radius: (t: number) => number, height: number, weave: number): Part[] {
  const out: Part[] = [];
  const meridians = weave;
  for (let m = 0; m < meridians; m += 1) {
    const a = (m / meridians) * Math.PI * 2;
    const path: Vec3[] = Array.from({ length: 11 }, (_, k) => {
      const t = k / 10;
      const r = radius(t) + 0.002 * Math.sin(k * 3 + m);
      return [Math.cos(a) * r, -t * height, Math.sin(a) * r];
    });
    out.push(sweep(path, 0.003, 'p:wood-light', 3, false));
  }
  const rings = Math.round(weave / 3);
  for (let k = 1; k <= rings; k += 1) {
    const t = k / rings;
    out.push(sweep(circle(radius(t) + 0.002, -t * height, 24), 0.0024, 'p:wood-light', 3, false));
  }
  out.push(sweep(circle(radius(1), -height, 32), 0.006, 'p:wood-dark', 4, false));
  out.push(sweep(circle(radius(0) + 0.004, 0, 16), 0.006, 'p:wood-dark', 4, false));
  // The bulb inside and the cord above.
  out.push(
    place(
      lathe(
        [
          [0, 0],
          [0.03, 0.01],
          [0.034, 0.05],
          [0.02, 0.08],
          [0, 0.085],
        ],
        16,
        'p:warm-light',
      ),
      [0, -height * 0.55, 0],
    ),
  );
  return out;
}

const SHADES: Record<string, { radius: (t: number) => number; height: number; title: string }> = {
  dome: { radius: (t) => 0.03 + 0.2 * Math.sin((t * Math.PI) / 2), height: 0.2, title: 'dome' },
  bell: { radius: (t) => 0.035 + 0.17 * t ** 1.8, height: 0.3, title: 'bell' },
  drum: { radius: (t) => 0.04 + 0.15 * Math.min(1, t * 6), height: 0.24, title: 'drum' },
};

function pendant(shape: keyof typeof SHADES, drop: number, at: Vec3, weave = 20): Part[] {
  const shade = SHADES[shape] ?? { radius: () => 0.1, height: 0.2, title: '' };
  return [
    place(
      lathe(
        [
          [0, 0],
          [0.05, 0],
          [0.05, 0.02],
          [0, 0.03],
        ],
        20,
        'p:brass',
      ),
      [0, -0.03, 0],
    ),
    sweep(
      [
        [0, -0.03, 0],
        [0, -drop, 0],
      ],
      0.0025,
      'p:matte-black',
      6,
    ),
    ...wovenShade(shade.radius, shade.height, weave).map((part) => place(part, [0, -drop, 0])),
  ].map((part) => place(part, at));
}

const pendants = (['dome', 'bell', 'drum'] as const).map((shape) =>
  light(
    `pendant-rattan-${shape}`,
    `Woven rattan pendant, ${shape}`,
    'furniture',
    'ceiling',
    'Over a table or a reading corner; hang them in clusters',
    () => pendant(shape, 0.6, [0, 0, 0]),
  ),
);

const pendantCluster = light(
  'pendant-rattan-cluster',
  'Cluster of three rattan pendants',
  'furniture',
  'ceiling',
  'The statement over the dining table or the lounge',
  () => [
    ...pendant('dome', 0.55, [-0.35, 0, 0], 12),
    ...pendant('bell', 0.85, [0.05, 0, 0.18], 12),
    ...pendant('drum', 0.7, [0.38, 0, -0.12], 12),
  ],
);

const chandelier = light(
  'chandelier-ring',
  'Brass ring chandelier with crystal drops',
  'furniture',
  'ceiling',
  'One statement light per home: the foyer or the dining room',
  () => {
    const out: Part[] = [
      place(
        lathe(
          [
            [0, 0],
            [0.08, 0],
            [0.08, 0.025],
            [0, 0.04],
          ],
          28,
          'p:brass',
        ),
        [0, -0.04, 0],
      ),
    ];
    const rings: [number, number][] = [
      [0.55, -0.62],
      [0.36, -0.5],
    ];
    for (const [r, y] of rings) {
      out.push(sweep(circle(r, y, 48), 0.014, 'p:brass', 8, false));
      out.push(sweep(circle(r - 0.005, y - 0.016, 48), 0.006, 'p:warm-light', 4, false));
      for (let i = 0; i < 3; i += 1) {
        const a = (i / 3) * Math.PI * 2 + r;
        out.push(
          sweep(
            [
              [0, -0.04, 0],
              [Math.cos(a) * r, y, Math.sin(a) * r],
            ],
            0.0025,
            'p:brass',
            6,
          ),
        );
      }
      const drops = Math.round(r * 44);
      for (let i = 0; i < drops; i += 1) {
        const a = (i / drops) * Math.PI * 2;
        const hang = 0.05 + (i % 3) * 0.025;
        out.push(
          sweep(
            [
              [Math.cos(a) * r, y - 0.012, Math.sin(a) * r],
              [Math.cos(a) * r, y - hang, Math.sin(a) * r],
            ],
            0.001,
            'p:chrome',
            4,
          ),
        );
        out.push(
          place(
            lathe(
              [
                [0, 0],
                [0.008, 0.012],
                [0.006, 0.03],
                [0, 0.034],
              ],
              6,
              'glass',
              { sharp: [1, 2] },
            ),
            [Math.cos(a) * r, y - hang - 0.034, Math.sin(a) * r],
          ),
        );
      }
    }
    return out;
  },
);

const bankersLamp = light(
  'bankers-lamp',
  "Banker's desk lamp, brass and green glass",
  'prop-small',
  'surface',
  'On the study desk',
  () => {
    const shadeLength = 0.3;
    return [
      lathe(
        [
          [0, 0],
          [0.09, 0],
          [0.095, 0.006],
          [0.09, 0.022],
          [0.05, 0.03],
          [0.016, 0.034],
          [0, 0.034],
        ],
        32,
        'p:brass',
      ),
      sweep(
        filleted(
          [
            [0, 0.03, 0],
            [0, 0.3, 0],
            [0, 0.34, 0.03],
          ],
          0.04,
          5,
        ),
        0.009,
        'p:brass',
        12,
      ),
      sheet(
        (u, v) => {
          const a = u * Math.PI;
          return [(v - 0.5) * shadeLength, 0.37 + Math.sin(a) * 0.065, 0.03 + Math.cos(a) * 0.075];
        },
        16,
        4,
        0.003,
        'p:deep-sage',
        [0.3, 0.2],
      ),
      ...[-1, 1].map((s) =>
        sheet(
          (u, v) => [
            s * shadeLength * 0.5,
            0.37 + Math.sin(u * Math.PI) * 0.065 * v,
            0.03 + Math.cos(u * Math.PI) * 0.075 * v,
          ],
          12,
          2,
          0.003,
          'p:deep-sage',
        ),
      ),
      sweep(
        [
          [-shadeLength / 2 + 0.01, 0.372, 0.03],
          [shadeLength / 2 - 0.01, 0.372, 0.03],
        ],
        0.012,
        'p:warm-light',
        10,
      ),
      sweep(
        [
          [0.06, 0.37, 0.03],
          [0.06, 0.25, 0.04],
        ],
        0.0012,
        'p:brass',
        4,
      ),
      place(
        lathe(
          [
            [0, 0],
            [0.005, 0.004],
            [0.004, 0.016],
            [0, 0.02],
          ],
          10,
          'p:brass',
        ),
        [0.06, 0.23, 0.04],
      ),
    ];
  },
);

/* Surfaces */

/** A floor module of large-format tiles: `count` x `count` tiles of `size` metres on a grout bed. */
/**
 * A tile's polished top with its own patch of the stone: each tile takes a
 * different offset and quarter turn of the texture, as laid stone does.
 */
function stoneTop(size: number, material: string, seed: number): Part {
  const top = panel(size, size, material, [0, 0, size, size], 'y');
  const [ou, ov] = [(seed * 0.37) % 1.5, (seed * 0.61) % 1.5];
  const uv = top.uv ?? [];
  const turned = Array.from({ length: 4 }, (_, k) => {
    const from = (k + seed) % 4;
    return [(uv[from * 2] ?? 0) + ou, (uv[from * 2 + 1] ?? 0) + ov];
  }).flat();
  return { ...top, uv: turned };
}

function tiledFloor(material: string, size: number, count: number, veined = false): Part[] {
  const out: Part[] = [
    place(slab([size * count, 0.006, size * count], 0.001, 'p:stone', 1), [0, 0.003, 0]),
  ];
  const gap = 0.003;
  for (let i = 0; i < count; i += 1) {
    for (let j = 0; j < count; j += 1) {
      out.push(
        place(slab([size - gap, 0.012, size - gap], 0.0015, material, 1), [
          (i - (count - 1) / 2) * size,
          0.008,
          (j - (count - 1) / 2) * size,
        ]),
      );
      if (veined)
        out.push(
          place(stoneTop(size - gap - 0.003, material, i * count + j + 1), [
            (i - (count - 1) / 2) * size,
            0.0141,
            (j - (count - 1) / 2) * size,
          ]),
        );
    }
  }
  return out;
}

const floorMarble = surface(
  'floor-marble-tiles',
  'Marble floor, 80 cm tiles, 2.4 m module',
  'furniture',
  'floor',
  'Shared areas: lay modules side by side',
  () => tiledFloor('s:marble-veined', 0.8, 3, true),
);
const floorTerrazzo = surface(
  'floor-terrazzo-tiles',
  'Terrazzo floor, 60 cm tiles, 2.4 m module',
  'furniture',
  'floor',
  'Kitchen, hall and bathroom floors',
  () => tiledFloor('s:terrazzo', 0.6, 4),
);

/**
 * A fluted panel: reeds on a backing board. With `groove`, the reeds stand a
 * little apart over a darker strip, the occlusion a pale panel needs to read
 * under flat light.
 */
function fluted(
  width: number,
  height: number,
  material: string,
  flute = 0.04,
  groove?: string,
): Part[] {
  const out: Part[] = [
    place(slab([width, height, 0.012], 0.002, material, 1, 'y'), [0, height / 2, 0.006]),
  ];
  const count = Math.round(width / flute);
  const pitch = width / count;
  const reed = groove === undefined ? 0.9 : 0.8;
  // Each reed a rounded bar: the half-round rib that catches the cove light.
  for (let i = 0; i < count; i += 1) {
    const x = -width / 2 + pitch / 2 + i * pitch;
    if (groove !== undefined && i > 0)
      out.push(
        place(slab([pitch * 0.24, height - 0.004, 0.002], 0.0005, groove, 1), [
          x - pitch / 2,
          height / 2,
          0.0125,
        ]),
      );
    out.push(
      place(slab([pitch * reed, height - 0.004, pitch * 0.5], pitch * 0.22, material, 1, 'y'), [
        x,
        height / 2,
        0.012,
      ]),
    );
  }
  return out;
}

const flutedOak = surface(
  'fluted-panel-oak',
  'Fluted wall panel, oak, 0.6 x 2.4 m',
  'furniture',
  'wall',
  'Feature walls and joinery fronts, side by side',
  () => fluted(0.6, 2.4, 's:oak'),
);
const flutedWhite = surface(
  'fluted-panel-white',
  'Fluted wall panel, warm white, 0.6 x 2.4 m',
  'furniture',
  'wall',
  'Feature walls and the buffet front, side by side',
  () => fluted(0.6, 2.4, 'p:warm-white', 0.04, 'p:greige'),
);

const brassTrim = surface(
  'trim-brass',
  'Brass trim profile, 2 m',
  'prop-small',
  'wall',
  'Along joinery edges, skirting and panel joints',
  () => [
    sweep(
      [
        [-1, 0, 0],
        [1, 0, 0],
      ],
      [
        [-0.006, 0],
        [0.006, 0],
        [0.006, 0.0025],
        [0.002, 0.0025],
        [0.002, 0.02],
        [-0.006, 0.02],
      ],
      'p:brass',
      6,
    ),
  ],
);

/** A relief art panel: raised plaster shapes on a plaster ground, in a thin brass frame. */
function relief(shapes: Part[]): Part[] {
  const [w, h] = [0.6, 0.85];
  return [
    place(slab([w, h, 0.03], 0.004, 'p:sand', 2), [0, h / 2, 0.015]),
    ...[-1, 1].map((s) =>
      place(slab([0.008, h + 0.016, 0.036], 0.002, 'p:brass', 1), [
        s * (w / 2 + 0.004),
        h / 2,
        0.018,
      ]),
    ),
    ...[0, h].map((y) =>
      place(slab([w + 0.016, 0.008, 0.036], 0.002, 'p:brass', 1), [0, y, 0.018]),
    ),
    ...shapes.map((part) => place(part, [0, 0, 0.03])),
  ];
}

const reliefArches = (): Part[] =>
  relief(
    [0.08, 0.13, 0.18, 0.23].map((r) => {
      const path: Vec3[] = Array.from({ length: 25 }, (_, i) => {
        const a = (i / 24) * Math.PI;
        return [Math.cos(a) * r, 0.22 + Math.sin(a) * r, 0];
      });
      return sweep(
        [[r, 0.12, 0], ...path, [-r, 0.12, 0]],
        [
          [-0.012, -0.003],
          [0.012, -0.003],
          [0.012, 0.012],
          [-0.012, 0.012],
        ],
        'p:warm-white',
        4,
      );
    }),
  );
const reliefCircles = (): Part[] =>
  relief([
    place(
      lathe(
        [
          [0.16, 0],
          [0.2, 0],
          [0.2, 0.012],
          [0.16, 0.012],
          [0.16, 0],
        ],
        48,
        'p:warm-white',
      ),
      [0, 0.5, 0],
      [90, 0, 0],
    ),
    place(
      lathe(
        [
          [0, 0],
          [0.09, 0],
          [0.09, 0.02],
          [0, 0.02],
        ],
        40,
        'p:warm-white',
      ),
      [0.08, 0.32, 0],
      [90, 0, 0],
    ),
    place(
      lathe(
        [
          [0, 0],
          [0.04, 0],
          [0.04, 0.03],
          [0, 0.03],
        ],
        28,
        'p:brass',
      ),
      [-0.14, 0.66, 0],
      [90, 0, 0],
    ),
  ]);
const reliefWaves = (): Part[] =>
  relief(
    [0, 1, 2, 3, 4].map((k) => {
      const path: Vec3[] = Array.from({ length: 30 }, (_, i) => {
        const x = -0.26 + (i / 29) * 0.52;
        return [x, 0.18 + k * 0.12 + Math.sin(x * 14 + k) * 0.03, 0];
      });
      return sweep(
        path,
        [
          [-0.008, 0],
          [0.008, 0],
          [0.008, 0.01],
          [-0.008, 0.01],
        ],
        'p:warm-white',
        4,
      );
    }),
  );

const reliefSet = surface(
  'relief-set',
  'Relief art panels: arches, circles, waves',
  'furniture',
  'wall',
  'A set of three on a lounge or foyer wall, 5 cm apart',
  () => [
    ...reliefArches().map((part) => place(part, [-0.65, 0, 0])),
    ...reliefCircles(),
    ...reliefWaves().map((part) => place(part, [0.65, 0, 0])),
  ],
);
const reliefPair = surface(
  'relief-pair',
  'Relief art panels: arches and circles',
  'furniture',
  'wall',
  'A pair above the sofa or the buffet',
  () => [
    ...reliefArches().map((part) => place(part, [-0.33, 0, 0])),
    ...reliefCircles().map((part) => place(part, [0.33, 0, 0])),
  ],
);

/* Dressing room */

const dressingIsland = dressing(
  'dressing-island',
  'Dressing island, glass top, eight drawers',
  'furniture',
  'floor',
  'In the middle of a dressing nook',
  () => {
    const [w, h, d] = [1.4, 0.9, 0.6];
    const tray = 0.07;
    const wall = 0.03;
    const out: Part[] = [
      // The carcass stops short of the top: a shallow display tray sits in the frame above it.
      place(slab([w, h - 0.06 - tray, d], 0.006, 'p:warm-white', 2), [
        0,
        0.06 + (h - 0.06 - tray) / 2,
        0,
      ]),
      place(slab([w - 0.04, 0.06, d - 0.04], 0.004, 'p:brass', 1), [0, 0.03, 0]),
      ...[-1, 1].map((s) =>
        place(slab([w, tray, wall], 0.004, 'p:warm-white', 2), [
          0,
          h - tray / 2,
          s * (d / 2 - wall / 2),
        ]),
      ),
      ...[-1, 1].map((s) =>
        place(slab([wall, tray, d - 2 * wall], 0.004, 'p:warm-white', 2), [
          s * (w / 2 - wall / 2),
          h - tray / 2,
          0,
        ]),
      ),
    ];
    for (const z of [1, -1]) {
      for (let row = 0; row < 2; row += 1) {
        const y = 0.06 + 0.15 + row * 0.3;
        out.push(
          ...fronts(w - 0.02, 0.28, 2, y, d / 2, 'p:warm-white', 'x').map((part) =>
            z < 0 ? place(part, [0, 0, 0], [0, 180, 0]) : part,
          ),
        );
        for (const x of [-w / 4, w / 4])
          out.push(
            place(slab([0.16, 0.012, 0.012], 0.004, 'p:brass', 1), [
              x,
              y + 0.09,
              z * (d / 2 + 0.024),
            ]),
          );
      }
    }
    // Under one clean pane: velvet trays in six compartments, with rings and a watch laid out.
    const floor = h - tray + 0.012;
    out.push(
      place(slab([w - 2 * wall, 0.012, d - 2 * wall], 0.002, 's:velvet:ink-blue', 1), [
        0,
        floor - 0.006,
        0,
      ]),
    );
    for (const x of [-(w - 2 * wall) / 6, (w - 2 * wall) / 6])
      out.push(
        place(slab([0.008, 0.04, d - 2 * wall], 0.002, 'p:warm-white', 1), [
          x * 2,
          floor + 0.02,
          0,
        ]),
      );
    out.push(
      place(slab([w - 2 * wall, 0.04, 0.008], 0.002, 'p:warm-white', 1), [0, floor + 0.02, 0]),
    );
    for (let i = 0; i < 5; i += 1)
      out.push(
        place(
          lathe(
            [
              [0.008, 0],
              [0.011, 0.002],
              [0.008, 0.004],
              [0.006, 0.002],
              [0.008, 0],
            ],
            16,
            'p:gold',
          ),
          [-0.46 + (i % 3) * 0.06, floor + 0.009, i < 3 ? 0.12 : -0.12],
          [90, i * 25, 0],
        ),
      );
    out.push(place(puck(0.02, 0.008, 0.002, 'p:brass', 20), [0.02, floor, 0.12]));
    out.push(
      place(slab([0.016, 0.003, 0.15], 0.001, 'p:charcoal', 1), [0.02, floor + 0.0015, 0.12]),
    );
    out.push(
      ...bottle(0.02, 0.05, 'glass', 'p:gold', { neck: 0.008, sides: 14 }).map((part) =>
        place(part, [0.44, floor, -0.1]),
      ),
    );
    out.push(
      place(slab([w - 2 * wall + 0.01, 0.008, d - 2 * wall + 0.01], 0.001, 'glass', 1), [
        0,
        h - 0.004,
        0,
      ]),
    );
    return out;
  },
);

/** A wooden hanger with a garment on it, built along x and turned to face along the rail. */
function hangerWith(colour: string, length: number): Part[] {
  const shoulder: Vec3[] = [
    [-0.2, -0.03, 0],
    [-0.08, 0, 0],
    [0.08, 0, 0],
    [0.2, -0.03, 0],
  ];
  return [
    sweep(
      filleted(
        [
          [0, 0, 0],
          [0, 0.05, 0],
          [0.025, 0.07, 0],
          [0.04, 0.05, 0],
        ],
        0.012,
        3,
      ),
      0.002,
      'p:brass',
      5,
    ),
    sweep(filleted(shoulder, 0.06, 4), 0.007, 'p:wood-light', 8),
    hungCloth(0.42, length, length * 0.96, 2, colour, [0, -0.012, 0]),
  ];
}

const clothesRail = dressing(
  'clothes-rail',
  'Brass clothes rail with hangers',
  'furniture',
  'floor',
  'Along the dressing-nook wall',
  () => {
    const out: Part[] = [];
    for (const s of [-1, 1]) {
      out.push(
        sweep(
          [
            [s * 0.6, 0, 0],
            [s * 0.6, 1.68, 0],
          ],
          0.012,
          'p:brass',
          12,
        ),
      );
      out.push(
        sweep(
          [
            [s * 0.6, 0.02, -0.25],
            [s * 0.6, 0.02, 0.25],
          ],
          0.012,
          'p:brass',
          12,
        ),
      );
    }
    out.push(
      sweep(
        [
          [-0.6, 1.68, 0],
          [0.6, 1.68, 0],
        ],
        0.012,
        'p:brass',
        12,
      ),
    );
    const garments: [string, number][] = [
      ['s:linen:ink-blue', 0.9],
      ['s:linen:cream', 0.75],
      ['s:linen:cream', 0.6],
      ['s:linen:ink-blue', 1.0],
      ['s:linen:cream', 0.8],
      ['s:linen:ink-blue', 0.65],
    ];
    garments.forEach(([colour, length], i) => {
      out.push(
        ...hangerWith(colour, length).map((part) =>
          place(part, [-0.45 + i * 0.18, 1.62, 0], [0, 90, 0]),
        ),
      );
    });
    return out;
  },
);

const bagShelf = dressing(
  'bag-shelf',
  'Bag shelf, lit, with handbags',
  'furniture',
  'wall',
  'The dressing-nook wall beside the rail',
  () => {
    const [w, h, d] = [0.9, 2.0, 0.38];
    const out: Part[] = [
      place(slab([w, h, 0.012], 0.002, 'p:cream', 1), [0, h / 2, -d / 2 + 0.006]),
      ...[-1, 1].map((s) =>
        place(slab([0.022, h, d], 0.004, 'p:warm-white', 2), [s * (w / 2 - 0.011), h / 2, 0]),
      ),
    ];
    const shelves = [0.06, 0.48, 0.9, 1.32, 1.74, 1.98];
    shelves.forEach((y) => {
      out.push(place(slab([w - 0.044, 0.024, d], 0.004, 'p:warm-white', 1), [0, y, 0]));
      out.push(
        place(slab([w - 0.044, 0.004, 0.012], 0.001, 'p:brass', 1), [0, y - 0.012, d / 2 - 0.006]),
      );
      out.push(
        place(slab([w - 0.08, 0.004, 0.01], 0.001, 'p:led-warm', 1), [0, y - 0.016, d / 2 - 0.04]),
      );
    });
    const bag = (x: number, y: number, size: Vec3, colour: string): Part[] => [
      place(slab(size, Math.min(size[1], size[2]) * 0.18, `s:leather:${colour}`, 2), [
        x,
        y + size[1] / 2,
        0,
      ]),
      sweep(
        filleted(
          [
            [x - size[0] * 0.3, y + size[1], 0],
            [x - size[0] * 0.3, y + size[1] + 0.08, 0],
            [x + size[0] * 0.3, y + size[1] + 0.08, 0],
            [x + size[0] * 0.3, y + size[1], 0],
          ],
          0.04,
          4,
        ),
        0.006,
        `s:leather:${colour}`,
        8,
      ),
      place(slab([0.03, 0.012, 0.006], 0.002, 'p:gold', 1), [
        x,
        y + size[1] * 0.72,
        size[2] / 2 + 0.002,
      ]),
    ];
    out.push(
      ...bag(-0.2, 0.072, [0.3, 0.22, 0.14], 'terracotta'),
      ...bag(0.2, 0.072, [0.26, 0.2, 0.12], 'charcoal'),
    );
    out.push(
      ...bag(-0.18, 0.492, [0.24, 0.18, 0.1], 'terracotta'),
      ...bag(0.18, 0.492, [0.3, 0.24, 0.14], 'charcoal'),
    );
    out.push(...bag(0, 0.912, [0.34, 0.24, 0.16], 'charcoal'));
    out.push(
      ...bag(-0.2, 1.332, [0.22, 0.16, 0.1], 'charcoal'),
      ...bag(0.2, 1.332, [0.24, 0.18, 0.1], 'terracotta'),
    );
    return out;
  },
);

const vanityDesk = dressing(
  'vanity-desk',
  'Vanity desk with a lit mirror',
  'furniture',
  'floor',
  'In the dressing nook or the bedroom, with an armchair',
  () => {
    const [w, h, d] = [1.2, 0.76, 0.48];
    const out: Part[] = [
      place(slab([w, 0.03, d], 0.006, 'p:warm-white', 2), [0, h - 0.015, 0]),
      ...[-1, 1].flatMap((s) => [
        place(slab([0.38, h - 0.08, d - 0.02], 0.005, 'p:warm-white', 2), [
          s * (w / 2 - 0.19),
          0.05 + (h - 0.08) / 2,
          0,
        ]),
        ...[0, 1, 2].map((i) =>
          place(slab([0.12, 0.01, 0.01], 0.003, 'p:brass', 1), [
            s * (w / 2 - 0.19),
            0.17 + i * 0.21,
            d / 2 + 0.006,
          ]),
        ),
      ]),
      ...[-1, 1].flatMap((s) =>
        [0, 1, 2].map((i) =>
          place(slab([0.36, 0.2, 0.016], 0.003, 'p:warm-white', 1), [
            s * (w / 2 - 0.19),
            0.15 + i * 0.21,
            d / 2 - 0.006,
          ]),
        ),
      ),
      place(slab([w - 0.02, 0.012, d], 0.003, 'p:brass', 1), [0, 0.04, 0]),
    ];
    // A tall mirror with a ring of warm bulbs.
    const [mw, mh] = [0.7, 0.9];
    out.push(
      place(slab([mw + 0.04, mh + 0.04, 0.03], 0.006, 'p:warm-white', 2), [
        0,
        h + mh / 2 + 0.04,
        -d / 2 + 0.03,
      ]),
    );
    out.push(place(panel(mw, mh, 'p:mirror'), [0, h + mh / 2 + 0.04, -d / 2 + 0.046]));
    for (let i = 0; i < 6; i += 1)
      for (const s of [-1, 1])
        out.push(
          place(
            lathe(
              [
                [0, 0],
                [0.016, 0.006],
                [0.018, 0.02],
                [0, 0.034],
              ],
              12,
              'p:warm-light',
            ),
            [s * (mw / 2 + 0.02), h + 0.12 + i * 0.15, -d / 2 + 0.05],
            [90, 0, 0],
          ),
        );
    out.push(
      ...bottle(0.025, 0.11, 'p:clay', 'p:gold', { neck: 0.01 }).map((part) =>
        place(part, [0.3, h, 0.05]),
      ),
    );
    out.push(
      ...bottle(0.02, 0.09, 'p:soft-blue', 'p:warm-white', { neck: 0.008 }).map((part) =>
        place(part, [0.36, h, 0.0]),
      ),
    );
    out.push(
      place(
        lathe(
          [
            [0, 0],
            [0.1, 0],
            [0.1, 0.012],
            [0.095, 0.014],
            [0, 0.006],
          ],
          28,
          'p:brass',
        ),
        [-0.3, h, 0.04],
      ),
    );
    return out;
  },
);

/* Study and library */

const libraryWall = study(
  'library-wall',
  'Library wall with a ladder, 2.4 m',
  // A full-height built-in, placed like a wall piece: the building budget.
  'building',
  'wall',
  'The study corner or the lounge: full height, full of books',
  () => {
    const [w, h, d] = [2.4, 2.6, 0.38];
    const out: Part[] = [
      place(slab([w, h, 0.016], 0.002, 'p:cream', 1), [0, h / 2, -d / 2 + 0.008]),
      ...[0, 1, 2, 3].map((i) =>
        place(slab([0.03, h, d], 0.005, 'p:warm-white', 2), [
          -w / 2 + 0.015 + i * ((w - 0.03) / 3),
          h / 2,
          0,
        ]),
      ),
      place(slab([w, 0.06, d + 0.02], 0.006, 'p:warm-white', 2), [0, h - 0.03, 0.01]),
    ];
    // Cupboards below, shelves of books above.
    out.push(place(slab([w, 0.7, d], 0.006, 'p:warm-white', 2), [0, 0.35, 0]));
    for (let bay = 0; bay < 3; bay += 1) {
      const x = -w / 2 + 0.03 + (bay + 0.5) * ((w - 0.06) / 3);
      const bw = (w - 0.06) / 3 - 0.03;
      out.push(
        ...fronts(bw, 0.62, 2, 0.35, d / 2, 's:walnut', 'y').map((part) => place(part, [x, 0, 0])),
      );
      for (let shelf = 0; shelf < 5; shelf += 1) {
        const y = 0.72 + shelf * 0.36;
        out.push(place(slab([bw, 0.024, d - 0.02], 0.004, 'p:warm-white', 1), [x, y, 0]));
        if (shelf < 4)
          out.push(
            ...shelfBooks(bw - 0.04, 0.22 + (shelf % 2) * 0.04, 0.2, bay * 5 + shelf, [
              x,
              y + 0.012,
              0.02,
            ]),
          );
      }
    }
    // The brass rail and the ladder leaning on it.
    out.push(
      sweep(
        [
          [-w / 2, h - 0.12, d / 2 + 0.06],
          [w / 2, h - 0.12, d / 2 + 0.06],
        ],
        0.012,
        'p:brass',
        12,
      ),
    );
    const ladder: Part[] = [];
    for (const s of [-1, 1])
      ladder.push(place(slab([0.04, 2.6, 0.03], 0.008, 's:walnut', 2, 'y'), [s * 0.2, 1.3, 0]));
    for (let i = 0; i < 8; i += 1)
      ladder.push(
        place(
          sweep(
            [
              [-0.2, 0, 0],
              [0.2, 0, 0],
            ],
            0.012,
            'p:brass',
            10,
          ),
          [0, 0.25 + i * 0.3, 0],
        ),
      );
    out.push(...ladder.map((part) => place(part, [0.6, 0, d / 2 + 0.06 + 0.45], [-12, 0, 0])));
    return out;
  },
);

const glazedCabinet = study(
  'glazed-cabinet',
  'Glazed display cabinet',
  'furniture',
  'floor',
  'Beside the library wall or in the dining room',
  () => {
    const [w, h, d] = [0.9, 2.1, 0.42];
    const out: Part[] = [
      place(slab([w, h - 0.1, 0.014], 0.002, 'p:cream', 1), [
        0,
        0.1 + (h - 0.1) / 2,
        -d / 2 + 0.007,
      ]),
      ...[-1, 1].map((s) =>
        place(slab([0.024, h - 0.08, d], 0.005, 'p:warm-white', 2), [
          s * (w / 2 - 0.012),
          0.08 + (h - 0.08) / 2,
          0,
        ]),
      ),
      place(slab([w, 0.08, d - 0.02], 0.006, 'p:warm-white', 2), [0, 0.04, 0]),
      place(slab([w + 0.03, 0.05, d + 0.02], 0.008, 'p:warm-white', 2), [0, h - 0.025, 0]),
    ];
    for (let i = 0; i < 4; i += 1) {
      const y = 0.1 + i * 0.48;
      out.push(place(slab([w - 0.05, 0.02, d - 0.03], 0.004, 'p:warm-white', 1), [0, y, 0]));
      if (i % 2 === 0) out.push(...shelfBooks(w - 0.12, 0.24, 0.2, i + 11, [0, y + 0.01, 0]));
      else
        out.push(
          place(
            lathe(
              [
                [0, 0],
                [0.06, 0],
                [0.08, 0.12],
                [0.03, 0.22],
                [0.035, 0.26],
                [0, 0.26],
              ],
              24,
              'p:sage',
            ),
            [-0.2, y + 0.01, 0],
          ),
          place(
            lathe(
              [
                [0, 0],
                [0.1, 0],
                [0.12, 0.05],
                [0, 0.04],
              ],
              24,
              'p:porcelain',
            ),
            [0.18, y + 0.01, 0],
          ),
        );
    }
    // Two glazed doors, each a white frame round a pane.
    for (const s of [-1, 1]) {
      const x = (s * w) / 4;
      const dw = w / 2 - 0.03;
      out.push(
        place(slab([dw, h - 0.14, 0.008], 0.002, 'glass', 1), [
          x,
          0.08 + (h - 0.14) / 2,
          d / 2 - 0.006,
        ]),
      );
      for (const [sx, sy, px, py] of [
        [0.04, h - 0.14, -dw / 2 + 0.02, 0.08 + (h - 0.14) / 2],
        [0.04, h - 0.14, dw / 2 - 0.02, 0.08 + (h - 0.14) / 2],
        [dw, 0.05, 0, 0.105],
        [dw, 0.05, 0, h - 0.085],
        [dw, 0.03, 0, 1.0],
      ] as const)
        out.push(place(slab([sx, sy, 0.02], 0.004, 'p:warm-white', 1), [x + px, py, d / 2]));
      out.push(
        place(
          puck(0.012, 0.02, 0.004, 'p:brass', 14),
          [x - s * (dw / 2 - 0.05), 1.05, d / 2 + 0.02],
          [90, 0, 0],
        ),
      );
    }
    return out;
  },
);

const execDesk = study(
  'executive-desk',
  'Executive desk, leather top',
  'furniture',
  'floor',
  'The study, facing the room',
  () => {
    const [w, h, d] = [1.7, 0.76, 0.8];
    const out: Part[] = [
      place(slab([w, 0.045, d], 0.008, 'p:warm-white', 2), [0, h - 0.0225, 0]),
      place(slab([w - 0.12, 0.004, d - 0.12], 0.002, 's:leather:wood-dark', 2), [0, h + 0.001, 0]),
      place(slab([w - 0.1, 0.003, 0.004], 0.001, 'p:brass', 1), [0, h + 0.002, d / 2 - 0.058]),
    ];
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - 0.25);
      out.push(
        place(slab([0.46, h - 0.065, d - 0.06], 0.006, 'p:warm-white', 2), [
          x,
          (h - 0.045) / 2 - 0.01,
          0,
        ]),
      );
      out.push(
        ...fluted(0.46, h - 0.11, 'p:warm-white', 0.04).map((part) =>
          place(part, [x, 0.02, -d / 2 + 0.03], [0, 180, 0]),
        ),
      );
      out.push(place(slab([0.46, 0.012, d - 0.05], 0.003, 'p:brass', 1), [x, 0.012, 0]));
    }
    out.push(
      place(slab([w - 1.0, 0.12, 0.02], 0.004, 'p:warm-white', 2), [0, h - 0.1, -d / 2 + 0.05]),
    );
    out.push(
      place(
        slab([0.36, 0.024, 0.26], 0.002, 's:leather:wood-dark', 2),
        [0.3, h + 0.012, 0.12],
        [0, -8, 0],
      ),
    );
    return out;
  },
);

/* Dining */

const buffet = living(
  'buffet-sideboard',
  'Buffet sideboard, fluted front, marble top',
  'furniture',
  'floor',
  'Along the dining wall, under relief art',
  () => {
    const [w, h, d] = [2.4, 0.86, 0.5];
    return [
      place(slab([w, h - 0.1, d - 0.03], 0.006, 'p:warm-white', 2), [
        0,
        0.08 + (h - 0.1) / 2,
        -0.015,
      ]),
      ...fluted(w - 0.02, h - 0.12, 's:oak', 0.05).map((part) =>
        place(part, [0, 0.09, d / 2 - 0.04]),
      ),
      place(slab([w + 0.04, 0.03, d + 0.03], 0.006, 's:marble', 2), [0, h - 0.015, 0]),
      place(slab([w + 0.04, 0.006, 0.006], 0.002, 'p:brass', 1), [0, h - 0.033, d / 2 + 0.016]),
      place(slab([w - 0.06, 0.08, d - 0.08], 0.004, 'p:brass', 1), [0, 0.04, -0.02]),
      ...[-0.6, 0.6].map((x) =>
        place(
          lathe(
            [
              [0, 0],
              [0.07, 0],
              [0.09, 0.08],
              [0.04, 0.24],
              [0.045, 0.28],
              [0, 0.28],
            ],
            24,
            'p:porcelain',
          ),
          [x, h, 0],
        ),
      ),
      place(
        lathe(
          [
            [0, 0],
            [0.22, 0],
            [0.24, 0.02],
            [0.24, 0.024],
            [0, 0.024],
          ],
          36,
          'p:brass',
        ),
        [0, h, 0],
      ),
    ];
  },
);

const accentStool = living(
  'accent-stool',
  'Accent stool, velvet seat on a brass base',
  'prop',
  'floor',
  'At the vanity, by the sofa or at the foot of a bed',
  () => [
    sweep(circle(0.2, 0.012, 48), 0.012, 'p:brass', 10, false),
    ...[0, 1, 2, 3].map((i) => {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      return sweep(
        [
          [Math.cos(a) * 0.2, 0.012, Math.sin(a) * 0.2],
          [Math.cos(a) * 0.17, 0.3, Math.sin(a) * 0.17],
        ],
        0.011,
        'p:brass',
        10,
      );
    }),
    place(
      lathe(
        [
          [0, 0],
          [0.2, 0],
          [0.215, 0.02],
          [0.22, 0.08],
          [0.2, 0.11],
          [0.12, 0.125],
          [0, 0.128],
        ],
        40,
        's:velvet:ochre',
      ),
      [0, 0.3, 0],
    ),
  ],
);

/**
 * The curved lounge sofa: four modules round an arc that hugs a coffee table.
 * Each module has its own seat and back cushion (the seams between them read
 * as a real modular sofa), on an upholstered base over a recessed dark plinth
 * that leaves a shadow gap at the floor. Boucle at its true scale.
 */
const sofaCurved = living(
  'sofa-curved-boucle',
  'Curved modular sofa, oatmeal boucle',
  'furniture',
  'floor',
  'The lounge centrepiece, round the coffee table and facing the media wall',
  () => {
    const fabric = 's:nubby:oatmeal';
    const [w, radius, modules] = [0.6, 2.0, 4];
    const step = w / radius;
    const module = (): Part[] => [
      place(slab([w - 0.02, 0.07, 0.7], 0.006, 'p:wood-dark', 1), [0, 0.035, -0.04]),
      place(slab([w + 0.01, 0.2, 0.86], 0.04, fabric, 2), [0, 0.17, -0.02]),
      place(cushion([w - 0.012, 0.15, 0.62], 0.05, 0.025, fabric, 2), [0, 0.345, 0.07]),
      place(slab([w * 1.2, 0.48, 0.18], 0.06, fabric, 2), [0, 0.51, -0.36]),
      place(cushion([w - 0.02, 0.4, 0.16], 0.06, 0.03, fabric, 2), [0, 0.63, -0.2], [-10, 0, 0]),
    ];
    const arm = (side: 1 | -1): Part[] => [
      place(slab([0.18, 0.5, 0.86], 0.07, fabric, 2), [side * (w / 2 + 0.09), 0.32, -0.02]),
      place(slab([0.14, 0.07, 0.7], 0.006, 'p:wood-dark', 1), [
        side * (w / 2 + 0.09),
        0.035,
        -0.04,
      ]),
    ];
    const at = (theta: number, parts: Part[]): Part[] =>
      parts.map((part) =>
        place(
          part,
          [radius * Math.sin(theta), 0, radius - radius * Math.cos(theta)],
          [0, (-theta * 180) / Math.PI, 0],
        ),
      );
    const out: Part[] = [];
    for (let i = 0; i < modules; i += 1) out.push(...at((i - (modules - 1) / 2) * step, module()));
    const end = ((modules - 1) / 2) * step;
    out.push(...at(-end, arm(-1)), ...at(end, arm(1)));
    return out;
  },
);

/* Terrace */

const pergola = terrace(
  'pergola-timber',
  'Timber pergola, 2.6 x 2.6 m',
  'furniture',
  'floor',
  'Over the roof-terrace seating',
  () => {
    const [w, h, d] = [2.6, 2.5, 2.6];
    const out: Part[] = [];
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        out.push(
          place(slab([0.12, h, 0.12], 0.01, 's:oak:wood-dark', 1, 'y'), [
            (sx * (w - 0.12)) / 2,
            h / 2,
            (sz * (d - 0.12)) / 2,
          ]),
        );
        out.push(
          place(slab([0.2, 0.02, 0.2], 0.004, 'p:powder-black', 1), [
            (sx * (w - 0.12)) / 2,
            0.01,
            (sz * (d - 0.12)) / 2,
          ]),
        );
      }
    for (const sz of [-1, 1])
      out.push(
        place(slab([w + 0.3, 0.2, 0.08], 0.01, 's:oak:wood-dark', 1, 'x'), [
          0,
          h + 0.1,
          (sz * (d - 0.12)) / 2,
        ]),
      );
    for (let i = 0; i < 13; i += 1)
      out.push(
        place(slab([0.05, 0.14, d + 0.3], 0.008, 's:oak:wood-dark', 1, 'z'), [
          -w / 2 + 0.05 + i * ((w - 0.1) / 12),
          h + 0.27,
          0,
        ]),
      );
    return out;
  },
);

/**
 * The tall ribbed planter: even scalloped ribs pushed straight up in matte
 * cast stone, on a recessed base (a shadow line, no stepped edge), with a
 * smooth collar under a rounded rim, and a soil top 3 cm down.
 */
export function ribbedPlanter(): Part[] {
  const [base, height, ribs] = [0.02, 0.72, 22];
  const outline: [number, number][] = Array.from({ length: ribs * 6 }, (_, i) => {
    const a = (i / (ribs * 6)) * Math.PI * 2;
    const r = 0.245 + 0.013 * (1 + Math.cos(a * ribs));
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  const collar = 0.05;
  const body = place(prism(outline, height - base - collar, 'p:stone', 0.002), [0, base, 0]);
  // Smooth across each rib so the scallops shade round under any light.
  recomputeNormals(body);
  return [
    puck(0.235, base + 0.004, 0.003, 'p:stone', 48),
    body,
    place(
      lathe(
        [
          [0.258, -collar],
          [0.272, -collar + 0.006],
          [0.272, 0.014],
          [0.268, 0.02],
          [0.24, 0.02],
          [0.234, 0.014],
          [0.234, -0.04],
        ],
        66,
        'p:stone',
      ),
      [0, height, 0],
    ),
    place(puck(0.236, 0.012, 0.003, 'p:soil', 40), [0, height - 0.03, 0]),
  ];
}

const planter = terrace(
  'planter-tall',
  'Tall planter, ribbed stone',
  'prop',
  'floor',
  'Pairs by the terrace doors; plant it with a palm',
  ribbedPlanter,
);

export const FLAT_LUXE: readonly KitRecipe[] = [
  cove1,
  cove2,
  coveCorner,
  downlight,
  sconces,
  ...pendants,
  pendantCluster,
  chandelier,
  bankersLamp,
  floorMarble,
  floorTerrazzo,
  flutedOak,
  flutedWhite,
  brassTrim,
  reliefSet,
  reliefPair,
  dressingIsland,
  clothesRail,
  bagShelf,
  vanityDesk,
  libraryWall,
  glazedCabinet,
  execDesk,
  buffet,
  sofaCurved,
  accentStool,
  pergola,
  planter,
];
