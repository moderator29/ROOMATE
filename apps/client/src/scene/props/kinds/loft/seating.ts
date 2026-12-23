/** What the living room sits on and puts things on: the velvet sofa, the tables, the pouf, the lamp. */

import { LatheGeometry, Vector2 } from 'three';
import type { InteriorObjectDef } from '@roomate/content';
import { ball, box, cylinder, lathe, soft, tube, type Part, type Vec3 } from '../../shapes.tsx';
import { cloth, cushion, inMetres, type CushionForm } from '../../softForms.ts';
import { C, CLOTH, GLOSS, leaf, made, stock, stuffed, TIMBER } from './kit.ts';

const ARM = 0.2;
/** Floor to the top of the cushion: the raccoon cut (`LOFT_CUT.seat`). */
const SEAT = 0.3;
/** How far a seat's crown swells over its seams: built that much low, so its middle is at the cut. */
const CROWN = 0.012;

/** Three stuffed seats, back cushions, round arms, and a throw nobody folds. */
export function velvetSofa(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const front = d / 2;
  const inner = w - ARM * 2;
  const each = inner / 3;
  const parts: Part[] = [
    stuffed(C.velvetDark, [0, 0.145, -0.01], [w - 0.03, 0.13, d - 0.06], {
      round: 0.04,
      puff: 0,
      shade: 0.6,
    }),
    stuffed(C.velvet, [0, 0.36, -front + 0.09], [w - 0.02, 0.52, 0.18], {
      round: 0.085,
      puff: 0.01,
      detail: 9,
    }),
  ];
  for (const s of [-1, 1]) {
    parts.push(
      stuffed(C.velvet, [s * (w / 2 - ARM / 2), 0.28, 0], [ARM + 0.02, 0.38, d], {
        round: 0.095,
        puff: 0.014,
        detail: 8,
      }),
    );
    for (const z of [-front + 0.1, front - 0.1]) {
      parts.push(cylinder(C.walnut, [s * (w / 2 - 0.12), 0.045, z], [0.024, 0.016, 0.09]));
    }
  }
  for (let i = 0; i < 3; i += 1) {
    const x = -inner / 2 + (i + 0.5) * each;
    /* The middle seat is the one everybody takes: it has sunk. */
    const sunk = i === 1 ? 0.012 : 0;
    parts.push(
      stuffed(C.velvet, [x, SEAT - 0.085 - CROWN - sunk, 0.1], [each - 0.008, 0.17, d - 0.24], {
        round: 0.055,
        puff: CROWN,
        detail: 7,
        shade: 0.5,
      }),
      stuffed(
        C.velvet,
        [x, SEAT + 0.17, -front + 0.33],
        [each - 0.012, h - SEAT + 0.02, 0.22],
        { round: 0.09, puff: 0.03, detail: 7, shade: 0.4 },
        [-0.16, 0, 0],
      ),
    );
  }
  const right = inner / 2;
  parts.push(
    stuffed(
      C.ochre,
      [-right + 0.2, SEAT + 0.18, 0.1],
      [0.4, 0.38, 0.13],
      { round: 0.06, puff: 0.05 },
      [-0.35, 0.35, -0.1],
    ),
    stuffed(
      C.rust,
      [-right + 0.52, SEAT + 0.15, 0.14],
      [0.34, 0.32, 0.12],
      { round: 0.055, puff: 0.045 },
      [-0.4, -0.2, 0.16],
    ),
  );
  /* The throw, over the south arm and down its outside. */
  parts.push(
    made(
      C.cream,
      [-w / 2 + ARM / 2, 0, 0.06],
      cloth(
        [
          [0, 0.12, -0.15],
          [0, 0.4, -0.148],
          [0, 0.482, -0.085],
          [0, 0.492, 0.06],
          [0, 0.43, 0.145],
          [0, 0.335, 0.18],
          [0, 0.335, 0.34],
        ],
        0.42,
        { folds: 4, depth: 0.009, flare: 1.08, steps: 16 },
      ),
      { ...CLOTH, turn: [0, Math.PI / 2, 0] },
    ),
  );
  return parts;
}

/** The near chair: a deep tub in worn tan, its back rolled, a striped blanket left over it. */
export function clubChair(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const back = -d / 2;
  const tan = '#87593a';
  const arm = 0.17;
  const hide = (colour: string, at: Vec3, size: Vec3, form: CushionForm): Part =>
    made(colour, at, cushion(size, form), { surface: 'leather' });
  /* The welt between two hides: a shade darker than they are, and no thicker than a bootlace. */
  const welt = (path: readonly Vec3[]): Part =>
    tube('#74492d', [0, 0, 0], path, 0.0055, { sides: 5 });
  const side = w / 2 - 0.045;
  /* The back is three stuffed channels, as deep hide is made up, each with its own give. */
  const channels = 3;
  const wide = (w - 0.02) / channels;
  return [
    hide('#6a4329', [0, 0.15, 0], [w - 0.05, 0.16, d - 0.05], { round: 0.05, puff: 0, shade: 0.6 }),
    ...Array.from({ length: channels }, (_, i) => {
      const middle = i === 1;
      return hide(
        middle ? '#8b5c3c' : tan,
        [(i - 1) * (wide - 0.006), 0.43 + (middle ? 0.008 : 0), back + 0.11],
        [wide + 0.012, h - 0.12, 0.215],
        { round: 0.085, puff: 0.022, detail: 9, shade: 0.5, worn: 0.3 },
      );
    }),
    ...[-1, 1].map((s) =>
      hide(tan, [s * (w / 2 - arm / 2), 0.29, 0.03], [arm + 0.02, 0.36, d - 0.06], {
        round: 0.085,
        puff: 0.016,
        detail: 8,
        shade: 0.5,
        worn: 0.42,
      }),
    ),
    hide('#94643f', [0, SEAT - 0.09 - CROWN, 0.1], [w - arm * 2, 0.18, d - 0.22], {
      round: 0.06,
      puff: CROWN,
      detail: 8,
      worn: 0.3,
    }),
    welt([
      [-side, 0.235, back - 0.004],
      [0, 0.225, back - 0.012],
      [side, 0.235, back - 0.004],
    ]),
    stuffed(
      C.ochre,
      [0.05, SEAT + 0.17, back + 0.3],
      [0.4, 0.34, 0.13],
      { round: 0.06, puff: 0.045 },
      [-0.3, 0.1, 0.12],
    ),
    ...[-1, 1].flatMap((x) =>
      [-1, 1].map((z) =>
        cylinder(C.walnutDark, [x * (w / 2 - 0.1), 0.04, z * (d / 2 - 0.1)], [0.026, 0.018, 0.08]),
      ),
    ),
    made(
      C.cream,
      [0.14, 0, back + 0.11],
      cloth(
        [
          [0, 0.24, -0.17],
          [0, 0.62, -0.172],
          [0, h + 0.06, -0.09],
          [0, h + 0.068, 0.04],
          [0, 0.66, 0.16],
          [0, 0.5, 0.185],
        ],
        0.46,
        { folds: 4, depth: 0.012, flare: 1.05, steps: 12 },
      ),
      CLOTH,
    ),
  ];
}

/** A thick timber top on bent iron legs, and a shelf under it for the magazines nobody returns. */
export function coffeeTable(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [
    soft(C.oak, [0, h - 0.026, 0], [w, 0.052, d], 0.022, { ...TIMBER, smooth: true }),
    box(C.walnut, [0, 0.085, 0], [w - 0.16, 0.018, d - 0.22], TIMBER),
  ];
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      parts.push(
        tube(
          C.iron,
          [x * (w / 2 - 0.07), 0, z * (d / 2 - 0.12)],
          [
            [0, h - 0.05, -z * 0.06],
            [x * 0.02, 0.012, 0],
            [0, h - 0.05, z * 0.06],
          ],
          0.008,
        ),
      );
    }
  }
  [C.rust, C.file, C.cream, C.plum].forEach((colour, i) => {
    parts.push(
      box(colour, [-0.05, 0.1 + i * 0.012, 0.22], [0.2, 0.011, 0.27], {
        turn: [0, 0.12 * (i - 1.5), 0],
      }),
    );
  });
  /* A brass tray with a candle and a small plant at one end, three books at the other. */
  parts.push(
    lathe(
      C.brass,
      [0.02, h, -0.42],
      [
        [0.001, 0.004],
        [0.14, 0.004],
        [0.15, 0.022],
        [0.144, 0.022],
        [0.135, 0.01],
      ],
      { ...GLOSS, sides: 22 },
    ),
    lathe(
      C.glaze,
      [-0.04, h + 0.01, -0.44],
      [
        [0.001, 0],
        [0.035, 0],
        [0.046, 0.07],
        [0.038, 0.07],
      ],
      { ...GLOSS, sides: 14 },
    ),
    cylinder(C.cream, [0.07, h + 0.045, -0.39], [0.032, 0.032, 0.07]),
    box(C.back, [0.1, h + 0.015, 0.44], [0.2, 0.03, 0.27], { turn: [0, 0.3, 0] }),
    box(C.cream, [0.09, h + 0.043, 0.44], [0.17, 0.024, 0.24], { turn: [0, 0.12, 0] }),
    box(C.rust, [0.1, h + 0.066, 0.45], [0.15, 0.022, 0.21], { turn: [0, 0.5, 0] }),
  );
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    parts.push(
      leaf(
        i % 2 === 0 ? C.leaf : C.leafDark,
        [-0.04 + Math.cos(a) * 0.05, h + 0.12 + (i % 3) * 0.025, -0.44 + Math.sin(a) * 0.05],
        0.1,
        [0, -a, 0.5],
      ),
    );
  }
  return parts;
}

/** A turned walnut drum with a waist, and a letter left on it. */
export function drumTable(o: InteriorObjectDef): Part[] {
  const r = o.width / 2;
  const h = o.height;
  return [
    lathe(
      C.walnut,
      [0, 0, 0],
      [
        [r * 0.72, 0],
        [r * 0.74, 0.03],
        [r * 0.5, h * 0.4],
        [r * 0.52, h * 0.62],
        [r * 0.94, h - 0.035],
        [r, h - 0.028],
        [r, h - 0.006],
        [r * 0.98, h],
        [0.001, h],
      ],
      { ...TIMBER, sides: 24 },
    ),
    /* A receipt, and the lid of something. */
    box(C.paper, [-0.02, h + 0.003, 0.2], [0.07, 0.004, 0.16], { turn: [0, 0.7, 0] }),
    box('#d9cfba', [0.13, h + 0.006, -0.16], [0.13, 0.01, 0.13], { turn: [0, 0.35, 0] }),
  ];
}

/** A glazed gourd of a lamp under a linen shade. */
export function gourdLamp(o: InteriorObjectDef): Part[] {
  const h = o.height;
  const r = o.width / 2;
  const shade = [
    [r, h * 0.52],
    [r * 0.99, h * 0.55],
    [r * 0.68, h * 0.98],
    [r * 0.66, h],
  ].map(([x = 0, y = 0]) => new Vector2(x, y));
  return [
    lathe(
      C.glaze,
      [0, 0, 0],
      [
        [0.06, 0],
        [0.064, 0.012],
        [0.05, 0.02],
        [0.098, 0.09],
        [0.092, 0.15],
        [0.04, 0.21],
        [0.022, 0.25],
        [0.02, h * 0.55],
      ],
      { ...GLOSS, sides: 20 },
    ),
    made('#f0dfbf', [0, 0, 0], inMetres(new LatheGeometry(shade, 28), 1, 0.4), CLOTH),
  ];
}

/** A fat ball of wool, sat flat, pleated to a button. */
export function knitPouf(o: InteriorObjectDef): Part[] {
  const r = o.width / 2;
  const h = o.height;
  return [
    lathe(
      C.ochre,
      [0, 0, 0],
      [
        [r * 0.7, 0],
        [r * 0.92, h * 0.12],
        [r, h * 0.42],
        [r * 0.95, h * 0.74],
        [r * 0.72, h * 0.95],
        [r * 0.3, h],
        [0.001, h * 0.95],
      ],
      { ...CLOTH, sides: 42, folds: [14, 0.028] },
    ),
    ball(C.rust, [0, h * 0.96, 0], 0.03),
  ];
}

/** A long low cabinet for the records: sleeves in the open bays, the player and its lamp on top. */
export function recordCabinet(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const next = stock(1978);
  const sleeves = [C.rust, C.velvet, C.ochre, C.cream, C.plum, '#6d7a80', '#4b4a52', '#a08a68'];
  const parts: Part[] = [
    box(C.walnut, [0, h - 0.02, 0], [w, 0.04, d], TIMBER),
    box(C.walnut, [0, 0.16, 0], [w - 0.04, 0.035, d - 0.02], TIMBER),
    box(C.soot, [0, h / 2 + 0.07, -d / 2 + 0.02], [w - 0.06, h - 0.22, 0.02]),
  ];
  const bays = 4;
  for (let i = 0; i <= bays; i += 1) {
    parts.push(
      box(
        C.walnut,
        [-w / 2 + 0.03 + (i * (w - 0.06)) / bays, h / 2 + 0.07, 0],
        [0.034, h - 0.2, d - 0.02],
        TIMBER,
      ),
    );
  }
  for (const x of [-w / 2 + 0.16, w / 2 - 0.16]) {
    for (const z of [-1, 1]) {
      parts.push(cylinder(C.iron, [x, 0.075, z * (d / 2 - 0.07)], [0.014, 0.012, 0.15]));
    }
  }
  for (let bay = 0; bay < bays; bay += 1) {
    const from = -w / 2 + 0.06 + (bay * (w - 0.06)) / bays;
    const room = (w - 0.06) / bays - 0.06;
    let x = from;
    while (x < from + room * (0.6 + next() * 0.4)) {
      const thick = 0.012 + next() * 0.014;
      parts.push(
        box(
          sleeves[Math.floor(next() * sleeves.length)] ?? C.cream,
          [x + thick / 2, 0.335, 0.03],
          [thick, 0.31, 0.31],
          {
            turn: [0, 0, -0.03 - next() * 0.05],
          },
        ),
      );
      x += thick + 0.003;
    }
  }
  /* The player: plinth, platter, a record on it, the arm across. */
  const px = -w / 2 + 0.36;
  parts.push(
    soft(C.oak, [px, h + 0.05, 0], [0.46, 0.09, 0.36], 0.012, TIMBER),
    lathe(
      C.soot,
      [px - 0.04, h + 0.096, 0],
      [
        [0.001, 0],
        [0.15, 0],
        [0.15, 0.012],
        [0.001, 0.012],
      ],
      { ...GLOSS, sides: 28 },
    ),
    lathe(
      C.rust,
      [px - 0.04, h + 0.109, 0],
      [
        [0.001, 0],
        [0.045, 0],
        [0.045, 0.002],
        [0.001, 0.002],
      ],
      { sides: 16 },
    ),
    tube(
      C.brass,
      [px + 0.16, h + 0.1, -0.12],
      [
        [0, 0, 0],
        [0, 0.035, 0],
        [-0.03, 0.035, 0.13],
        [-0.09, 0.02, 0.19],
      ],
      0.006,
      GLOSS,
    ),
    /* The sleeve of what is playing, leant on the wall. */
    box(C.plum, [px + 0.5, h + 0.16, -d / 2 + 0.09], [0.31, 0.31, 0.008], { turn: [-0.2, 0, 0] }),
    box(C.ochre, [px + 0.5, h + 0.16, -d / 2 + 0.096], [0.16, 0.16, 0.008], {
      turn: [-0.2, 0, 0.78],
    }),
  );
  return parts;
}

/** A woven tub, and split logs stood in it any way up. */
export function logBasket(o: InteriorObjectDef): Part[] {
  const r = o.width / 2;
  const h = o.height * 0.62;
  const parts: Part[] = [
    lathe(
      '#9a7446',
      [0, 0, 0],
      [
        [r * 0.8, 0],
        [r * 0.96, h * 0.4],
        [r, h],
        [r * 0.92, h],
        [r * 0.86, h * 0.3],
      ],
      { sides: 28, folds: [14, 0.02] },
    ),
    ...[-1, 1].map((s) =>
      tube(
        '#7c5a34',
        [s * r, h, 0],
        [
          [0, 0, -0.07],
          [s * 0.015, 0.06, 0],
          [0, 0, 0.07],
        ],
        0.011,
      ),
    ),
  ];
  const next = stock(41);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const tall = 0.3 + next() * 0.12;
    parts.push(
      cylinder(
        i % 2 === 0 ? '#6d4c34' : '#8b6644',
        [Math.cos(a) * r * 0.48, tall / 2 + 0.05, Math.sin(a) * r * 0.48],
        [0.036, 0.04, tall],
        { ...TIMBER, turn: [Math.sin(a) * 0.24, 0, -Math.cos(a) * 0.24] },
      ),
    );
  }
  return parts;
}
