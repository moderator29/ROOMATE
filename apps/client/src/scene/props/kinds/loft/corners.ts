/**
 * The living room's two other places: the long table by the windows with
 * somebody's puzzle on it and no two chairs alike, and the games corner
 * under the mill clock. And the hall's one wall, seen past them.
 */

import { BufferAttribute, BufferGeometry, Color } from 'three';
import type { InteriorObjectDef } from '@roomate/content';
import { ball, box, cylinder, lathe, soft, tube, type Part, type Vec3 } from '../../shapes.tsx';
import { C, CLOTH, GLOSS, made, stock, stuffed, TIMBER } from './kit.ts';

/** The puzzle: how many pieces across and down, and one piece's side in metres. */
const PUZZLE = { across: 16, down: 11, piece: 0.036 } as const;

/** What the picture will be, at a point of it: a low sun, two hills and a lake. */
function pictureAt(u: number, v: number): string {
  const far = 0.52 + 0.1 * Math.sin(u * 5 + 0.6);
  const near = 0.7 + 0.08 * Math.sin(u * 7 + 2.4);
  if (v > near) return '#3f6f5c';
  if (v > far) return u > 0.3 && u < 0.72 ? '#6fa3b8' : '#5d7f86';
  if (Math.hypot((u - 0.62) * 1.4, v - 0.34) < 0.13) return '#f2cf6a';
  return v > 0.3 ? '#e39a63' : '#c9695a';
}

/** Every piece laid so far in one shape: the edges first, as anybody would, and in from one corner. */
const LAID_PIECES = ((): BufferGeometry => {
  const { across, down, piece } = PUZZLE;
  const next = stock(311);
  const positions: number[] = [];
  const colours: number[] = [];
  const colour = new Color();
  const lay = (x: number, z: number, turn: number, u: number, v: number): void => {
    const half = piece * 0.475;
    const cos = Math.cos(turn) * half;
    const sin = Math.sin(turn) * half;
    const y = 0.003 + next() * 0.0006;
    const at = [
      [-cos - sin, -cos + sin],
      [-cos + sin, cos + sin],
      [cos + sin, cos - sin],
      [cos - sin, -cos - sin],
    ];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [dx = 0, dz = 0] = at[i] ?? [];
      positions.push(x + dx, y, z + dz);
    }
    colour.set(pictureAt(u, v)).multiplyScalar(0.92 + next() * 0.16);
    for (let i = 0; i < 6; i += 1) colours.push(colour.r, colour.g, colour.b);
  };
  for (let j = 0; j < down; j += 1) {
    for (let i = 0; i < across; i += 1) {
      const edge = i === 0 || j === 0 || i === across - 1 || j === down - 1;
      const started = i + j * 1.4 < 8.5 || (i > 9 && i < 13 && j > 2 && j < 6);
      /* One piece of the edge is missing. The cat has it. */
      if (i === 11 && j === down - 1) continue;
      if (!edge && !started) continue;
      lay(
        (i - (across - 1) / 2) * piece,
        (j - (down - 1) / 2) * piece,
        0,
        i / (across - 1),
        j / (down - 1),
      );
    }
  }
  /* The rest, turned face up and half sorted by colour, beside it. */
  for (let k = 0; k < 46; k += 1) {
    const sorted = k % 3;
    const u = next();
    const v = [0.15, 0.6, 0.92][sorted] ?? 0.5;
    lay(0.44 + sorted * 0.13 + (next() - 0.5) * 0.11, (next() - 0.5) * 0.34, next() * 3, u, v);
  }
  const geometry = new BufferGeometry();
  const count = positions.length / 3;
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(count * 2), 2));
  geometry.computeVertexNormals();
  return geometry;
})();

/** A long plank table on trestles, the puzzle at one end and its box stood up to copy from. */
export function puzzleTable(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const planks = 4;
  const parts: Part[] = Array.from({ length: planks }, (_, i) =>
    box(
      i % 2 === 0 ? C.oak : '#9d7349',
      [0, h - 0.022, -d / 2 + ((i + 0.5) * d) / planks],
      [w - (i % 3) * 0.012, 0.044, d / planks - 0.005],
      TIMBER,
    ),
  );
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.34);
    parts.push(
      box(C.walnut, [x, h - 0.065, 0], [0.07, 0.045, d - 0.1], TIMBER),
      box(C.walnut, [x, 0.16, 0], [0.035, 0.04, d - 0.24], TIMBER),
      ...[-1, 1].flatMap((side) =>
        [-1, 1].map((lean) =>
          box(
            C.walnut,
            [x + lean * 0.06, (h - 0.06) / 2, side * (d / 2 - 0.13)],
            [0.042, h - 0.04, 0.042],
            { ...TIMBER, turn: [0, 0, -lean * 0.2] },
          ),
        ),
      ),
    );
  }
  parts.push(box(C.walnut, [0, 0.16, 0], [w - 0.68, 0.035, 0.03], TIMBER));
  const px = -0.36;
  parts.push(
    made('#ffffff', [px, h, 0.04], LAID_PIECES, { turn: [0, 0.04, 0] }),
    /* The lid, stood against a tin so the picture can be seen. */
    box('#c9695a', [px + 0.06, h + 0.1, -0.29], [0.3, 0.2, 0.04], { turn: [-0.24, 0.12, 0] }),
    box('#6fa3b8', [px + 0.063, h + 0.082, -0.262], [0.27, 0.09, 0.012], {
      turn: [-0.24, 0.12, 0],
    }),
    cylinder('#f2cf6a', [px + 0.1, h + 0.145, -0.276], [0.03, 0.03, 0.012], {
      turn: [Math.PI / 2 - 0.24, 0.12, 0],
    }),
    /* A teapot nobody has washed, and a cup each side of the argument. */
    lathe(
      C.glaze,
      [0.72, h, -0.2],
      [
        [0.05, 0],
        [0.082, 0.03],
        [0.086, 0.065],
        [0.05, 0.105],
        [0.014, 0.115],
        [0.014, 0.13],
        [0.001, 0.132],
      ],
      { ...GLOSS, sides: 16 },
    ),
    tube(
      C.glaze,
      [0.72, h, -0.2],
      [
        [0.07, 0.045, 0],
        [0.115, 0.07, 0],
        [0.13, 0.11, 0],
      ],
      0.011,
      { ...GLOSS, sides: 6 },
    ),
    tube(
      C.brass,
      [0.72, h, -0.2],
      [
        [-0.07, 0.085, 0],
        [-0.13, 0.075, 0],
        [-0.12, 0.03, 0],
        [-0.08, 0.025, 0],
      ],
      0.006,
      { ...GLOSS, sides: 5 },
    ),
    ...(
      [
        [0.52, 0.12, C.rust],
        [-0.98, -0.08, C.cream],
      ] as const
    ).map(([x, z, colour]) =>
      lathe(
        colour,
        [x, h, z],
        [
          [0.026, 0],
          [0.036, 0.02],
          [0.037, 0.065],
          [0.032, 0.065],
          [0.028, 0.012],
          [0.001, 0.01],
        ],
        { ...GLOSS, sides: 12 },
      ),
    ),
    box(C.paper, [0.86, h + 0.004, 0.14], [0.15, 0.004, 0.21], { turn: [0, 0.4, 0] }),
    box(C.file, [0.9, h + 0.01, 0.1], [0.012, 0.01, 0.13], { turn: [0, -0.5, 0] }),
  );
  return parts;
}

type Chair = 'spindle' | 'school' | 'stool' | 'café';

/** Which chair is which, off the object's own name: no two at the table match. */
const CHAIR_OF: Readonly<Record<string, Chair>> = {
  'loft/chair-spindle': 'spindle',
  'loft/chair-school': 'school',
  'loft/chair-stool': 'stool',
  'loft/chair-cafe': 'café',
};

/** One of the odd chairs, its front to +z, the seat at `SEAT` for all four. */
export function oddChair(o: InteriorObjectDef): Part[] {
  const seat = 0.3;
  const { width: w, depth: d, height: h } = o;
  const kind = CHAIR_OF[o.kit ?? ''] ?? 'spindle';
  const legs = (colour: string, r: number, splay: number, extra = TIMBER): Part[] =>
    [-1, 1].flatMap((x) =>
      [-1, 1].map((z) =>
        cylinder(
          colour,
          [x * (w / 2 - 0.045), seat / 2 - 0.01, z * (d / 2 - 0.045)],
          [r, r * 0.72, seat - 0.02],
          { ...extra, turn: [z * splay, 0, -x * splay] },
        ),
      ),
    );
  if (kind === 'stool') {
    return [
      lathe(
        C.walnut,
        [0, seat - 0.045, 0],
        [
          [0.02, 0],
          [w * 0.47, 0.006],
          [w * 0.5, 0.024],
          [w * 0.46, 0.045],
          [0.001, 0.038],
        ],
        { ...TIMBER, sides: 18 },
      ),
      ...legs(C.walnut, 0.019, 0.14),
    ];
  }
  if (kind === 'school') {
    return [
      soft('#b3512f', [0, seat - 0.014, 0.01], [w - 0.02, 0.028, d - 0.03], 0.012),
      soft('#b3512f', [0, h - 0.1, -d / 2 + 0.035], [w - 0.05, 0.17, 0.024], 0.011, {
        turn: [-0.14, 0, 0],
      }),
      ...legs(C.iron, 0.011, 0.06, {}),
      ...[-1, 1].map((x) =>
        tube(
          C.iron,
          [x * (w / 2 - 0.05), 0, 0],
          [
            [0, seat - 0.02, -d / 2 + 0.1],
            [0, seat + 0.04, -d / 2 + 0.065],
            [0, h - 0.05, -d / 2 + 0.02],
          ],
          0.01,
        ),
      ),
    ];
  }
  if (kind === 'café') {
    const hoop = Array.from({ length: 9 }, (_, i): Vec3 => {
      const t = (i / 8) * Math.PI;
      return [
        Math.cos(t) * (w / 2 - 0.035),
        seat + Math.sin(t) ** 0.8 * (h - seat - 0.02),
        -d / 2 + 0.04 - Math.sin(t) * 0.05,
      ];
    });
    return [
      lathe(
        '#c9a05e',
        [0, seat - 0.03, 0.01],
        [
          [0.001, 0.004],
          [w * 0.46, 0.004],
          [w * 0.48, 0.016],
          [w * 0.45, 0.03],
          [0.001, 0.026],
        ],
        { sides: 18 },
      ),
      tube(C.walnutDark, [0, 0, 0], hoop, 0.013, { ...TIMBER, sides: 6 }),
      tube(
        C.walnutDark,
        [0, 0, 0],
        hoop.map(([x, y, z]): Vec3 => [x * 0.62, seat + (y - seat) * 0.72, z + 0.004]),
        0.009,
        { ...TIMBER, sides: 5 },
      ),
      ...legs(C.walnutDark, 0.016, 0.08),
    ];
  }
  const rungs = 6;
  return [
    soft(C.glaze, [0, seat - 0.018, 0.005], [w, 0.036, d - 0.02], 0.016, { smooth: true }),
    soft(C.glaze, [0, h - 0.03, -d / 2 + 0.008], [w - 0.01, 0.052, 0.028], 0.013, {
      turn: [-0.12, 0, 0],
    }),
    ...Array.from({ length: rungs }, (_, i) =>
      cylinder(
        C.glaze,
        [(i / (rungs - 1) - 0.5) * (w - 0.08), (seat + h) / 2 - 0.02, -d / 2 + 0.028],
        [0.0075, 0.0085, h - seat - 0.03],
        { turn: [-0.12, 0, 0] },
      ),
    ),
    ...legs(C.glaze, 0.018, 0.15, {}),
  ];
}

/** The big screen on the record cabinet, and the console beside its foot. What plays on it is `KitLife`'s. */
export function bigScreen(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const mid = 0.055 + (h - 0.1) / 2;
  return [
    soft('#17181b', [0, mid, 0], [w, h - 0.05, 0.04], 0.012),
    box('#17181b', [0, 0.012, 0], [w * 0.4, 0.024, 0.2]),
    box('#17181b', [0, 0.04, -0.01], [0.1, 0.05, 0.03]),
    soft('#2a2c31', [w * 0.36, 0.022, 0.06], [0.24, 0.044, 0.17], 0.01),
    box('#7fd0a0', [w * 0.36 + 0.09, 0.024, 0.147], [0.012, 0.004, 0.002], { surface: 'glow' }),
  ];
}

/**
 * A round-shouldered fridge in cream, everybody's notes on it. Its door is a
 * part of its own on a hinge, so it opens (`PropAnimator`), and there is
 * something to see when it does: a light, three shelves and slim pickings.
 */
export function roundFridge(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const front = d / 2;
  const cream = '#e4d8bd';
  const split = h * 0.68;
  const door = { node: 'door', pivot: [-w / 2 + 0.01, 0, front - 0.085] as Vec3 };
  const glossy = { ...GLOSS, smooth: true };
  const inside = front - 0.088;
  const note = (
    colour: string,
    at: readonly [number, number],
    size: readonly [number, number],
    lean: number,
  ): Part =>
    box(colour, [at[0], at[1], front - 0.013], [size[0], size[1], 0.003], {
      ...door,
      turn: [0, 0, lean],
    });
  return [
    soft(cream, [0, h / 2 + 0.03, -0.045], [w, h - 0.06, d - 0.1], 0.09, glossy),
    box(C.iron, [0, 0.02, 0], [w - 0.1, 0.04, d - 0.1]),
    /* The freezer stays shut: nobody has seen in there since spring. */
    soft(
      cream,
      [0, (h + split) / 2 + 0.005, front - 0.05],
      [w - 0.02, h - split - 0.05, 0.07],
      0.032,
      glossy,
    ),
    soft(C.brass, [w / 2 - 0.08, split + 0.13, front], [0.026, 0.17, 0.03], 0.01, GLOSS),
    /* The cold side, lit. */
    box('#fff4dc', [0, split / 2 + 0.05, inside], [w - 0.12, split - 0.16, 0.004], {
      surface: 'glow',
    }),
    ...[0.32, 0.55, 0.78].map((y) =>
      box('#cfd8d6', [0, y * split + 0.03, inside + 0.022], [w - 0.13, 0.008, 0.04], GLOSS),
    ),
    ...(
      [
        ['#f4f1e8', -0.19, 0.55, 0.05, 0.13],
        ['#b3512f', -0.08, 0.55, 0.045, 0.07],
        [C.ochre, 0.13, 0.32, 0.09, 0.05],
        ['#7d8a4e', -0.12, 0.32, 0.06, 0.09],
        [C.velvet, 0.18, 0.78, 0.05, 0.1],
      ] as const
    ).map(([colour, x, shelf, wide, tall]) =>
      box(colour, [x, shelf * split + 0.034 + tall / 2, inside + 0.024], [wide, tall, 0.034]),
    ),
    /* The door, and what has been stuck to it. */
    soft(cream, [0, split / 2 + 0.05, front - 0.05], [w - 0.02, split - 0.06, 0.07], 0.032, {
      ...glossy,
      ...door,
    }),
    soft(C.brass, [w / 2 - 0.08, split - 0.16, front], [0.026, 0.17, 0.03], 0.01, {
      ...GLOSS,
      ...door,
    }),
    note(C.ochre, [-0.06, split - 0.2], [0.13, 0.13], 0.08),
    note(C.paper, [-0.19, split - 0.34], [0.14, 0.2], -0.06),
    note('#8fb3c0', [0.05, split - 0.4], [0.12, 0.11], -0.12),
  ];
}

/** A bean bag with somebody's shape still in it. */
export function beanBag(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const colour = o.kit === 'loft/bean-bag-rust' ? C.rust : C.velvet;
  return [
    stuffed(colour, [0, h * 0.29, 0.02], [w, h * 0.58, d], {
      round: h * 0.28,
      puff: 0.05,
      detail: 9,
      shade: 0.55,
    }),
    stuffed(
      colour,
      [0, h * 0.62, -d * 0.2],
      [w * 0.82, h * 0.66, d * 0.5],
      { round: h * 0.24, puff: 0.05, detail: 8, shade: 0.45 },
      [-0.3, 0, 0],
    ),
    ball(colour, [0, h * 0.97, -d * 0.31], 0.03, CLOTH),
  ];
}

/** A crate of records on the floor, flicked through and left. */
export function recordCrate(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const next = stock(77);
  const sleeves = [C.rust, C.velvet, C.ochre, C.cream, C.plum, '#6d7a80', '#4b4a52'];
  const parts: Part[] = [box(C.walnutDark, [0, 0.012, 0], [w, 0.02, d], TIMBER)];
  for (const y of [0.06, 0.15]) {
    for (const s of [-1, 1]) {
      parts.push(
        box(C.oak, [(s * w) / 2, y, 0], [0.014, 0.07, d], TIMBER),
        box(C.oak, [0, y, (s * d) / 2], [w, 0.07, 0.014], TIMBER),
      );
    }
  }
  for (let i = 0; i < 13; i += 1) {
    const z = -d / 2 + 0.03 + i * ((d - 0.06) / 13);
    parts.push(
      box(sleeves[Math.floor(next() * 7)] ?? C.cream, [0, h / 2 + 0.01, z], [0.3, 0.29, 0.007], {
        turn: [i < 6 ? -0.18 : 0.2, 0, 0],
      }),
    );
  }
  return parts;
}

/** The hall's rail of pegs: a coat each, a scarf, and one peg with a tie on it. */
export function coatRail(o: InteriorObjectDef): Part[] {
  const { width: w } = o;
  const top = o.height;
  const parts: Part[] = [
    box(C.walnut, [0, top - 0.05, 0.014], [w, 0.1, 0.028], TIMBER),
    box(C.walnut, [0, top + 0.02, 0.09], [w, 0.024, 0.2], TIMBER),
  ];
  const coats = [
    { colour: C.ochre, long: 0.62, wide: 0.13 },
    { colour: '#39506b', long: 0.5, wide: 0.12 },
    { colour: C.rust, long: 0.7, wide: 0.135 },
    { colour: C.plum, long: 0.56, wide: 0.12 },
  ] as const;
  coats.forEach(({ colour, long, wide }, i) => {
    const x = -w / 2 + ((i + 0.5) * w) / coats.length;
    const y = top - 0.07;
    parts.push(
      cylinder(C.brass, [x, y, 0.055], [0.009, 0.009, 0.07], {
        ...GLOSS,
        turn: [Math.PI / 2, 0, 0],
      }),
      lathe(
        colour,
        [x, y - long, 0.1],
        [
          [wide * 1.02, 0],
          [wide, long * 0.3],
          [wide * 0.88, long * 0.72],
          [wide * 0.72, long * 0.88],
          [0.03, long],
        ],
        { ...CLOTH, sides: 20, folds: [6, 0.09], scale: [1, 1, 0.62] },
      ),
      ...[-1, 1].map((s) =>
        cylinder(colour, [x + s * wide * 0.92, y - long * 0.42, 0.1], [0.032, 0.04, long * 0.58], {
          ...CLOTH,
          turn: [0, 0, s * 0.14],
        }),
      ),
    );
  });
  return parts;
}

/** A tall mirror in a thin brass frame, leaning a little. The glass takes the hall's own light. */
export function hallMirror(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    soft(C.brass, [0, h / 2, 0.012], [w, h, 0.03], 0.012, GLOSS),
    box('#4c635a', [0, h / 2, 0.0285], [w - 0.05, h - 0.05, 0.002], GLOSS),
  ];
}

/** A raccoon's bicycle, leant on the wall: two wheels, a frame, a basket and a bell. */
export function hallBike(o: InteriorObjectDef): Part[] {
  const { width: w } = o;
  const r = 0.25;
  const back: Vec3 = [-w / 2 + r, r, 0];
  const front: Vec3 = [w / 2 - r, r, 0];
  const paint = C.glaze;
  const seat: Vec3 = [-0.17, 0.52, 0];
  const crank: Vec3 = [-0.06, 0.22, 0];
  const head: Vec3 = [0.25, 0.58, 0];
  const rod = (from: Vec3, to: Vec3, thick = 0.012, colour: string = paint): Part =>
    tube(
      colour,
      [0, 0, 0],
      [from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], to],
      thick,
      { sides: 6 },
    );
  const ring = (at: Vec3, radius: number, thick: number, colour: string): Part =>
    tube(
      colour,
      at,
      Array.from({ length: 18 }, (_, i): Vec3 => {
        const a = (i / 18) * Math.PI * 2;
        return [Math.cos(a) * radius, Math.sin(a) * radius, 0];
      }),
      thick,
      { sides: 5, closed: true },
    );
  return [back, front]
    .flatMap((at) => [
      ring(at, r - 0.014, 0.014, '#2a2826'),
      ...Array.from({ length: 5 }, (_, i) =>
        box('#a9a59b', at, [0.0035, (r - 0.02) * 2, 0.0035], { turn: [0, 0, (i / 5) * Math.PI] }),
      ),
    ])
    .concat([
      rod(back, seat),
      rod(back, crank),
      rod(seat, crank, 0.014),
      rod(crank, head, 0.015),
      rod(seat, head, 0.014),
      rod(head, front, 0.013),
      rod(head, [0.23, 0.7, 0], 0.011, C.iron),
      rod(seat, [-0.185, 0.58, 0], 0.011, C.iron),
      soft('#6a4329', [-0.18, 0.595, 0], [0.17, 0.04, 0.09], 0.018),
      tube(
        C.iron,
        [0.23, 0.7, 0],
        [
          [-0.09, 0.02, -0.2],
          [0.02, 0.03, -0.1],
          [0.03, 0.01, 0],
          [0.02, 0.03, 0.1],
          [-0.09, 0.02, 0.2],
        ],
        0.01,
      ),
      lathe(
        '#a87c46',
        [0.4, 0.52, 0],
        [
          [0.08, 0],
          [0.11, 0.13],
          [0.102, 0.13],
          [0.072, 0.01],
        ],
        { sides: 14 },
      ),
      ring(crank, 0.05, 0.006, C.iron),
    ]);
}
