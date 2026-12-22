/**
 * The first day's food. Metres, a little larger than life so it fills a
 * paw, standing at zero with the label towards +z.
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
import { type FoodMaker, glass, gloss, matte, type Piece, print } from './piece.ts';

const CREAM = '#fbf4e4';
const STEEL = '#8f979f';

/** A tin loaf: domed and slashed on top, waisted, the first slice already off. */
export const loaf: FoodMaker = (fine) => {
  const [long, wide, tall] = [0.3, 0.145, 0.15];
  const round = fine ? 22 : 9;
  const rim = (k: number): (readonly [number, number])[] =>
    Array.from({ length: round + 1 }, (_, i) => {
      const a = (i / round) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const soft = (v: number, p: number): number => Math.sign(v) * Math.abs(v) ** p;
      const y = s > 0 ? 0.04 + 0.46 * soft(s, 0.8) : 0.04 + 0.54 * soft(s, 0.34);
      return [soft(c, 0.42) * wide * (s > 0.12 ? 0.52 : 0.455) * k, y * tall * k] as const;
    });
  const bake = (y: number): string => (y > 0.034 ? '#c07a35' : y > -0.01 ? '#dda05a' : '#cf9049');
  const crust = (from: number, to: number, rings: number, slashed: boolean): BufferGeometry =>
    tinted(
      turnedOver(
        sheet(round, rings, (u, v) => {
          const t = from + (to - from) * v;
          const end = Math.min(1, Math.max(0, (to - t) / 0.03));
          const k = slashed ? 0.8 + 0.2 * Math.sqrt(1 - (1 - end) ** 2) : 1;
          const spot = rim(k)[Math.round(u * round)] ?? [0, 0];
          const slash = Math.abs((((t + 0.15) / 0.075) % 1) - 0.5);
          const cut = slashed && spot[1] > 0.04 ? Math.max(0, 1 - slash / 0.16) * 0.011 : 0;
          return [t, spot[1] - cut + tall / 2, spot[0]];
        }),
      ),
      (p) => bake(p.y - tall / 2),
    );
  const end = (x: number, k: number, out: 1 | -1): BufferGeometry => {
    const spots = rim(k);
    const middle: At = [x, tall / 2, 0];
    const shape = faces(
      spots.slice(1).map((b, i) => {
        const a = spots[i] ?? b;
        const [p, q]: [At, At] = [
          [x, a[1] + tall / 2, a[0]],
          [x, b[1] + tall / 2, b[0]],
        ];
        return out === 1 ? [middle, q, p] : [middle, p, q];
      }),
    );
    const [at, uv] = [shape.getAttribute('position'), shape.getAttribute('uv')];
    for (let i = 0; i < uv.count; i += 1) {
      uv.setXY(i, at.getZ(i) / (wide * 1.08) + 0.5, at.getY(i) / (tall * 1.04));
    }
    return shape;
  };
  const cut = -long / 2 + 0.036;
  const lean = (shape: BufferGeometry): BufferGeometry =>
    shape.rotateZ(0.3).translate(-0.012, 0.045, 0.006);
  const parts = [
    matte('#ffffff', crust(cut, long / 2, fine ? 16 : 2, fine)),
    matte('#c98a45', end(long / 2, fine ? 0.8 : 1, 1)),
    print('crumb', end(cut, 0.985, -1)),
    matte('#ffffff', lean(crust(cut - 0.032, cut - 0.008, 1, false))),
    print('crumb', lean(end(cut - 0.032, 0.985, -1))),
    print('crumb', lean(end(cut - 0.008, 0.985, 1))),
  ];
  /* Cut end to the right, where the shop's picture is taken from. */
  for (const { shape } of parts) shape.rotateY(Math.PI);
  return parts;
};

export const milk: FoodMaker = (fine) => {
  const [w, h, roof] = [0.112, 0.168, 0.044];
  const [a, top, tuck] = [w / 2 - 0.001, h + roof, w * 0.2];
  const y = h - 0.003;
  const [inR, inL]: [At, At] = [
    [tuck, top - 0.006, 0],
    [-tuck, top - 0.006, 0],
  ];
  const blue = '#2f6fd0';
  const slope = Math.atan2(roof, a);
  const cap = turned(
    [
      [0.022, 0],
      [0.022, 0.005],
      [0.017, 0.006],
      [0.017, 0.018],
      [0.0145, 0.02],
      [0, 0.02],
    ],
    fine ? 18 : 7,
  )
    .rotateX(Math.PI / 2 - slope)
    .translate(0, h + roof * 0.45, a * 0.55);
  return [
    matte(CREAM, bevelled([w, h, w], 0.004, [0, h / 2, 0], fine)),
    matte(
      blue,
      faces([
        [
          [-a, y, a],
          [a, y, a],
          [a, top, 0.002],
          [-a, top, 0.002],
        ],
        [
          [a, y, -a],
          [-a, y, -a],
          [-a, top, -0.002],
          [a, top, -0.002],
        ],
        [[a, y, a], [a, y, -a], inR],
        [[-a, y, -a], [-a, y, a], inL],
        [[a, y, a], inR, [a, top, 0.002]],
        [[a, y, -a], [a, top, -0.002], inR],
        [[-a, y, a], [-a, top, 0.002], inL],
        [[-a, y, -a], inL, [-a, top, -0.002]],
      ]),
    ),
    matte(blue, bevelled([w - 0.002, 0.021, 0.007], 0.0025, [0, top + 0.009, 0], fine)),
    gloss('#e8483f', cap),
    print('milk', flat(w - 0.006, h - 0.006, [0, h / 2, w / 2 + 0.0006])),
    print('milkSide', flat(w - 0.006, h - 0.006, [0, h / 2, w / 2 + 0.0006]).rotateY(Math.PI / 2)),
  ];
};

/** Twelve eggs with the lid shut: domes over every egg, pressed pulp between. */
export const eggs: FoodMaker = (fine) => {
  /* `mid` is where the two halves meet. */
  const [w, d, mid] = [0.27, 0.125, 0.045];
  const [across, deep] = fine ? [30, 12] : [8, 4];
  const dome = (x: number, z: number): number =>
    Math.abs(Math.sin((x / w + 0.5) * Math.PI * 6)) *
    Math.abs(Math.sin((z / d + 0.5) * Math.PI * 2));
  const half = (up: 1 | -1): BufferGeometry =>
    tinted(
      sheet(across, deep, (u, v) => {
        const [x, z] = [(u - 0.5) * w, (0.5 - v) * d * up];
        const edge = Math.min(0.5 - Math.abs(u - 0.5), (0.5 - Math.abs(v - 0.5)) * 0.6) / 0.05;
        const wall = Math.min(1, edge) ** 0.45;
        const lift = (up === 1 ? 0.026 : 0.03) + dome(x, z) * 0.013;
        const lean = 1 - 0.07 * wall;
        return [x * lean, mid + up * (0.002 + wall * lift), z * lean];
      }),
      (p) => (dome(p.x, p.z) > 0.45 ? '#ffffff' : '#d3d9dd'),
    );
  const laid = flat(w * 0.62, 0.052, [0, 0, 0])
    .rotateX(-Math.PI / 2)
    .translate(0, mid + 0.0425, 0);
  return [
    matte('#a9b4bc', half(1)),
    matte('#9aa6af', half(-1)),
    matte('#b6c0c7', bevelled([w + 0.008, 0.007, d + 0.008], 0.003, [0, mid, 0], fine)),
    print('eggs', laid),
    print('eggs', flat(w * 0.42, 0.03, [0, mid + 0.018, d / 2 + 0.0005])),
  ];
};

/** A paper bag rolled down over six apples. One is always bruised. */
export const apples: FoodMaker = (fine) => {
  const around = fine ? 12 : 6;
  const skin: Outline = fine
    ? [
        [0, 0.004],
        [0.024, 0],
        [0.041, 0.02],
        [0.046, 0.045],
        [0.037, 0.068],
        [0.016, 0.071],
        [0, 0.058],
      ]
    : [
        [0, 0],
        [0.044, 0.03],
        [0.03, 0.07],
        [0, 0.066],
      ];
  const spots: readonly At[] = [
    [-0.045, 0.075, 0.032],
    [0.046, 0.078, 0.03],
    [-0.042, 0.084, -0.036],
    [0.045, 0.082, -0.038],
    [0.002, 0.115, 0.004],
    [0, 0.05, -0.01],
  ];
  const roll = dice(4);
  const fruit = spots.slice(0, fine ? 6 : 3).flatMap((at, i): Piece[] => {
    const lean: [number, number] = [(roll() - 0.5) * 0.7, (roll() - 0.5) * 0.7];
    const set = (shape: BufferGeometry): BufferGeometry =>
      shape
        .rotateX(lean[0])
        .rotateZ(lean[1])
        .translate(...at);
    const body = tinted(turned(skin, around), (p) =>
      i === 4 && p.z > 0.012 && p.x > 0.005 && p.y > 0.04
        ? '#7a4a22'
        : p.y > 0.069
          ? '#e0b23e'
          : p.x > 0.02
            ? '#d8452c'
            : '#b8231f',
    );
    const stem = strand(
      [
        [0, 0.056, 0],
        [0.002, 0.073, 0],
        [0.007, 0.084, 0.002],
      ],
      0.0022,
      2,
      4,
    );
    return fine
      ? [gloss('#ffffff', set(body)), matte('#5a3a1c', set(stem))]
      : [gloss('#ffffff', set(body))];
  });
  /* A square bag, its sides creased and its mouth rolled outwards. */
  const wall = (v: number): readonly [number, number] => {
    if (v < 0.72) return [0.078 + v * 0.03, v * 0.158];
    const t = (v - 0.72) / 0.28;
    return [0.1 + Math.sin(t * Math.PI) * 0.008, 0.114 + Math.sin(t * Math.PI * 0.9) * 0.012];
  };
  const bag = tinted(
    turnedOver(
      sheet(fine ? 24 : 8, fine ? 9 : 2, (u, v) => {
        const a = u * Math.PI * 2 + Math.PI / 4;
        const [r, y] = wall(v);
        const square = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
        const crease = fine ? Math.sin(a * 9 + y * 60) * 0.0016 : 0;
        const k = r * (0.25 + 0.75 * square) + crease;
        return [Math.sin(a) * k, y, Math.cos(a) * k * 0.86];
      }),
    ),
    (p) => (p.y > 0.112 ? '#fff3dd' : '#f1dfc2'),
  );
  return [
    ...fruit,
    matte('#d9b07a', bag),
    matte('#b98d57', turnedOver(bag)),
    matte('#c39a66', bevelled([0.15, 0.004, 0.128], 0.001, [0, 0.002, 0], false)),
    print('apples', flat(0.116, 0.058, [0, 0.056, 0]).rotateX(-0.12).translate(0, 0.004, 0.0905)),
  ];
};

/** A paper bowl of noodles, its foil peeled half back. */
export const noodleBowl: FoodMaker = (fine) => {
  const [foot, lip, h] = [0.046, 0.074, 0.092];
  const around = fine ? 24 : 9;
  const cup = turned(
    [
      [0, 0.003],
      [foot, 0],
      [lip, h - 0.004],
      [lip + 0.004, h - 0.002],
      [lip + 0.003, h + 0.002],
      [lip - 0.002, h],
      [lip - 0.006, h - 0.022],
    ],
    around,
  );
  const soup = turned(
    [
      [lip - 0.004, h - 0.018],
      [0, h - 0.018],
    ],
    fine ? 18 : 8,
  );
  const roll = dice(21);
  const tangle = Array.from({ length: fine ? 6 : 0 }, (_, i) => {
    const [r, from] = [0.018 + i * 0.0065, roll() * 6];
    const loops = Array.from({ length: 6 }, (__, k): At => {
      const a = from + k * 0.95;
      const near = r * (0.8 + roll() * 0.35);
      return [
        Math.cos(a) * near,
        h - 0.015 + Math.sin(k * 1.4 + i) * 0.005,
        0.016 + Math.sin(a) * near * 0.8,
      ];
    });
    return matte(i % 2 === 0 ? '#f3cd72' : '#ecc062', strand(loops, 0.0034, 14, 4));
  });
  const [bend, radius] = [2.4, 0.026];
  const foil = sheet(fine ? 7 : 2, fine ? 10 : 3, (u, v) => {
    const z = (v - 0.5) * 2 * lip;
    const x = (u - 0.5) * 2 * Math.sqrt(Math.max(0, (lip + 0.004) ** 2 - z ** 2));
    const past = z + 0.018;
    if (past <= 0) return [x, h + 0.004, z];
    const a = Math.min(bend, past / radius);
    const rest = Math.max(0, past - bend * radius);
    return [
      x,
      h + 0.004 + (1 - Math.cos(a)) * radius + Math.sin(bend) * rest,
      -0.018 + Math.sin(a) * radius + Math.cos(bend) * rest,
    ];
  });
  return [
    matte('#d8382b', cup),
    gloss('#c0752a', soup),
    ...tangle,
    gloss('#f1ece0', foil),
    gloss('#f1ece0', turnedOver(foil)),
    print('noodleBowl', curved(lip - 0.0022, foot + 0.0074, 0.02, h - 0.014, 1.75, fine ? 10 : 4)),
  ];
};

/** A ribbed steel tin, a paper label, a ring to pull. */
export const beans: FoodMaker = (fine) => {
  const [r, h] = [0.056, 0.146];
  const around = fine ? 26 : 9;
  const can: Outline = fine
    ? [
        [0, 0.004],
        [r - 0.005, 0.004],
        [r, 0],
        [r + 0.002, 0.004],
        [r - 0.001, 0.009],
        [r - 0.001, h - 0.009],
        [r + 0.002, h - 0.004],
        [r, h],
        [r - 0.005, h - 0.005],
        [r - 0.013, h - 0.005],
        [r - 0.016, h - 0.0035],
        [0, h - 0.0035],
      ]
    : [
        [0, 0],
        [r, 0],
        [r, h],
        [0, h],
      ];
  const pull: Piece[] = fine
    ? [
        gloss(
          '#b9c0c7',
          strand(
            [
              [0, h + 0.0005, 0.006],
              [0.012, h + 0.001, 0.015],
              [0, h + 0.002, 0.027],
              [-0.012, h + 0.001, 0.015],
              [0, h + 0.0005, 0.006],
            ],
            0.0019,
            14,
            4,
          ),
        ),
        gloss('#b9c0c7', bevelled([0.011, 0.003, 0.016], 0.001, [0, h - 0.0015, 0], false)),
      ]
    : [];
  return [
    gloss(STEEL, turned(can, around)),
    matte('#1f7f78', curved(r + 0.0004, r + 0.0004, 0.0105, h - 0.0105, Math.PI * 2, around)),
    ...pull,
    print('beans', curved(r + 0.001, r + 0.001, 0.0105, h - 0.0105, 2.1, fine ? 12 : 4)),
  ];
};

/** Jam, under a gingham lid. */
export const jam: FoodMaker = (fine) => {
  const around = fine ? 24 : 8;
  const body: Outline = [
    [0, 0.003],
    [0.046, 0],
    [0.054, 0.012],
    [0.054, 0.088],
    [0.047, 0.106],
    [0.043, 0.112],
  ];
  const fruit: Outline = [
    [0, 0.006],
    [0.044, 0.005],
    [0.0505, 0.014],
    [0.0505, 0.086],
    [0.043, 0.102],
    [0, 0.102],
  ];
  const lid = (from: number, to: number): BufferGeometry =>
    curved(0.0495, 0.0495, from, to, Math.PI * 2, around);
  const cloth = lid(0.112, 0.131);
  const uv = cloth.getAttribute('uv');
  /* The cloth's checks run round the band six times: fold them back and forth to stay on it. */
  for (let i = 0; i < uv.count; i += 1) {
    const t = uv.getX(i) * 6;
    uv.setXY(i, Math.abs((t % 2) - 1), uv.getY(i) * 0.33);
  }
  const top = turned(
    [
      [0.0495, 0.131],
      [0.047, 0.1335],
      [0, 0.1335],
    ],
    around,
  );
  const [spot, over] = [top.getAttribute('position'), top.getAttribute('uv')];
  for (let i = 0; i < over.count; i += 1) {
    over.setXY(i, spot.getX(i) / 0.1 + 0.5, spot.getZ(i) / 0.1 + 0.5);
  }
  return [
    gloss(
      '#ffffff',
      tinted(turned(fruit, around), (p) =>
        Math.sin(p.x * 90 + p.y * 70) > 0.4 ? '#a3122f' : '#820a22',
      ),
    ),
    ...(fine ? [glass('#d98a9c', turned(body, around))] : []),
    print('gingham', cloth),
    print('gingham', top),
    print('jam', curved(0.0546, 0.0546, 0.022, 0.078, 1.5, fine ? 8 : 3)),
  ];
};

/** A bottle of orange, pressed while you waited. */
export const juice: FoodMaker = (fine) => {
  const around = fine ? 22 : 7;
  const body: Outline = [
    [0, 0.004],
    [0.046, 0],
    [0.052, 0.01],
    [0.052, 0.05],
    [0.048, 0.062],
    [0.048, 0.138],
    [0.052, 0.15],
    [0.049, 0.174],
    [0.025, 0.212],
    [0.022, 0.232],
  ];
  const fill: Outline = [
    [0, 0.007],
    [0.043, 0.006],
    [0.049, 0.013],
    [0.049, 0.05],
    [0.0455, 0.062],
    [0.0455, 0.138],
    [0.049, 0.15],
    [0.046, 0.172],
    [0.029, 0.198],
    [0, 0.198],
  ];
  const cap: Outline = [
    [0.0225, 0.224],
    [0.026, 0.226],
    [0.026, 0.25],
    [0.0235, 0.253],
    [0, 0.253],
  ];
  return [
    gloss('#f79a1e', turned(fill, around)),
    ...(fine ? [glass('#f6b863', turned(body, around))] : []),
    gloss('#2c8a4b', turned(cap, fine ? 18 : 7)),
    matte(CREAM, curved(0.049, 0.049, 0.066, 0.134, Math.PI * 2, around)),
    print('juice', curved(0.0496, 0.0496, 0.066, 0.134, 1.7, fine ? 9 : 4)),
  ];
};

/** The folded pail every takeaway comes home in, with its wire. */
export const pail: FoodMaker = (fine) => {
  const [foot, lip, h] = [0.045, 0.066, 0.108];
  const paper = '#f7f0e2';
  const taper = (v: number): number => foot + (lip - foot) * v;
  const body = pushed(bevelled([1, h, 1], 0.006, [0, h / 2, 0], fine), (p) => {
    const half = taper(p.y / h);
    const pull = (v: number): number => Math.sign(v) * (Math.abs(v) - 0.5 + half);
    p.set(pull(p.x), p.y, pull(p.z));
  });
  const leaf = (deep: number, lift: number, tilt: number, turn: number, colour: string): Piece =>
    matte(
      colour,
      sheet(fine ? 4 : 1, fine ? 4 : 1, (u, v) => {
        const narrow = 1 - 0.3 * v ** 2;
        return [(u - 0.5) * lip * 1.96 * narrow, Math.sin(v * Math.PI) * 0.003, -v * deep];
      })
        .rotateX(tilt)
        .translate(0, h + lift, lip - 0.002)
        .rotateY(turn),
    );
  const wire = strand(
    [
      [-lip - 0.002, h * 0.84, 0],
      [-lip * 1.03, h * 1.2, 0.004],
      [-lip * 0.62, h * 1.6, 0.01],
      [0, h * 1.72, 0.013],
      [lip * 0.62, h * 1.6, 0.01],
      [lip * 1.03, h * 1.2, 0.004],
      [lip + 0.002, h * 0.84, 0],
    ],
    0.0021,
    fine ? 24 : 8,
    fine ? 5 : 3,
  );
  const front = sheet(1, 1, (u, v) => {
    const half = taper(0.03 + v * 0.94) - 0.004;
    return [(u - 0.5) * 2 * half, h * (0.03 + v * 0.94), half + 0.0047];
  });
  const other = front.clone().rotateY(Math.PI);
  return [
    matte(paper, body),
    leaf(0.064, 0, 0.16, Math.PI / 2, '#efe6d3'),
    leaf(0.064, 0.0004, 0.16, -Math.PI / 2, '#efe6d3'),
    leaf(0.082, 0.001, 0.2, Math.PI, '#f3ebdb'),
    leaf(0.092, 0.002, 0.26, 0, '#fbf6ea'),
    gloss('#b8bec6', wire),
    print('pail', front),
    ...(fine ? [print('pail', other)] : []),
  ];
};
