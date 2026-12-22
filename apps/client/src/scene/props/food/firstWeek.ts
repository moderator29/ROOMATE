/**
 * The rest of the first week's food: the corner shop's own shelf and what a
 * cupboard is made of. Metres, standing at zero, label towards +z.
 */

import type { BufferGeometry } from 'three';
import {
  type At,
  bevelled,
  curved,
  dice,
  faces,
  flat,
  type Outline,
  pushed,
  sheet,
  strand,
  tinted,
  turned,
  turnedOver,
} from './form.ts';
import type { LabelId } from './labelArt.ts';
import { type FoodMaker, glass, gloss, matte, type Piece, print } from './piece.ts';

const STEEL = '#8f979f';

/** A steel tin in a paper label, its lid pressed. */
const tin =
  (r: number, h: number, paper: string, label: LabelId): FoodMaker =>
  (fine) => {
    const around = fine ? 26 : 9;
    const can: Outline = fine
      ? [
          [0, 0.004],
          [r - 0.004, 0.004],
          [r, 0],
          [r + 0.002, 0.004],
          [r - 0.001, 0.009],
          [r - 0.001, h - 0.009],
          [r + 0.002, h - 0.004],
          [r, h],
          [r - 0.005, h - 0.005],
          [r - 0.014, h - 0.005],
          [r - 0.017, h - 0.003],
          [0, h - 0.003],
        ]
      : [
          [0, 0],
          [r, 0],
          [r, h],
          [0, h],
        ];
    const middle = h * 0.5;
    return [
      gloss(STEEL, turned(can, around)),
      matte(paper, curved(r + 0.0004, r + 0.0004, 0.0105, h - 0.0105, Math.PI * 2, around)),
      print(label, curved(r + 0.001, r + 0.001, middle - 0.03, middle + 0.03, 2.1, fine ? 12 : 4)),
    ];
  };

/** A glass jar under a screw lid. `sides` of six makes it a honey jar. */
const jar =
  (
    r: number,
    h: number,
    inside: string,
    tone: string,
    lid: string,
    label: LabelId,
    sides = 24,
  ): FoodMaker =>
  (fine) => {
    const around = fine ? sides : Math.min(sides, 8);
    const [neck, shoulder] = [r * 0.8, h - 0.032];
    const body: Outline = [
      [0, 0.003],
      [r - 0.007, 0],
      [r, 0.01],
      [r, shoulder - 0.012],
      [neck, shoulder + 0.006],
      [neck, h - 0.02],
    ];
    const fill: Outline = [
      [0, 0.006],
      [r - 0.009, 0.005],
      [r - 0.0035, 0.012],
      [r - 0.0035, shoulder - 0.013],
      [neck - 0.003, shoulder],
      [0, shoulder],
    ];
    const cap: Outline = [
      [neck + 0.003, h - 0.024],
      [neck + 0.005, h - 0.022],
      [neck + 0.005, h - 0.003],
      [neck + 0.002, h],
      [0, h],
    ];
    const front =
      sides === 6
        ? flat(r * 0.98, r * 0.56, [0, h * 0.4, r * Math.cos(Math.PI / 6) + 0.0008])
        : curved(
            r + 0.0008,
            r + 0.0008,
            h * 0.4 - r * 0.44,
            h * 0.4 + r * 0.44,
            1.76,
            fine ? 9 : 4,
          );
    /* A six-sided jar is turned so that a flat side faces out. */
    const face = (shape: BufferGeometry): BufferGeometry =>
      sides === 6 ? shape.rotateY(Math.PI / 6) : shape;
    return [
      gloss(inside, face(turned(fill, around))),
      ...(fine ? [glass(tone, face(turned(body, around)))] : []),
      matte(lid, turned(cap, fine ? 24 : 8)),
      print(label, front),
    ];
  };

/** A bottle turned from its own outline, filled to a line. */
const bottle =
  (
    body: Outline,
    level: number,
    inside: string,
    tone: string,
    cap: readonly [string, number, number],
    label: readonly [LabelId, number, number],
  ): FoodMaker =>
  (fine) => {
    const around = fine ? 22 : 7;
    const h = body.at(-1)?.[1] ?? 0;
    const fill = body
      .filter(([, y]) => y < level)
      .map(([r, y]) => [Math.max(0, r - 0.003), Math.max(0.004, y)] as const);
    const top = fill.at(-1)?.[0] ?? 0;
    const [colour, r, tall] = cap;
    const [id, low, high] = label;
    const wide =
      Math.max(...body.filter(([, y]) => y >= low && y <= high).map(([x]) => x), 0) ||
      (body[3]?.[0] ?? 0);
    return [
      gloss(inside, turned([...fill, [top, level], [0, level]], around)),
      ...(fine ? [glass(tone, turned(body, around))] : []),
      matte(
        colour,
        turned(
          [
            [r - 0.002, h - 0.006],
            [r, h - 0.004],
            [r, h + tall - 0.003],
            [r - 0.003, h + tall],
            [0, h + tall],
          ],
          fine ? 18 : 7,
        ),
      ),
      print(
        id,
        curved(wide + 0.001, wide + 0.001, low, high, ((high - low) * 2) / wide, fine ? 9 : 4),
      ),
    ];
  };

/** A filled packet: two sheets sealed at the ends and blown out in the middle. */
const pillow = (
  w: number,
  h: number,
  d: number,
  fine: boolean,
  crimp = 0.012,
): BufferGeometry[] => {
  const side = (out: 1 | -1): BufferGeometry =>
    sheet(fine ? 10 : 3, fine ? 12 : 4, (u, v) => {
      const y = v * h;
      const seal = Math.min(1, Math.max(0, (Math.min(y, h - y) - crimp) / (h * 0.3)));
      const across = Math.sin(u * Math.PI);
      const full = Math.sin((seal * Math.PI) / 2) ** 0.8 * across ** 0.55;
      const pleat = fine && seal > 0 ? Math.sin(u * 40) * 0.0012 * (1 - seal) : 0;
      return [
        (u - 0.5) * w * (1 - 0.05 * Math.sin(seal * Math.PI * 0.5)),
        y,
        out * ((d / 2) * full + 0.0006 + pleat),
      ];
    });
  return [side(1), turnedOver(side(-1))];
};

/** A label bent to the front of a packet. */
const onPillow = (
  w: number,
  tall: number,
  y: number,
  deep: number,
  fine: boolean,
): BufferGeometry =>
  sheet(fine ? 6 : 2, fine ? 3 : 1, (u, v) => [
    (u - 0.5) * w,
    y + (v - 0.5) * tall,
    deep * Math.sin((0.5 + (u - 0.5) * 0.74) * Math.PI) ** 0.55 +
      0.0024 -
      Math.abs(v - 0.5) * 0.002,
  ]);

export const instantNoodles: FoodMaker = (fine) => [
  ...pillow(0.17, 0.142, 0.05, fine).map((shape) => gloss('#d8382b', shape)),
  print('instantNoodles', onPillow(0.128, 0.064, 0.071, 0.025, fine)),
];

/** A gusseted bag with its top folded down and pinned. */
export const coffee: FoodMaker = (fine) => {
  const [w, h, d] = [0.108, 0.176, 0.068];
  const bag = pushed(bevelled([w, h, d], 0.004, [0, h / 2, 0], fine), (p) => {
    const up = Math.max(0, p.y / h - 0.72) / 0.28;
    p.z *= 1 - 0.7 * up;
    if (fine) p.x += Math.sin(p.y * 120) * 0.0008;
  });
  return [
    matte('#4a2a18', bag),
    matte('#5c3620', bevelled([w + 0.002, 0.026, 0.026], 0.004, [0, h - 0.006, 0.002], fine)),
    gloss('#d9b45a', bevelled([w + 0.012, 0.007, 0.03], 0.002, [0, h - 0.008, 0.0025], false)),
    print('coffee', flat(0.094, 0.047, [0, 0.074, d / 2 + 0.0007])),
  ];
};

/** The round tin everyone hopes is biscuits. */
export const biscuits: FoodMaker = (fine) => {
  const around = fine ? 30 : 10;
  const [r, h] = [0.088, 0.078];
  const body: Outline = [
    [0, 0],
    [r - 0.003, 0],
    [r, 0.003],
    [r, h - 0.02],
  ];
  const lid: Outline = [
    [r, h - 0.021],
    [r + 0.0025, h - 0.021],
    [r + 0.0025, h - 0.004],
    [r - 0.002, h],
    [r - 0.012, h - 0.001],
    [0, h - 0.001],
  ];
  const top = flat(0.13, 0.065, [0, 0, 0])
    .rotateX(-Math.PI / 2)
    .translate(0, h + 0.0002, 0);
  return [
    gloss('#1f4f96', turned(body, around)),
    gloss('#2a62b4', turned(lid, around)),
    print('biscuits', curved(r + 0.0006, r + 0.0006, 0.006, 0.053, 1.07, fine ? 8 : 3)),
    print('biscuits', top),
  ];
};

/** A wedge, holed, and going green at one corner. */
export const cheeseSlice: FoodMaker = (fine) => {
  const [long, wide, tall] = [0.16, 0.11, 0.07];
  const tip: At = [-long / 2, 0, 0];
  const corner = (z: number, y: number): At => [long / 2, y, z];
  const up = (p: At): At => [p[0], tall, p[2]];
  const [a, b] = [corner(wide / 2, 0), corner(-wide / 2, 0)];
  const wedge = faces([
    [tip, a, up(a), up(tip)],
    [b, tip, up(tip), up(b)],
    [up(tip), up(a), up(b)],
    [tip, b, a],
  ]);
  const rind = faces([[a, b, up(b), up(a)]]);
  const slope = Math.atan2(wide / 2, long);
  const spots: readonly (readonly [number, number, number])[] = [
    [0.3, 0.3, 0.011],
    [0.52, 0.66, 0.014],
    [0.76, 0.3, 0.016],
    [0.88, 0.76, 0.009],
    [0.2, 0.7, 0.007],
  ];
  const holes = (fine ? spots : spots.slice(1, 3)).map(([t, y, r]) =>
    turned(
      [
        [r, 0],
        [r * 0.8, -r * 0.3],
        [0, -r * 0.42],
      ],
      fine ? 12 : 6,
    )
      .rotateX(Math.PI / 2)
      .translate(0, 0, r * 0.42)
      .rotateY(-slope)
      .translate(-long / 2 + long * t, tall * y, (wide / 2) * t + 0.0004 - r * 0.36),
  );
  return [
    matte('#f5c542', wedge),
    matte('#d9942a', rind),
    ...holes.map((hole) => matte('#c98a1e', hole)),
    matte(
      '#8aa04a',
      turned(
        [
          [0.013, 0],
          [0.011, 0.0012],
          [0, 0.0014],
        ],
        fine ? 12 : 5,
      )
        .scale(1, 1, 1.5)
        .translate(long / 2 - 0.015, tall, -wide / 2 + 0.032),
    ),
  ];
};

/** One slice, cold, its point beginning to curl. */
export const pizza: FoodMaker = (fine) => {
  const [long, wide] = [0.19, 0.14];
  const lift = (t: number): number => 0.012 + 0.012 * t ** 3;
  const place =
    (y: number, k: number) =>
    (u: number, v: number): At => {
      const half = (wide / 2) * (1 - v * 0.995) * k;
      return [(u - 0.5) * 2 * half, y + lift(v), -long / 2 + 0.012 + v * (long - 0.012) * k];
    };
  const [across, up] = fine ? [8, 10] : [2, 3];
  const roll = dice(8);
  const base = turnedOver(sheet(across, up, place(0.004, 1)));
  const under = sheet(across, up, place(-0.008, 0.99));
  const topping = tinted(turnedOver(sheet(across, up, place(0.0062, 0.9))), (p) =>
    Math.sin(p.x * 160 + p.z * 90) * Math.sin(p.z * 130) > 0.25 ? '#d9622a' : '#f7cf62',
  );
  const edge = (side: 1 | -1): BufferGeometry => {
    const strip = sheet(fine ? 8 : 3, 1, (u, v) => {
      const [x, y, z] = place(v > 0.5 ? 0.004 : -0.008, 1)(side === 1 ? 1 : 0, u);
      return [x, y, z];
    });
    return side === 1 ? turnedOver(strip) : strip;
  };
  const crust = strand(
    [
      [-wide / 2 - 0.004, 0.014, -long / 2 + 0.02],
      [-wide * 0.25, 0.016, -long / 2 + 0.006],
      [0, 0.016, -long / 2 + 0.002],
      [wide * 0.25, 0.016, -long / 2 + 0.006],
      [wide / 2 + 0.004, 0.014, -long / 2 + 0.02],
    ],
    0.0145,
    fine ? 14 : 4,
    fine ? 8 : 4,
  );
  const rounds: readonly (readonly [number, number])[] = [
    [-0.026, -0.042],
    [0.03, -0.03],
    [-0.004, 0.006],
    [0.008, 0.044],
  ];
  const meat = rounds.map(([x, z]) =>
    turned(
      [
        [0.0165, 0],
        [0.0155, 0.0032],
        [0.011, 0.0022],
        [0, 0.0022],
      ],
      fine ? 14 : 6,
    )
      .rotateX((roll() - 0.5) * 0.16)
      .translate(x, 0.0072 + lift((z + long / 2 - 0.012) / long), z),
  );
  const green = Array.from({ length: fine ? 7 : 0 }, () =>
    bevelled([0.009, 0.002, 0.004], 0.0005, [0, 0, 0], false)
      .rotateY(roll() * 3)
      .translate((roll() - 0.5) * 0.05, 0.0225, -0.05 + roll() * 0.07),
  );
  const all: Piece[] = [
    matte('#e2ad62', base),
    matte('#cf9049', under),
    matte('#dba55a', edge(1)),
    matte('#dba55a', edge(-1)),
    gloss('#ffffff', topping),
    matte('#cd8a43', crust),
    ...meat.map((shape) => gloss('#a8281c', shape)),
    ...green.map((shape) => matte('#4f8a35', shape)),
  ];
  return all;
};

/** A waxed tub and its lid, tapering to the foot. */
const tub =
  (
    foot: number,
    lip: number,
    h: number,
    colours: readonly [string, string],
    label: LabelId,
    lidTall: number,
  ): FoodMaker =>
  (fine) => {
    const around = fine ? 26 : 9;
    const at = (y: number): number => foot + ((lip - foot) * y) / h + 0.0007;
    const wide = at(h * 0.45);
    const tall = wide * 0.86;
    const lid: Outline = [
      [lip, h - lidTall],
      [lip + 0.004, h - lidTall],
      [lip + 0.004, h - 0.003],
      [lip + 0.001, h],
      [lip - 0.006, h - 0.002],
      [0, h - 0.002],
    ];
    const [low, high] = [h * 0.42 - tall / 2, h * 0.42 + tall / 2];
    return [
      matte(
        colours[0],
        turned(
          [
            [0, 0.003],
            [foot - 0.002, 0],
            [foot, 0.002],
            [lip, h - 0.002],
          ],
          around,
        ),
      ),
      gloss(colours[1], turned(lid, around)),
      print(label, curved(at(high), at(low), low, high, 1.72, fine ? 9 : 4)),
    ];
  };

export const iceCream = tub(0.056, 0.068, 0.112, ['#ff9cbc', '#c8356b'], 'iceCream', 0.02);
export const yoghurt = tub(0.037, 0.05, 0.096, ['#fdf6ee', '#e4e8ec'], 'yoghurt', 0.004);

/** Butter in its paper, the ends folded. */
export const butter: FoodMaker = (fine) => {
  const [w, h, d] = [0.15, 0.06, 0.075];
  const top = flat(0.112, 0.056, [0, 0, 0])
    .rotateX(-Math.PI / 2)
    .translate(0, h + 0.0004, 0);
  const fold = (side: 1 | -1): BufferGeometry => {
    const x = side * (w / 2 + 0.0008);
    const [p, q, m]: [At, At, At] = [
      [x, 0.004, side * (d / 2 - 0.004)],
      [x, 0.004, -side * (d / 2 - 0.004)],
      [x, h * 0.62, 0],
    ];
    return faces([[p, q, m]]);
  };
  return [
    gloss('#ffe58a', bevelled([w, h, d], 0.004, [0, h / 2, 0], fine)),
    matte('#f0cf62', fold(1)),
    matte('#f0cf62', fold(-1)),
    print('butter', flat(0.1, 0.05, [0, h / 2, d / 2 + 0.0006])),
    print('butter', top),
  ];
};

/** A block of cheese, a paper band round it, one end already cut. */
export const cheeseBlock: FoodMaker = (fine) => {
  const [w, h, d] = [0.16, 0.08, 0.08];
  const cut = pushed(bevelled([w, h, d], 0.003, [0, h / 2, 0], fine), (p) => {
    if (p.x > 0.07) p.x += (p.y / h - 0.5) * 0.02;
  });
  const slab = bevelled([0.008, h * 0.98, d * 0.98], 0.002, [0, 0, 0], fine)
    .rotateZ(-1.32)
    .translate(w / 2 + 0.032, 0.0135, 0.004);
  return [
    matte('#f2b632', cut),
    matte('#f5c04a', slab),
    matte('#c9322c', bevelled([0.108, h + 0.0016, d + 0.0016], 0.003, [-0.022, h / 2, 0], fine)),
    print('cheese', flat(0.104, 0.052, [-0.022, h / 2, d / 2 + 0.0014])),
  ];
};

/** A box with a window, and the pasta showing through it. */
export const pasta: FoodMaker = (fine) => {
  const [w, h, d] = [0.115, 0.215, 0.052];
  const roll = dice(31);
  const tubes = Array.from({ length: fine ? 11 : 3 }, (_, i) =>
    turned(
      [
        [0.0035, -0.013],
        [0.0062, -0.013],
        [0.0062, 0.013],
        [0.0035, 0.013],
      ],
      fine ? 8 : 4,
    )
      .rotateZ(1.2 + roll() * 0.8)
      .translate(-0.029 + (i % 4) * 0.0195, 0.04 + Math.floor(i / 4) * 0.0175, d / 2 - 0.0005),
  );
  return [
    matte('#1f4f96', bevelled([w, h, d], 0.002, [0, h / 2, 0], fine)),
    matte('#c98a1e', flat(0.088, 0.062, [0, 0.057, d / 2 + 0.0005])),
    ...tubes.map((shape) => matte('#f2c55c', shape)),
    print('pasta', flat(0.108, 0.054, [0, 0.142, d / 2 + 0.0006])),
  ];
};

/** A cloth sack of rice, its neck tied. */
export const rice: FoodMaker = (fine) => {
  const [around, up] = fine ? [22, 12] : [8, 5];
  const side = (v: number): readonly [number, number] => {
    if (v < 0.12) return [0.062 + v * 0.2, v * 0.05];
    if (v < 0.75)
      return [
        0.086 * (0.98 + 0.07 * Math.sin(((v - 0.12) / 0.63) * Math.PI)),
        0.006 + (v - 0.12) * 0.245,
      ];
    const t = (v - 0.75) / 0.25;
    return t < 0.6
      ? [0.086 - t * 0.1, 0.16 + t * 0.045]
      : [0.026 + (t - 0.6) * 0.05, 0.187 + (t - 0.6) * 0.07];
  };
  const sack = turnedOver(
    sheet(around, up, (u, v) => {
      const a = u * Math.PI * 2;
      const [r, y] = side(v);
      const fold =
        v > 0.75 ? 1 + 0.09 * Math.sin(a * 7) : 1 + (fine ? 0.012 * Math.sin(a * 5 + y * 40) : 0);
      return [Math.sin(a) * r * fold, y, Math.cos(a) * r * fold * 0.72];
    }),
  );
  const tie = turned(
    [
      [0.028, 0.179],
      [0.033, 0.184],
      [0.028, 0.189],
    ],
    fine ? 16 : 6,
  ).scale(1, 1, 0.8);
  return [
    matte('#ece0c4', sack),
    matte('#d3c19a', turnedOver(sack)),
    matte('#2b7a4b', tie),
    print(
      'rice',
      sheet(fine ? 8 : 3, 1, (u, v) => {
        const a = (u - 0.5) * 1.55;
        return [Math.sin(a) * 0.0925, 0.054 + v * 0.064, Math.cos(a) * 0.0925 * 0.72 + 0.0012];
      }),
    ),
  ];
};

export const tomatoes = tin(0.052, 0.138, '#c4281c', 'tomatoes');

/** The flat tin, its lid rolling back. */
export const fish: FoodMaker = (fine) => {
  const around = fine ? 28 : 10;
  const [r, h] = [0.05, 0.036];
  const oval = (shape: BufferGeometry): BufferGeometry => shape.scale(1.55, 1, 1);
  const can = oval(
    turned(
      [
        [0, 0],
        [r - 0.004, 0],
        [r, 0.004],
        [r, h - 0.004],
        [r + 0.0025, h - 0.002],
        [r + 0.001, h],
        [r - 0.004, h - 0.003],
        [0, h - 0.003],
      ],
      around,
    ),
  );
  const ring = strand(
    [
      [0.05, h + 0.002, 0],
      [0.06, h + 0.003, 0.009],
      [0.07, h + 0.003, 0],
      [0.06, h + 0.003, -0.009],
      [0.05, h + 0.002, 0],
    ],
    0.0018,
    12,
    4,
  );
  const top = flat(0.1, 0.05, [0, 0, 0])
    .rotateX(-Math.PI / 2)
    .translate(-0.012, h - 0.0024, 0);
  return [
    gloss(STEEL, can),
    matte('#1d4a7a', oval(curved(r + 0.0005, r + 0.0005, 0.005, h - 0.005, Math.PI * 2, around))),
    ...(fine ? [gloss('#b9c0c7', ring)] : []),
    print('fish', top),
  ];
};

export const peanut = jar(0.05, 0.142, '#a8662a', '#d8a468', '#c4281c', 'peanut');
export const honey = jar(0.055, 0.125, '#c97a08', '#f0b13c', '#e8c25a', 'honey', 6);

export const hotSauce = bottle(
  [
    [0, 0.003],
    [0.028, 0],
    [0.032, 0.006],
    [0.032, 0.112],
    [0.029, 0.126],
    [0.014, 0.146],
    [0.0125, 0.176],
  ],
  0.14,
  '#b81f14',
  '#e0594a',
  ['#1b2338', 0.0145, 0.03],
  ['hotSauce', 0.05, 0.08],
);

export const water = bottle(
  [
    [0, 0.005],
    [0.034, 0],
    [0.04, 0.008],
    [0.04, 0.05],
    [0.037, 0.055],
    [0.037, 0.06],
    [0.0405, 0.066],
    [0.0405, 0.122],
    [0.037, 0.128],
    [0.037, 0.133],
    [0.04, 0.14],
    [0.038, 0.166],
    [0.016, 0.204],
    [0.0145, 0.218],
  ],
  0.176,
  '#a9dcf4',
  '#e4f6ff',
  ['#2f8fd0', 0.0175, 0.018],
  ['water', 0.074, 0.114],
);

/** A tall box left standing open: two flaps up, the bag inside pulled about. */
export const cereal: FoodMaker = (fine) => {
  const [w, h, d] = [0.19, 0.27, 0.062];
  const [red, card, wall] = ['#e8542f', '#cbb48c', 0.003];
  const flap = (side: 1 | -1): BufferGeometry =>
    bevelled([w - 0.004, 0.042, 0.0016], 0.0005, [0, 0.021, 0], false)
      .rotateX(side * 0.62)
      .translate(0, h - 0.001, (side * d) / 2 - side * 0.001);
  const end = (side: 1 | -1): BufferGeometry =>
    bevelled([0.0016, 0.03, d - 0.006], 0.0005, [0, 0.015, 0], false)
      .rotateZ(-side * 1.1)
      .translate((side * w) / 2 - side * 0.001, h - 0.001, 0);
  const front = d / 2 + 0.0006;
  return [
    matte(red, bevelled([w, h - 0.012, d], 0.003, [0, (h - 0.012) / 2, 0], fine)),
    ...([1, -1] as const).flatMap((side) => [
      matte(
        red,
        bevelled([w, 0.014, wall], 0.001, [0, h - 0.007, side * (d / 2 - wall / 2)], false),
      ),
      matte(
        red,
        bevelled([wall, 0.014, d], 0.001, [side * (w / 2 - wall / 2), h - 0.007, 0], false),
      ),
      matte(card, flap(side)),
      matte(card, end(side)),
    ]),
    matte('#eef0ec', bevelled([w - 0.03, 0.02, d - 0.024], 0.004, [0.004, h - 0.004, 0], fine)),
    print('cereal', flat(w - 0.004, 0.093, [0, 0.196, front])),
    print('cerealBowl', flat(w - 0.004, 0.093, [0, 0.08, front])),
  ];
};

/** A box of tea with one bag already out on its string. */
export const tea: FoodMaker = (fine) => {
  const [w, h, d] = [0.16, 0.098, 0.082];
  const out: Piece[] = fine
    ? [
        matte(
          '#f4efe2',
          strand(
            [
              [0.054, h, 0.02],
              [0.056, h + 0.003, 0.038],
              [0.058, h - 0.012, d / 2 + 0.003],
              [0.057, h - 0.03, d / 2 + 0.002],
            ],
            0.0009,
            8,
            3,
          ),
        ),
        matte(
          '#ffc93c',
          bevelled([0.017, 0.02, 0.0015], 0.0005, [0.057, h - 0.04, d / 2 + 0.002], false),
        ),
      ]
    : [];
  return [
    matte('#2b7a4b', bevelled([w, h, d], 0.003, [0, h / 2, 0], fine)),
    matte('#246a40', bevelled([w + 0.002, 0.02, d + 0.002], 0.003, [0, h - 0.009, 0], fine)),
    ...out,
    print('tea', flat(0.112, 0.056, [-0.014, 0.043, d / 2 + 0.0006])),
  ];
};

/** A bar, its wrapper torn back over the first four squares. */
export const chocolate: FoodMaker = (fine) => {
  const [h, d] = [0.082, 0.017];
  const squares = Array.from({ length: fine ? 4 : 1 }, (_, i) => {
    const size: At = fine ? [0.0265, 0.0355, 0.012] : [0.056, 0.074, 0.012];
    const at: At = fine
      ? [0.0525 + (i % 2) * 0.0285, 0.0225 + Math.floor(i / 2) * 0.0375, 0.0015]
      : [0.066, h / 2, 0.0015];
    return bevelled(size, 0.0035, at, fine);
  });
  const torn = sheet(1, fine ? 12 : 3, (u, v) => [
    0.024 + u * (0.012 + (fine ? 0.0055 * Math.sin(v * 31) : 0)),
    0.0015 + v * (h - 0.003),
    d / 2 + 0.0008 + u * 0.004,
  ]);
  return [
    matte('#4a2413', bevelled([0.066, h - 0.006, 0.009], 0.002, [0.061, h / 2, 0], false)),
    ...squares.map((shape) => gloss('#5c2e18', shape)),
    matte('#5b2a86', bevelled([0.122, h, d], 0.003, [-0.034, h / 2, 0], fine)),
    gloss('#d9dde2', torn),
    gloss('#d9dde2', turnedOver(torn)),
    print('chocolate', flat(0.112, 0.056, [-0.036, h / 2, d / 2 + 0.0006])),
  ];
};

/** A can, necked at the top, its tab up. */
export const fizz: FoodMaker = (fine) => {
  const around = fine ? 24 : 9;
  const [r, h] = [0.042, 0.142];
  const shell: Outline = [
    [r - 0.007, 0.004],
    [r, 0.014],
    [r, h - 0.02],
    [r - 0.008, h - 0.005],
  ];
  const ends: Outline = [
    [0, 0.004],
    [r - 0.011, 0.004],
    [r - 0.008, 0],
    [r - 0.006, 0.005],
  ];
  const lid: Outline = [
    [r - 0.0085, h - 0.006],
    [r - 0.0065, h - 0.002],
    [r - 0.008, h],
    [r - 0.011, h - 0.005],
    [0, h - 0.005],
  ];
  const tab = bevelled([0.013, 0.0018, 0.022], 0.0008, [0, 0, 0], false)
    .rotateX(-0.22)
    .translate(0, h - 0.0015, 0.005);
  return [
    gloss('#0f9aa6', turned(shell, around)),
    gloss(STEEL, turned(ends, around)),
    gloss('#b9c0c7', turned(lid, around)),
    ...(fine ? [gloss('#8f979f', tab)] : []),
    print('fizz', curved(r + 0.0007, r + 0.0007, 0.046, 0.088, 2, fine ? 10 : 4)),
  ];
};
