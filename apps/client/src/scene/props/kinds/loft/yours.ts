/**
 * Your room's own pieces, on the day somebody moves in: a bed with a leg
 * made of books, a wardrobe with one door on, a wall painted as far as the
 * paint went, and a colander for a lampshade.
 */

import { BufferAttribute, BufferGeometry, Float32BufferAttribute } from 'three';
import { STAGE_HOME, YOUR_NAME, type InteriorObjectDef } from '@roomate/content';
import { ball, box, cylinder, lathe, soft, tube, type Part, type Vec3 } from '../../shapes.tsx';
import { cloth } from '../../softForms.ts';
import { book, C, CLOTH, GLOSS, leaf, made, stock, stuffed, TIMBER } from './kit.ts';

const PINE = '#c08a55';
const PINE_DARK = '#94653a';
const PAINT = '#4a6878';
const SHEET = '#efe7d8';
const MUSTARD = '#c8923a';
const CARD = '#b98a5c';
const CARD_DARK = '#8d6540';
const TAPE = '#d9b98c';

const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

/** A grid of points pushed into shape, with the shade each one stands in. */
function sheet(
  across: number,
  down: number,
  at: (u: number, v: number) => { readonly p: Vec3; readonly lit: number },
): BufferGeometry {
  const positions: number[] = [];
  const colours: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= down; j += 1) {
    for (let i = 0; i <= across; i += 1) {
      const { p, lit } = at(i / across, j / down);
      positions.push(...p);
      colours.push(lit, lit, lit);
      uvs.push(p[0] + p[1] * 0.4, p[2] + p[1]);
      if (i === across || j === down) continue;
      const a = j * (across + 1) + i;
      index.push(a, a + across + 1, a + 1, a + 1, a + across + 1, a + across + 2);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * A duvet somebody has slept under once: full in its quilting, slack at the
 * sides, pulled further over on one of them. `long` runs from the fold to the
 * foot; the mattress's top is y 0 and the fold's middle is the origin.
 */
function duvet(wide: number, long: number, drop: number): BufferGeometry {
  const full = 0.062;
  return sheet(30, 30, (u, v) => {
    const pulled = 0.05 * Math.sin(v * 2.4 + 0.4);
    const s = (u - 0.5) * (wide + drop * 2) + pulled;
    const over = Math.max(0, Math.abs(s) - wide / 2);
    const side = Math.sign(s);
    const bend = smooth(over / 0.09);
    const foot = Math.max(0, v - 0.93) / 0.07;
    const z = v * long;
    /* The quilting: four across and five down, softened, and the creases over it. */
    const quilt = Math.abs(Math.sin(u * Math.PI * 5)) * Math.abs(Math.sin(v * Math.PI * 5));
    const crease =
      Math.sin(u * 9 + v * 13) * 0.45 +
      Math.sin(u * 21 - v * 8 + 1.3) * 0.3 +
      Math.sin(v * 27 + u * 5) * 0.25;
    const puff = full * (0.55 + 0.45 * Math.sqrt(quilt)) + crease * 0.011;
    const hem = 0.018 * Math.sin(v * 19 + side) * smooth(over / drop);
    const x =
      side * Math.min(Math.abs(s), wide / 2) + side * bend * (0.035 + puff * 0.5) + side * hem;
    const y = puff * (1 - bend * 0.8) - Math.max(0, over - 0.03) - foot * foot * 0.12;
    const lit = (0.8 + 0.2 * Math.sqrt(quilt) + crease * 0.05) * (1 - 0.42 * smooth(over / drop));
    return { p: [x, y, z + foot * 0.03], lit };
  });
}

/** The bed: slatted pine, good linen, and `Volumes I to IV` where the fourth leg should be. */
export function yourBed(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: top } = o;
  const rail = 0.17;
  const parts: Part[] = [
    ...[-1, 1].map((s) => box(PINE, [s * (w / 2 - 0.02), rail, 0], [0.04, 0.12, d - 0.04], TIMBER)),
    box(PINE, [0, rail, d / 2 - 0.03], [w, 0.12, 0.04], TIMBER),
    /* The headboard: five boards with daylight between them, between two posts. */
    ...[-1, 1].map((s) =>
      box(PINE_DARK, [s * (w / 2 - 0.03), 0.44, -d / 2 + 0.03], [0.06, 0.88, 0.06], TIMBER),
    ),
    ...[0, 1, 2].map((i) =>
      box(PINE, [0, 0.5 + i * 0.15, -d / 2 + 0.03], [w - 0.1, 0.11, 0.028], TIMBER),
    ),
    box(PINE_DARK, [-w / 2 + 0.05, 0.07, d / 2 - 0.05], [0.06, 0.14, 0.06], TIMBER),
    ...(
      [
        [C.rust, 0.034, 0.05],
        [C.slate, 0.03, -0.16],
        [C.ochre, 0.038, 0.1],
      ] as const
    ).reduce<{ y: number; parts: Part[] }>(
      (stack, [colour, tall, turn]) => ({
        y: stack.y + tall,
        parts: [
          ...stack.parts,
          soft(colour, [w / 2 - 0.1, stack.y + tall / 2, d / 2 - 0.09], [0.24, tall, 0.18], 0.006, {
            turn: [0, turn, 0],
          }),
          box(
            C.paper,
            [w / 2 - 0.1, stack.y + tall / 2, d / 2 - 0.09],
            [0.232, tall * 0.7, 0.186],
            {
              turn: [0, turn, 0],
            },
          ),
        ],
      }),
      { y: 0.004, parts: [] },
    ).parts,
    stuffed(SHEET, [0, top - 0.09, 0.02], [w - 0.03, 0.18, d - 0.1], {
      round: 0.05,
      puff: 0.006,
      detail: 9,
      shade: 0.3,
    }),
    /* Two pillows that have never met before. */
    stuffed(
      '#f4eee1',
      [-0.31, top + 0.075, -d / 2 + 0.29],
      [0.58, 0.16, 0.38],
      { puff: 0.035, detail: 9 },
      [-0.34, 0.1, 0.03],
    ),
    stuffed(
      '#7f97a3',
      [0.31, top + 0.07, -d / 2 + 0.32],
      [0.54, 0.15, 0.37],
      { puff: 0.035, detail: 9 },
      [-0.22, -0.16, -0.04],
    ),
  ];
  const fold = -d / 2 + 0.6;
  parts.push(
    {
      ...made(SHEET, [0, top, fold], duvet(w - 0.02, d / 2 - fold - 0.02, 0.21), CLOTH),
      node: 'duvet',
      pivot: [0, 0, 0],
    },
    /* Its turned-back top, lined in blue. */
    {
      ...stuffed(
        '#9db1ba',
        [0.02, top + 0.055, fold + 0.07],
        [w + 0.05, 0.09, 0.3],
        { puff: 0.02, detail: 12, shade: 0.35 },
        [0.04, 0.04, 0],
      ),
      node: 'duvet',
      pivot: [0, 0, 0],
    },
    /* His gran's blanket, over the foot of it. */
    made(
      MUSTARD,
      [0.02, 0, d / 2 - 0.36],
      sheet(26, 10, (u, v) => {
        const s = (u - 0.5) * (w + 0.62);
        const over = Math.max(0, Math.abs(s) - w / 2);
        const side = Math.sign(s);
        const bend = smooth(over / 0.1);
        const ruck = Math.sin(u * 17 + v * 5) * 0.012 + Math.sin(u * 7 - v * 11) * 0.012;
        const rib = Math.abs(Math.sin(v * Math.PI * 6));
        return {
          p: [
            side * Math.min(Math.abs(s), w / 2) + side * bend * (0.085 + ruck),
            top + 0.092 + ruck * (1 - bend) - Math.max(0, over - 0.035),
            (v - 0.5) * 0.52 + 0.07 * Math.sin(u * 3.1),
          ],
          lit: (0.72 + 0.3 * rib) * (1 - 0.35 * smooth(over / 0.28)),
        };
      }),
      CLOTH,
    ),
  );
  return parts;
}

/** Upended, and everything a night needs on it: the crate, its charger, its water. */
export function bedsideCrate(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const slat = (y: number): Part[] => [
    box(PINE, [0, y, d / 2 - 0.008], [w, 0.075, 0.014], TIMBER),
    ...[-1, 1].map((s) => box(PINE, [s * (w / 2 - 0.007), y, 0], [0.014, 0.075, d], TIMBER)),
  ];
  return [
    box(PINE, [0, h - 0.008, 0], [w, 0.016, d], TIMBER),
    ...[0.05, 0.16, 0.27].flatMap((y) => slat(y)),
    ...[-1, 1].map((s) =>
      box(PINE_DARK, [s * (w / 2 - 0.03), h / 2, d / 2 - 0.022], [0.04, h - 0.03, 0.014], TIMBER),
    ),
    /* A glass of water, and a phone that has been on 4 percent since the van. */
    lathe(
      '#dfeaec',
      [0.13, h, 0.06],
      [
        [0.001, 0.002],
        [0.024, 0.002],
        [0.029, 0.09],
        [0.026, 0.09],
        [0.022, 0.012],
      ],
      { surface: 'glass', sides: 12 },
    ),
    soft('#1b1d21', [0.06, h + 0.006, 0.12], [0.062, 0.01, 0.125], 0.004, { turn: [0, 0.5, 0] }),
    box('#e2664e', [0.06, h + 0.012, 0.12], [0.03, 0.001, 0.014], {
      surface: 'glow',
      turn: [0, 0.5, 0],
    }),
    tube(
      C.cream,
      [0, 0, 0],
      [
        [0.03, h + 0.006, 0.06],
        [-0.06, h + 0.006, 0.1],
        [-0.19, h + 0.004, 0.13],
        [-0.215, h - 0.08, 0.1],
        [-0.22, 0.05, 0.02],
      ],
      0.0035,
      { sides: 4 },
    ),
  ];
}

/** A workshop lamp, clamped to the crate because a table lamp is in one of the boxes. */
export function clipLamp(o: InteriorObjectDef): Part[] {
  const h = o.height;
  return [
    soft(C.iron, [0, 0.03, 0.02], [0.05, 0.06, 0.05], 0.01),
    tube(
      C.iron,
      [0, 0, 0],
      [
        [0, 0.05, 0],
        [-0.03, h * 0.45, -0.01],
        [0.02, h * 0.8, 0.01],
      ],
      0.008,
      { sides: 6 },
    ),
    lathe(
      C.rust,
      [0.045, h * 0.62, 0.035],
      [
        [0.085, 0],
        [0.078, 0.03],
        [0.034, 0.1],
        [0.02, 0.13],
        [0.001, 0.13],
      ],
      { ...GLOSS, sides: 16, turn: [0.35, 0, 0.5] },
    ),
    ball('#ffe2ad', [0.062, h * 0.62 + 0.012, 0.05], 0.03, { surface: 'glow' }),
  ];
}

/** As far as the paint went: roller strokes up a plaster wall, the last of them dry. */
export function freshPaint(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const next = stock(31);
  const roller = 0.2;
  const count = Math.floor(w / roller);
  const parts: Part[] = [];
  /* A stroke is five threads of nap wide, and each gives out where it likes. */
  const threads = 7;
  for (let i = 0; i < count; i += 1) {
    const from = -w / 2 + i * roller;
    const last = i >= count - 3 ? i - count + 4 : 0;
    const high = last > 0 ? h * (1 - last * 0.2) + next() * 0.12 : h - next() * 0.2;
    const low = last > 0 ? last * 0.16 + next() * 0.14 : 0.12;
    const lean = (next() - 0.5) * 0.02;
    for (let k = 0; k < threads; k += 1) {
      const rounded = 0.055 * ((k - (threads - 1) / 2) / 3) ** 2;
      const top = high - rounded - next() * 0.026;
      const foot = last > 0 ? low + rounded + next() * 0.06 : low;
      const x = from + ((k + 0.5) * roller) / threads;
      parts.push(
        box(
          PAINT,
          [x, (foot + top) / 2, 0.002 + ((i + k) % 3) * 0.0008],
          [roller / threads + 0.016, top - foot, 0.006],
          {
            surface: 'plaster',
            turn: [0, 0, lean],
          },
        ),
      );
    }
  }
  /* Two other blues he was going to choose between. */
  parts.push(
    soft('#7d9aa8', [w / 2 + 0.1, 1.62, 0.004], [0.16, 0.2, 0.006], 0.003, {
      surface: 'plaster',
      turn: [0, 0, 0.05],
    }),
    soft('#8aa08c', [w / 2 + 0.29, 1.6, 0.004], [0.15, 0.19, 0.006], 0.003, {
      surface: 'plaster',
      turn: [0, 0, -0.04],
    }),
  );
  return parts;
}

const SHIRTS = [C.rust, '#e6dcc6', PAINT, MUSTARD, '#7b8d6b', C.plum] as const;

/** Flat-packed until this morning: one door on, one against the side, and what he owns on a rail. */
export function yourWardrobe(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const white = '#e3d9c6';
  const front = d / 2;
  const half = w / 2 - 0.02;
  const panel = (x: number, y: number, size: Vec3, colour: string = white): Part =>
    box(colour, [x, y, 0], size);
  const parts: Part[] = [
    ...[-1, 1].map((s) => panel(s * (w / 2 - 0.012), h / 2, [0.024, h, d])),
    panel(0, h - 0.012, [w, 0.024, d]),
    panel(0, 0.07, [w, 0.024, d]),
    box('#b9a78a', [0, h / 2, -d / 2 + 0.006], [w - 0.03, h - 0.03, 0.01]),
    box(PINE_DARK, [0, 0.03, front - 0.03], [w, 0.06, 0.03], TIMBER),
    cylinder(C.iron, [0, h - 0.18, 0], [0.012, 0.012, w - 0.05], { turn: [0, 0, Math.PI / 2] }),
    /* The door that is on. */
    {
      ...box(white, [-w / 4, h / 2 + 0.03, front + 0.012], [half, h - 0.09, 0.022]),
      node: 'door',
      pivot: [-w / 2 + 0.01, 0, front],
    },
    {
      ...cylinder(C.brass, [-0.05, 0.86, front + 0.035], [0.014, 0.014, 0.025], {
        ...GLOSS,
        turn: [Math.PI / 2, 0, 0],
      }),
      node: 'door',
      pivot: [-w / 2 + 0.01, 0, front],
    },
    /* The door that is not. */
    box(white, [w / 2 + 0.07, h / 2 - 0.05, -0.02], [0.022, h - 0.09, half], {
      turn: [0, 0, 0.055],
    }),
    soft(C.rust, [0.23, 0.14, 0.02], [0.3, 0.1, 0.34], 0.04, { ...CLOTH, smooth: true }),
    soft('#7f97a3', [0.21, 0.235, 0.03], [0.28, 0.08, 0.32], 0.035, { ...CLOTH, smooth: true }),
  ];
  SHIRTS.forEach((colour, i) => {
    const x = 0.02 + i * 0.075;
    parts.push(
      made(
        colour,
        [x, 0, 0],
        cloth(
          [
            [0, h - 0.24, 0],
            [0.006, h - 0.5, 0],
            [0, h - 0.72 - (i % 3) * 0.07, 0],
          ],
          0.36,
          { folds: 3, depth: 0.014, flare: 1.08, steps: 4 },
        ),
        { ...CLOTH, turn: [0, Math.PI / 2 + (i % 2) * 0.08, 0] },
      ),
      tube(
        C.iron,
        [x, h - 0.2, 0],
        [
          [0, 0.03, 0],
          [0, 0.005, 0],
          [0, -0.04, 0.16],
        ],
        0.004,
        { sides: 4 },
      ),
    );
  });
  return parts;
}

/** The leaf of his own door, folded back. The sign on it is written by `YourName`. */
export function yourDoor(o: InteriorObjectDef): Part[] {
  const { width: w, height: h, depth: t } = o;
  const colour = '#5d4632';
  const inset = '#4c3827';
  return [
    box(colour, [0, h / 2 + 0.01, 0], [w, h, t], TIMBER),
    ...[
      [0.42, 0.62],
      [1.46, 0.96],
    ].flatMap(([y = 0, tall = 0]) =>
      [-1, 1].map((s) =>
        soft(inset, [s * w * 0.225, y, t / 2 - 0.004], [w * 0.35, tall, 0.016], 0.006, TIMBER),
      ),
    ),
    soft(
      STAGE_HOME.sign.frame,
      [0, YOUR_NAME.y, t / 2 + 0.012],
      [YOUR_NAME.size[0] + 0.05, YOUR_NAME.size[1] + 0.05, 0.024],
      0.006,
      TIMBER,
    ),
    /* The knob at a raccoon's height, the old one still above it. */
    ball(C.brass, [w / 2 - 0.08, 0.64, t / 2 + 0.035], 0.032, GLOSS),
    cylinder(C.brass, [w / 2 - 0.08, 0.64, t / 2 + 0.01], [0.036, 0.036, 0.012], {
      ...GLOSS,
      turn: [Math.PI / 2, 0, 0],
    }),
    cylinder(C.iron, [w / 2 - 0.08, 1.02, t / 2 + 0.006], [0.03, 0.03, 0.01], {
      turn: [Math.PI / 2, 0, 0],
    }),
  ];
}

/** A box off the van: its corners knocked, taped shut. What it says is written by `YourBoxes`. */
export function movedBox(o: InteriorObjectDef): Part[] {
  const { width: w, height: h, depth: d } = o;
  return [
    soft(CARD, [0, h / 2, 0], [w, h, d], 0.014),
    box(TAPE, [0, h + 0.0015, 0], [0.055, 0.002, d + 0.004]),
    box(TAPE, [0, h - 0.045, d / 2 + 0.0015], [0.055, 0.09, 0.002]),
    box(CARD_DARK, [0, h + 0.001, 0], [w - 0.03, 0.001, 0.003]),
  ];
}

/** One of the boxes, got into: flaps up, wrapping out, the good mug and a trophy for coming fourth. */
export function openBox(o: InteriorObjectDef): Part[] {
  const { width: w, height: h, depth: d } = o;
  const wall = 0.012;
  const next = stock(58);
  const parts: Part[] = [
    ...[-1, 1].map((s) => box(CARD, [s * (w / 2 - wall / 2), h / 2, 0], [wall, h, d])),
    ...[-1, 1].map((s) => box(CARD, [0, h / 2, s * (d / 2 - wall / 2)], [w, h, wall])),
    box(CARD_DARK, [0, 0.01, 0], [w, 0.02, d]),
    box(CARD, [-w / 2 - 0.08, h - 0.015, 0], [0.19, 0.008, d - 0.02], { turn: [0, 0, 0.55] }),
    box(CARD, [w / 2 + 0.07, h - 0.05, 0.01], [0.19, 0.008, d - 0.02], { turn: [0, 0, -0.95] }),
    box(CARD, [0, h - 0.035, d / 2 + 0.07], [w - 0.02, 0.008, 0.18], { turn: [0.8, 0, 0] }),
    box(CARD, [0, h + 0.06, -d / 2 - 0.03], [w - 0.02, 0.008, 0.18], {
      turn: [-0.9 - Math.PI / 5, 0, 0],
    }),
    lathe(
      C.gilt,
      [0.11, h - 0.09, -0.06],
      [
        [0.05, 0],
        [0.018, 0.03],
        [0.014, 0.11],
        [0.07, 0.17],
        [0.085, 0.27],
        [0.078, 0.27],
        [0.02, 0.17],
      ],
      { ...GLOSS, sides: 16, turn: [0.12, 0, -0.2] },
    ),
    lathe(
      '#d9694a',
      [-0.1, h - 0.07, 0.06],
      [
        [0.001, 0],
        [0.042, 0.003],
        [0.046, 0.095],
        [0.04, 0.095],
        [0.036, 0.012],
      ],
      { ...GLOSS, sides: 16, turn: [0.3, 0, 0.5] },
    ),
    ...[C.rust, C.file, MUSTARD].map((colour, i) =>
      book(colour, [-0.16 + i * 0.045, h - 0.05, -0.1], [0.036, 0.24, 0.17], 0.1 + i * 0.05),
    ),
  ];
  /* Crumpled paper. */
  for (let i = 0; i < 9; i += 1) {
    const a = next() * Math.PI * 2;
    parts.push(
      soft(
        '#ddd2bd',
        [Math.cos(a) * w * 0.26, h - 0.1 + next() * 0.05, Math.sin(a) * d * 0.26],
        [0.13, 0.08, 0.11],
        0.03,
        {
          turn: [next() * 3, next() * 3, next() * 3],
        },
      ),
    );
  }
  parts.push(
    soft('#ddd2bd', [w * 0.72, 0.035, d * 0.6], [0.1, 0.07, 0.09], 0.025, {
      turn: [0.4, 0.9, 0.2],
    }),
    soft('#ddd2bd', [-w * 0.55, 0.03, d * 0.86], [0.08, 0.06, 0.08], 0.022, {
      turn: [1.1, 0.2, 0.7],
    }),
  );
  return parts;
}

/** The case he sat on to shut, which has now won: open on the mat, half its clothes out over the side. */
export function suitcase(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const shell = '#a5432f';
  const lining = '#e0cfae';
  const tall = 0.17;
  const lid: Vec3 = [-1.25, 0, 0];
  const lidAt = (y: number, z: number): Vec3 => [
    0,
    tall / 2 + 0.03 + y * Math.cos(0.32) + z * Math.sin(0.32),
    -d / 2 - 0.03 - y * Math.sin(0.32) + z * Math.cos(0.32),
  ];
  const parts: Part[] = [
    soft(shell, [0, 0.02, 0], [w, 0.04, d], 0.018),
    ...[-1, 1].map((s) => soft(shell, [s * (w / 2 - 0.012), tall / 2, 0], [0.024, tall, d], 0.01)),
    ...[-1, 1].map((s) => soft(shell, [0, tall / 2, s * (d / 2 - 0.012)], [w, tall, 0.024], 0.01)),
    box(lining, [0, 0.045, 0], [w - 0.05, 0.01, d - 0.05]),
    soft(shell, lidAt(d / 2, 0), [w, d, 0.05], 0.022, {
      turn: [lid[0] + Math.PI / 2 - 0.64, 0, 0],
    }),
    soft(lining, lidAt(d / 2, 0.03), [w - 0.06, d - 0.06, 0.02], 0.008, {
      turn: [lid[0] + Math.PI / 2 - 0.64, 0, 0],
    }),
    ...[-1, 1].map((s) =>
      box(C.brass, [s * w * 0.3, tall - 0.03, d / 2 + 0.004], [0.05, 0.045, 0.012], GLOSS),
    ),
    tube(
      C.walnutDark,
      [0, tall * 0.6, d / 2],
      [
        [-0.09, 0, 0],
        [-0.075, 0, 0.04],
        [0.075, 0, 0.04],
        [0.09, 0, 0],
      ],
      0.011,
      { sides: 6 },
    ),
  ];
  const fold = (colour: string, at: Vec3, size: Vec3, turn: number): Part =>
    soft(colour, at, size, 0.026, { ...CLOTH, smooth: true, turn: [0, turn, 0] });
  parts.push(
    fold('#e9e0cd', [-0.2, 0.11, -0.04], [0.3, 0.1, 0.36], 0.05),
    fold(PAINT, [-0.19, 0.185, -0.05], [0.28, 0.07, 0.33], -0.07),
    fold(MUSTARD, [0.12, 0.11, -0.1], [0.27, 0.1, 0.24], 0.12),
    fold('#7b8d6b', [0.2, 0.12, 0.12], [0.24, 0.11, 0.2], -0.2),
    /* One leg of his good trousers, making for the door. */
    made(
      '#7f8f9a',
      [0.13, 0, 0.02],
      cloth(
        [
          [0, 0.17, -0.1],
          [0.01, 0.2, 0.16],
          [0.02, 0.17, 0.29],
          [0.03, 0.06, 0.335],
          [0.05, 0.022, 0.42],
          [0.09, 0.018, 0.58],
        ],
        0.17,
        { folds: 2, depth: 0.012, steps: 12 },
      ),
      CLOTH,
    ),
  );
  /* A sock of each. */
  parts.push(
    soft(C.rust, [-0.34, 0.025, d / 2 + 0.16], [0.15, 0.045, 0.07], 0.02, {
      ...CLOTH,
      smooth: true,
      turn: [0, 0.6, 0],
    }),
    soft(C.rust, [-0.265, 0.025, d / 2 + 0.17], [0.09, 0.045, 0.065], 0.02, {
      ...CLOTH,
      smooth: true,
      turn: [0, -0.7, 0],
    }),
  );
  return parts;
}

/** The tin, the tray with the roller asleep in it, and the lid he will tread in. */
export function paintTins(o: InteriorObjectDef): Part[] {
  const h = o.height;
  const tin = (x: number, z: number, r: number, tall: number, paint: string): Part[] => [
    lathe(
      '#b4b7b6',
      [x, 0, z],
      [
        [0.001, 0],
        [r, 0.002],
        [r, 0.008],
        [r * 0.97, 0.012],
        [r * 0.97, tall - 0.014],
        [r, tall - 0.01],
        [r, tall],
        [r * 0.9, tall],
        [r * 0.88, tall - 0.025],
        [0.001, tall - 0.025],
      ],
      { ...GLOSS, sides: 18 },
    ),
    cylinder(paint, [x, tall - 0.02, z], [r * 0.88, r * 0.88, 0.006], GLOSS),
    cylinder('#e9e0cd', [x, tall * 0.5, z], [r * 0.985, r * 0.985, tall * 0.52]),
    soft(paint, [x + r * 0.5, tall * 0.72, z + r * 0.84], [0.024, tall * 0.42, 0.01], 0.005, {
      turn: [0, 0.5, 0],
    }),
  ];
  return [
    ...tin(-0.2, -0.05, 0.085, h * 0.95, PAINT),
    /* The tray. */
    box('#34383b', [0.12, 0.012, 0.01], [0.3, 0.008, 0.26], { turn: [0.1, 0, 0] }),
    ...[-1, 1].map((s) =>
      box('#34383b', [0.12 + s * 0.15, 0.028, 0.01], [0.008, 0.045, 0.26], { turn: [0.1, 0, 0] }),
    ),
    box('#34383b', [0.12, 0.035, -0.115], [0.3, 0.05, 0.008]),
    box(PAINT, [0.12, 0.024, -0.05], [0.28, 0.006, 0.12], GLOSS),
    /* The roller. */
    cylinder(PAINT, [0.12, 0.06, 0.03], [0.032, 0.032, 0.19], { turn: [0, 0, Math.PI / 2] }),
    tube(
      C.iron,
      [0.12, 0.06, 0.03],
      [
        [0.1, 0, 0],
        [0.13, 0, 0.01],
        [0.13, 0.01, 0.06],
        [0, 0.015, 0.1],
        [0, 0.02, 0.14],
      ],
      0.005,
      { sides: 5 },
    ),
    cylinder(C.rust, [0.12, 0.09, 0.24], [0.014, 0.016, 0.14], {
      turn: [Math.PI / 2 - 0.12, 0, 0],
    }),
    /* The lid, wet side up. */
    cylinder('#b4b7b6', [-0.17, 0.006, 0.17], [0.088, 0.088, 0.01], GLOSS),
    cylinder(PAINT, [-0.165, 0.012, 0.168], [0.07, 0.07, 0.003], GLOSS),
  ];
}

/** The wardrobe's other door, its instructions, and three screws that were in no picture. */
export function flatPack(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const white = '#c9b48f';
  const paper = '#f3ede0';
  const next = stock(9);
  const page = (x: number, turn: number): Part[] => [
    box(paper, [x, 0.036, 0.12], [0.2, 0.003, 0.28], { turn: [0, turn, 0.05 * Math.sign(x)] }),
    ...[0, 1, 2].map((i) =>
      box(
        i === 1 ? C.rust : C.slate,
        [x - 0.01, 0.039, 0.03 + i * 0.09],
        [0.13 - i * 0.02, 0.002, i === 1 ? 0.05 : 0.012],
        { turn: [0, turn, 0.05 * Math.sign(x)] },
      ),
    ),
  ];
  return [
    soft(white, [0, 0.017, 0], [w, 0.026, d], 0.006, TIMBER),
    ...[-0.33, 0.33].map((k) =>
      cylinder(C.iron, [w / 2 - 0.05, 0.031, k * d], [0.02, 0.02, 0.003]),
    ),
    ...page(-0.1, 0.24),
    ...page(0.1, 0.24),
    tube(
      C.iron,
      [0.1, 0.037, -0.36],
      [
        [-0.07, 0, 0],
        [0.05, 0, 0.02],
        [0.062, 0, 0.034],
        [0.05, 0, 0.07],
      ],
      0.006,
      { sides: 6 },
    ),
    ...Array.from({ length: 6 }, (_, i) =>
      cylinder(
        C.brass,
        [w * 0.5 + 0.1 + next() * 0.24, 0.009, -0.1 + i * 0.1 + next() * 0.07],
        [0.007, 0.003, 0.05],
        { ...GLOSS, turn: [Math.PI / 2, next() * 6, 0] },
      ),
    ),
  ];
}

/** The good mug, on the newspaper it was wrapped in, with its handle beside it and the glue out. */
export function goodMug(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const news = '#ddd6c6';
  const ink = '#8b8579';
  const next = stock(4);
  const page = (s: number): Part[] => [
    box(news, [s * w * 0.245, 0.006, 0], [w * 0.49, 0.003, d], { turn: [0, 0, s * 0.035] }),
    box(C.slate, [s * w * 0.245, 0.0085 + 0.002, -d * 0.4], [w * 0.4, 0.001, d * 0.07], {
      turn: [0, 0, s * 0.035],
    }),
    ...Array.from({ length: 16 }, (_, i) => {
      const column = i % 2;
      return box(
        ink,
        [
          s * w * 0.245 + (column - 0.5) * w * 0.21,
          0.0105,
          -d * 0.28 + Math.floor(i / 2) * d * 0.085,
        ],
        [w * (0.13 + next() * 0.05), 0.001, 0.007],
        { turn: [0, 0, s * 0.035] },
      );
    }),
  ];
  const glaze = '#2f7f86';
  return [
    ...page(-1),
    ...page(1),
    lathe(
      glaze,
      [-0.06, 0.012, 0.02],
      [
        [0.001, 0],
        [0.046, 0.003],
        [0.052, 0.105],
        [0.046, 0.105],
        [0.042, 0.014],
        [0.001, 0.012],
      ],
      { ...GLOSS, sides: 20 },
    ),
    lathe(
      '#f1e6cf',
      [-0.06, 0.05, 0.02],
      [
        [0.0505, 0],
        [0.0518, 0.026],
      ],
      { ...GLOSS, sides: 20 },
    ),
    /* Where the handle was. */
    ...[0.035, 0.085].map((y) => ball('#f1e6cf', [-0.012, y, 0.034], 0.0085)),
    tube(
      glaze,
      [0.09, 0.02, 0.07],
      [
        [0, 0, -0.028],
        [0.034, 0.002, -0.022],
        [0.034, 0.002, 0.022],
        [0, 0, 0.028],
      ],
      0.0085,
      { ...GLOSS, sides: 8 },
    ),
    soft('#e2b33c', [0.17, 0.022, -0.06], [0.105, 0.02, 0.032], 0.009, {
      smooth: true,
      turn: [0, 0.7, 0],
    }),
    cylinder('#c8432f', [0.222, 0.022, -0.103], [0.008, 0.011, 0.026], {
      turn: [0, 0.7, -Math.PI / 2],
    }),
    /* A bead of it, already on the paper. */
    ball('#f6f0d8', [0.12, 0.012, 0.004], 0.009, GLOSS),
  ];
}

/** Bulbs on a wire, tacked up over the window in the first ten minutes. */
export function stringLights(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const tacks = 5;
  const line = (t: number): Vec3 => {
    const k = t * (tacks - 1);
    const sag = Math.abs(Math.sin(k * Math.PI));
    return [(t - 0.5) * w, h * 0.72 - sag * 0.15 - (t > 0.92 ? (t - 0.92) * 3.2 : 0), 0.012];
  };
  const points = Array.from({ length: 33 }, (_, i) => line(i / 32));
  const parts: Part[] = [tube('#2e3a32', [0, 0, 0], points, 0.004, { sides: 4 })];
  for (let i = 0; i < 17; i += 1) {
    const [x, y, z] = line((i + 0.5) / 17);
    parts.push(
      cylinder('#2e3a32', [x, y - 0.012, z], [0.007, 0.007, 0.022]),
      lathe(
        '#ffd691',
        [x, y - 0.075, z],
        [
          [0.0005, 0],
          [0.02, 0.013],
          [0.024, 0.032],
          [0.01, 0.056],
        ],
        { surface: 'glow', sides: 7 },
      ),
    );
  }
  return parts;
}

/** The curtains are on order. Until then a bed sheet, two nails and some hope. */
export function pinnedSheet(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    made(
      '#dfd3bb',
      [0, 0, 0],
      sheet(20, 16, (u, v) => {
        /* Held at both top corners, it hangs in a swag between them and gathers to one side below. */
        const swag = Math.sin(u * Math.PI);
        const gather = 1 - 0.46 * smooth(v * 1.3);
        const x = -w / 2 + (u * gather + 0.04 * v) * w;
        const fall = 0.17 * swag * (1 - v * 0.6);
        const wave = Math.sin(u * 23 + v * 1.5) * (0.012 + 0.026 * v);
        return {
          p: [x, h - fall - v * (h - 0.1 - 0.12 * (1 - u)), 0.03 + wave],
          lit: 0.86 + 0.14 * Math.sin(u * 23 + v * 1.5 + 0.9),
        };
      }),
      CLOTH,
    ),
    ...[-1, 1].map((s) => ball(C.iron, [(s * (w - 0.03)) / 2, h - 0.01, 0.05], 0.013)),
  ];
}

/** There was no lampshade in any of the boxes. There was a colander. */
export function colanderLamp(o: InteriorObjectDef): Part[] {
  const { height: h, width: w } = o;
  const r = w / 2;
  const steel = '#c3c8c8';
  const parts: Part[] = [
    cylinder(C.iron, [0, h / 2 + 0.11, 0], [0.006, 0.006, h - 0.22]),
    cylinder(C.iron, [0, 0.235, 0], [0.022, 0.026, 0.06]),
    lathe(
      steel,
      [0, 0, 0],
      [
        [r, 0],
        [r * 1.05, 0.004],
        [r * 1.05, 0.012],
        [r * 0.97, 0.018],
        [r * 0.86, 0.1],
        [r * 0.58, 0.18],
        [r * 0.2, 0.212],
        [0.001, 0.214],
      ],
      { ...GLOSS, sides: 24 },
    ),
    lathe(
      '#ffdf9f',
      [0, 0.012, 0],
      [
        [r * 0.93, 0],
        [r * 0.82, 0.085],
        [r * 0.54, 0.165],
        [0.001, 0.195],
      ],
      { surface: 'glow', sides: 20 },
    ),
    ball('#fff0cc', [0, 0.07, 0], 0.045, { surface: 'glow' }),
    ...[-1, 1].map((s) =>
      tube(
        steel,
        [s * r, 0.02, 0],
        [
          [0, 0, -0.05],
          [s * 0.05, 0.004, -0.03],
          [s * 0.05, 0.004, 0.03],
          [0, 0, 0.05],
        ],
        0.007,
        { ...GLOSS, sides: 6 },
      ),
    ),
  ];
  /* The holes, with the bulb in them: three rings. */
  for (const [y, at, count] of [
    [0.06, 0.915, 16],
    [0.105, 0.86, 14],
    [0.15, 0.72, 10],
  ] as const) {
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + y * 9;
      const out = r * at + 0.004;
      parts.push(
        box('#fff2cf', [Math.cos(a) * out, y, Math.sin(a) * out], [0.016, 0.016, 0.006], {
          surface: 'glow',
          turn: [0, Math.PI / 2 - a, Math.PI / 4],
        }),
      );
    }
  }
  return parts;
}

/** The plant from the hall, which has come up in the world. */
export function hallPlant(o: InteriorObjectDef): Part[] {
  const next = stock(12);
  const pot = o.width * 0.38;
  const parts: Part[] = [
    lathe(
      '#e8e2d4',
      [0, 0, 0],
      [
        [0.001, 0],
        [pot * 0.72, 0.002],
        [pot, pot * 1.6],
        [pot * 0.88, pot * 1.6],
        [pot * 0.8, pot * 1.4],
        [0.001, pot * 1.4],
      ],
      { ...GLOSS, sides: 16 },
    ),
  ];
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2 + next() * 0.4;
    const out = 0.07 + next() * 0.09;
    const y = pot * 1.6 + 0.1 + next() * 0.17;
    parts.push(
      tube(
        C.leafDark,
        [0, pot * 1.4, 0],
        [
          [0, 0, 0],
          [Math.cos(a) * out * 0.4, (y - pot * 1.4) * 0.7, Math.sin(a) * out * 0.4],
          [Math.cos(a) * out, y - pot * 1.4, Math.sin(a) * out],
        ],
        0.0035,
        { sides: 4 },
      ),
      leaf(
        i % 2 === 0 ? C.leaf : C.leafDark,
        [Math.cos(a) * (out + 0.05), y - 0.01, Math.sin(a) * (out + 0.05)],
        0.17 + next() * 0.04,
        [0.2, -a, -0.35],
      ),
    );
  }
  return parts;
}

/** A door on two trestles, letterbox and all, and the first things anybody unpacks. */
export function trestleDesk(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const top = h - 0.02;
  const trestle = (x: number): Part[] => [
    ...[-1, 1].map((s) =>
      box(PINE, [x, top / 2 - 0.01, s * d * 0.27], [0.05, top - 0.03, 0.03], {
        ...TIMBER,
        turn: [-s * 0.2, 0, 0],
      }),
    ),
    box(PINE, [x, top - 0.04, 0], [0.06, 0.05, d * 0.7], TIMBER),
    box(PINE_DARK, [x, 0.17, 0], [0.03, 0.035, d * 0.72], TIMBER),
  ];
  return [
    box('#7d8f78', [0, top, 0], [w, 0.036, d], TIMBER),
    ...[-1, 1].map((s) =>
      soft('#6d7f69', [s * w * 0.27, h - 0.003, 0], [w * 0.36, 0.006, d * 0.66], 0.002),
    ),
    /* The letterbox: useful for pencils. */
    box(C.brass, [0.02, h + 0.001, d * 0.36], [0.2, 0.008, 0.055], GLOSS),
    ...[-0.36, 0.38].flatMap((k) => trestle(k * w)),
    /* The laptop, open on something he will finish. */
    soft('#43474c', [-0.12, h + 0.009, 0.05], [0.31, 0.014, 0.21], 0.005, { turn: [0, 0.08, 0] }),
    soft('#43474c', [-0.13, h + 0.115, -0.075], [0.31, 0.205, 0.01], 0.004, {
      turn: [-0.24, 0.08, 0],
    }),
    box('#9fd0dc', [-0.129, h + 0.116, -0.068], [0.285, 0.178, 0.002], {
      surface: 'glow',
      turn: [-0.24, 0.08, 0],
    }),
    ...[0, 1, 2].map((i) =>
      box(
        '#e9f6f4',
        [-0.17 + i * 0.02, h + 0.16 - i * 0.032, -0.077 + i * 0.008],
        [0.15 - i * 0.03, 0.01, 0.002],
        { surface: 'glow', turn: [-0.24, 0.08, 0] },
      ),
    ),
    /* Supper, from the place on the corner. */
    lathe(
      '#efe6d3',
      [0.34, h, -0.04],
      [
        [0.001, 0],
        [0.05, 0.001],
        [0.068, 0.1],
        [0.001, 0.098],
      ],
      { sides: 4 },
    ),
    ...[-1, 1].map((s) =>
      cylinder(PINE, [0.34 + s * 0.012, h + 0.15, -0.03], [0.003, 0.004, 0.2], {
        turn: [0.3, 0, s * 0.18],
      }),
    ),
    lathe(
      '#d9694a',
      [0.5, h, 0.12],
      [
        [0.001, 0],
        [0.032, 0.002],
        [0.036, 0.075],
        [0.03, 0.075],
        [0.028, 0.012],
      ],
      { ...GLOSS, sides: 14 },
    ),
  ];
}
