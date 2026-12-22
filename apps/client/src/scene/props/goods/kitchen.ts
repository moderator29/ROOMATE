/**
 * The kitchen shelf: what is eaten off, drunk from and cooked in. Metres, a
 * little larger than life so each fills a paw, standing on zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import { type At, block, cut, eased, hoop, rod, roundedRect, seated, set, spun } from './form.ts';
import { type GoodsMaker, glass, gloss, matte, type Piece } from './piece.ts';

/** Steps round a turned thing about the width of a mug, near and far. */
const turnOf = (fine: boolean, near = 22, far = 11): number => (fine ? near : far);
/** Steps in a rounded corner of an outline. */
const easeOf = (fine: boolean, near = 2): number => (fine ? near : 0);

function mugAt(fine: boolean, body: string, lining: string, at: At, turn: number): Piece[] {
  const [a, e] = [turnOf(fine, 24, 10), easeOf(fine)];
  const outside = spun(
    eased(
      [
        [0, 0],
        [0.037, 0, 0.006],
        [0.046, 0.024, 0.02],
        [0.0465, 0.0985],
        [0.0452, 0.1],
      ],
      e,
    ),
    a,
  );
  const inside = spun(
    eased(
      [
        [0.0452, 0.1],
        [0.0432, 0.098],
        [0.042, 0.016, 0.012],
        [0, 0.011],
      ],
      e,
    ),
    a,
  );
  const handle = rod(
    [
      [0.043, 0.081, 0],
      [0.066, 0.084, 0],
      [0.081, 0.058, 0],
      [0.069, 0.03, 0],
      [0.043, 0.027, 0],
    ],
    0.006,
    fine ? 16 : 3,
    fine ? 7 : 3,
  ).scale(1, 1, 1.55);
  const place = (shape: BufferGeometry): BufferGeometry => set(shape, at, [0, turn, 0]);
  return [
    gloss(body, place(seated(outside, 0.1, 0.1))),
    gloss(lining, place(inside)),
    gloss(body, place(handle)),
  ];
}

/** Two mugs: one to use and one that is always in somebody's room. */
export const mugs: GoodsMaker = (fine, [body = T.cream, lining = T.white]) => [
  ...mugAt(fine, body, lining, [-0.05, 0, -0.022], -0.5),
  ...mugAt(fine, lining, body, [0.062, 0, 0.026], 0.45),
];

/** Three bowls nested, the top one showing its glaze. */
export const bowls: GoodsMaker = (fine, [body = T.white, lining = T.sage]) => {
  const [a, e] = [turnOf(fine, 24, 7), easeOf(fine)];
  const shell = (lift: number): BufferGeometry =>
    spun(
      eased(
        [
          [0, 0.004],
          [0.03, 0.004],
          [0.034, 0],
          [0.04, 0.003, 0.004],
          [0.082, 0.05, 0.03],
          [0.087, 0.066],
          [0.0855, 0.068],
        ],
        e,
      ),
      a,
    ).translate(0, lift, 0);
  const well = spun(
    eased(
      [
        [0.0855, 0.068],
        [0.083, 0.066],
        [0.076, 0.046, 0.03],
        [0.03, 0.012, 0.02],
        [0, 0.012],
      ],
      e,
    ),
    a,
  ).translate(0, 0.036, 0);
  return [
    gloss(body, seated(shell(0), 0.068, 0.12)),
    gloss(body, shell(0.018)),
    gloss(body, shell(0.036)),
    gloss(lining, well),
  ];
};

/** A stack of four plates, a line of colour round each rim. */
export const plates: GoodsMaker = (fine, [body = T.white, line = T.ink]) => {
  const [a, e] = [turnOf(fine, 24, 10), easeOf(fine)];
  const pitch = 0.016;
  /* Only the bottom plate's foot is ever seen, and from across the shop not even that. */
  const foot: readonly (readonly [number, number])[] = fine
    ? [
        [0.064, 0.002],
        [0.068, 0],
      ]
    : [];
  const under = (lift: number): BufferGeometry =>
    spun([...foot, [0.074, 0.002], [0.118, 0.014], [0.1195, 0.0165]], a).translate(0, lift, 0);
  const top = spun(
    eased(
      [
        [0.1195, 0.0165],
        [0.118, 0.018],
        [0.112, 0.0172],
        [0.074, 0.0085, 0.012],
        ...(fine ? [[0.066, 0.0062, 0.006] as const] : []),
        [0, 0.0062],
      ],
      e,
    ),
    a,
  ).translate(0, pitch * 3, 0);
  const band = hoop(0.1145, 0.0012, pitch * 3 + 0.0178, fine ? 40 : 10, fine ? 5 : 3).scale(
    1,
    0.4,
    1,
  );
  band.translate(0, (pitch * 3 + 0.0178) * 0.6, 0);
  return [
    gloss(body, seated(under(0), 0.05, 0.14)),
    gloss(body, under(pitch)),
    gloss(body, under(pitch * 2)),
    gloss(body, under(pitch * 3)),
    gloss(body, top),
    gloss(line, band),
  ];
};

/** Two tumblers, heavy in the base. */
export const glasses: GoodsMaker = (fine, [tint = T.glass]) => {
  const [a, e] = [turnOf(fine, 20, 10), easeOf(fine)];
  const tumbler = (at: At): Piece[] => {
    const outside = spun(
      eased(
        [
          [0, 0],
          [0.031, 0, 0.004],
          [0.039, 0.118],
          [0.038, 0.12],
        ],
        e,
      ),
      a,
    );
    const inside = spun(
      eased(
        [
          [0.038, 0.12],
          [0.0365, 0.118],
          [0.0295, 0.016, 0.004],
          [0, 0.016],
        ],
        e,
      ),
      a,
    );
    /* The thick foot of the glass, which is what catches the light. */
    const foot = spun(
      [
        [0, 0.002],
        [0.0285, 0.002],
        [0.0292, 0.014],
        [0, 0.014],
      ],
      a,
    );
    return [
      glass(tint, outside.translate(...at)),
      glass(tint, inside.translate(...at)),
      glass(tint, foot.translate(...at)),
    ];
  };
  return [...tumbler([-0.045, 0, -0.012]), ...tumbler([0.046, 0, 0.014])];
};

/** An electric kettle: a dome on its base, a short spout, a handle over the top. */
export const kettle: GoodsMaker = (fine, [body = T.steel, trim = T.black]) => {
  const [a, e] = [turnOf(fine, 26, 9), easeOf(fine, 3)];
  const base = spun(
    eased(
      [
        [0, 0],
        [0.082, 0, 0.004],
        [0.084, 0.016, 0.004],
        [0.074, 0.02],
        [0, 0.02],
      ],
      easeOf(fine, 1),
    ),
    a,
  );
  const pot = spun(
    eased(
      [
        [0.07, 0.02],
        [0.079, 0.024, 0.004],
        [0.083, 0.07, 0.05],
        [0.058, 0.158, 0.05],
        [0.044, 0.17, 0.008],
        [0.04, 0.172],
      ],
      e,
    ),
    a,
  );
  const lid = spun(
    eased(
      [
        [0.041, 0.171],
        [0.036, 0.178, 0.006],
        [0.012, 0.184, 0.006],
        [0.01, 0.19],
        [0.016, 0.197, 0.004],
        [0.012, 0.204, 0.004],
        [0, 0.205],
      ],
      easeOf(fine, 1),
    ),
    turnOf(fine, 18, 7),
  );
  const spout = set(
    spun(
      eased(
        [
          [0.02, 0],
          [0.013, 0.05],
          [0.0105, 0.052],
          [0.009, 0.046],
        ],
        0,
      ),
      turnOf(fine, 12, 5),
      { deep: 0.8 },
    ),
    [-0.062, 0.122, 0],
    [0, 0, 0.82],
  );
  const handle = rod(
    [
      [0.034, 0.172, 0],
      [0.07, 0.2, 0],
      [0.108, 0.176, 0],
      [0.114, 0.12, 0],
      [0.086, 0.07, 0],
    ],
    0.0085,
    fine ? 14 : 4,
    fine ? 6 : 3,
  ).scale(1, 1, 1.5);
  const light = block([0.006, 0.006, 0.012], 0.002, [0.082, 0.01, 0.03], fine, 1);
  return [
    matte(trim, seated(base, 0.2, 0.1)),
    gloss(body, pot),
    gloss(body, lid),
    gloss(body, spout),
    matte(trim, handle),
    { surface: 'glow', colour: '#ff8a4a', shape: light },
  ];
};

/** A two-slice toaster: slots you can see down, a lever, a dial and feet. */
export const toaster: GoodsMaker = (fine, [body = T.cream, trim = T.charcoal]) => {
  const [w, d, h] = [0.27, 0.15, 0.17];
  const slot = (z: number): [number, number][] =>
    roundedRect(0.19, 0.024, 0.008, fine ? 3 : 1).map(([x, y]) => [x - 0.012, y + z]);
  /* Cut from above and stood up, so the slots go right through the top. */
  const shell = cut(
    roundedRect(w, d, 0.04, fine ? 6 : 2),
    h - 0.012,
    0.014,
    fine,
    fine ? [slot(-0.028), slot(0.028)] : [],
  )
    .rotateX(-Math.PI / 2)
    .translate(0, 0.012 + (h - 0.012) / 2, 0);
  const inside = block([w - 0.05, h - 0.03, d - 0.04], 0.01, [0, 0.012 + (h - 0.03) / 2, 0], false);
  const skirt = cut(roundedRect(w - 0.012, d - 0.012, 0.036, fine ? 5 : 2), 0.012, 0.002, fine)
    .rotateX(-Math.PI / 2)
    .translate(0, 0.006, 0);
  const lever = block([0.012, 0.016, 0.034], 0.004, [w / 2 + 0.008, 0.118, 0], fine, 1);
  const track = block([0.004, 0.07, 0.012], 0.002, [w / 2 + 0.0005, 0.095, 0], fine, 1);
  const knob = set(
    spun(
      eased(
        [
          [0, 0],
          [0.015, 0, 0.002],
          [0.0135, 0.012, 0.003],
          [0, 0.0125],
        ],
        easeOf(fine, 1),
      ),
      turnOf(fine, 14, 6),
    ),
    [0.085, 0.05, d / 2 - 0.001],
    [Math.PI / 2, 0, 0],
  );
  const mark = block([0.003, 0.009, 0.002], 0.0008, [0.085, 0.059, d / 2 + 0.012], fine, 1);
  return [
    gloss(body, seated(shell, h, 0.08)),
    matte(T.black, inside),
    matte(trim, skirt),
    gloss(trim, lever),
    matte(T.black, track),
    gloss(trim, knob),
    matte(body, mark),
  ];
};

function panHandle(fine: boolean, from: number, height: number, long: number): BufferGeometry {
  const grip = cut(
    roundedRect(long, 0.026, 0.011, fine ? 4 : 1).map(([x, y]) => [x + long / 2, y]),
    0.012,
    0.004,
    fine,
  ).rotateX(-Math.PI / 2);
  return set(grip, [from, height, 0], [0, 0, 0.16]);
}

/** A saucepan: straight sides, a rolled rim, a long handle held on by two rivets. */
export const saucepan: GoodsMaker = (fine, [body = T.steel, trim = T.black]) => {
  const [a, e] = [turnOf(fine, 26, 12), easeOf(fine)];
  const outside = spun(
    eased(
      [
        [0, 0],
        [0.07, 0, 0.008],
        [0.078, 0.02, 0.012],
        [0.08, 0.083],
        [0.084, 0.086, 0.002],
        [0.083, 0.089],
      ],
      e,
    ),
    a,
  );
  const inside = spun(
    eased(
      [
        [0.083, 0.089],
        [0.0775, 0.086],
        [0.0755, 0.014, 0.01],
        [0, 0.01],
      ],
      e,
    ),
    a,
  );
  const bracket = block([0.03, 0.018, 0.03], 0.004, [0.09, 0.068, 0], fine, 1);
  return [
    gloss(body, seated(outside, 0.09, 0.1)),
    gloss(T.chrome, inside),
    gloss(body, bracket),
    matte(trim, panHandle(fine, 0.098, 0.07, 0.16)),
  ];
};

/** A casserole: enamel outside, pale inside, a lid with a knob and two ears. */
export const pot: GoodsMaker = (fine, [body = T.terracotta, lining = T.cream]) => {
  const [a, e] = [turnOf(fine, 28, 11), easeOf(fine)];
  const outside = spun(
    eased(
      [
        [0, 0],
        [0.09, 0, 0.01],
        [0.104, 0.03, 0.022],
        [0.106, 0.104],
        [0.109, 0.107],
        [0.107, 0.11],
      ],
      e,
    ),
    a,
  );
  const rim = spun(
    [
      [0.107, 0.11],
      [0.1, 0.108],
    ],
    a,
  );
  const lid = spun(
    eased(
      [
        [0.105, 0.109],
        [0.106, 0.114, 0.003],
        [0.07, 0.132, 0.03],
        [0.02, 0.138, 0.01],
        [0.014, 0.146],
        [0.024, 0.152, 0.004],
        [0.02, 0.164, 0.005],
        [0, 0.165],
      ],
      e,
    ),
    a,
  );
  const ear = (side: 1 | -1): BufferGeometry =>
    rod(
      [
        [side * 0.1, 0.09, -0.03],
        [side * 0.128, 0.094, -0.022],
        [side * 0.134, 0.095, 0],
        [side * 0.128, 0.094, 0.022],
        [side * 0.1, 0.09, 0.03],
      ],
      0.007,
      fine ? 8 : 3,
      fine ? 5 : 3,
    ).scale(1, 0.7, 1);
  const lift = (shape: BufferGeometry): BufferGeometry => shape.translate(0, 0.09 * 0.3, 0);
  return [
    gloss(body, seated(outside, 0.11, 0.1)),
    gloss(lining, rim),
    gloss(body, lid),
    gloss(body, lift(ear(1))),
    gloss(body, lift(ear(-1))),
  ];
};

/** A frying pan, lying flat: a dark cooking face, a flared side, a long handle. */
export const fryingPan: GoodsMaker = (fine, [body = T.charcoal, trim = T.black]) => {
  const [a, e] = [turnOf(fine, 30, 10), easeOf(fine)];
  const outside = spun(
    eased(
      [
        [0, 0],
        [0.092, 0, 0.01],
        [0.124, 0.04],
        [0.1265, 0.042],
        [0.1255, 0.044],
      ],
      e,
    ),
    a,
  );
  const inside = spun(
    eased(
      [
        [0.1255, 0.044],
        [0.122, 0.042],
        [0.092, 0.007, 0.01],
        [0, 0.007],
      ],
      e,
    ),
    a,
  );
  const neck = block([0.04, 0.012, 0.026], 0.004, [0.138, 0.04, 0], fine, 1);
  return [
    gloss(body, seated(outside, 0.05, 0.1)),
    matte(T.black, inside),
    gloss(T.steel, neck),
    matte(trim, panHandle(fine, 0.15, 0.042, 0.17)),
  ];
};

/** A flask: a painted body between a steel foot and a steel cup. */
export const flask: GoodsMaker = (fine, [body = T.ink, trim = T.steel]) => {
  const [a, e] = [turnOf(fine, 22, 11), easeOf(fine)];
  const foot = spun(
    eased(
      [
        [0, 0],
        [0.035, 0, 0.004],
        [0.038, 0.014],
      ],
      e,
    ),
    a,
  );
  const sleeve = spun(
    eased(
      [
        [0.038, 0.014],
        [0.039, 0.016],
        [0.039, 0.158],
        [0.038, 0.16],
      ],
      0,
    ),
    a,
  );
  const shoulder = spun(
    eased(
      [
        [0.038, 0.16],
        [0.037, 0.172, 0.008],
        [0.027, 0.184, 0.006],
        [0.027, 0.19],
      ],
      e,
    ),
    a,
  );
  const cup = spun(
    eased(
      [
        [0.031, 0.184],
        [0.032, 0.188],
        [0.032, 0.236, 0.006],
        [0.026, 0.242, 0.004],
        [0, 0.242],
      ],
      e,
    ),
    a,
  );
  return [
    gloss(trim, seated(foot, 0.24, 0.12)),
    matte(body, sleeve),
    gloss(trim, shoulder),
    gloss(trim, cup),
  ];
};
