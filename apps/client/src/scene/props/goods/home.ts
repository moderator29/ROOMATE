/**
 * The home shelf: light, scent, the wall and somewhere to put things.
 * Metres, standing on zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import {
  type At,
  block,
  cut,
  dice,
  eased,
  flat,
  PROUD,
  rod,
  roundedRect,
  roundel,
  seated,
  set,
  spun,
  wrapped,
} from './form.ts';
import { bar } from './kit.ts';
import type { LabelId } from './labelArt.ts';
import { type GoodsMaker, glass, gloss, matte, type Piece, print } from './piece.ts';

const turnOf = (fine: boolean, near = 22, far = 11): number => (fine ? near : far);
const easeOf = (fine: boolean, near = 2): number => (fine ? near : 0);

/** A candle in a glass with a label, and a pillar candle beside it. */
export const candles: GoodsMaker = (fine, [wax = T.wax, second = T.oat]) => {
  const [a, e] = [turnOf(fine, 20, 11), easeOf(fine)];
  const jar: At = [-0.04, 0, 0.012];
  const tumbler = spun(
    eased(
      [
        [0, 0],
        [0.038, 0, 0.005],
        [0.04, 0.088],
        [0.039, 0.09],
        [0.0372, 0.088],
        [0.036, 0.01],
      ],
      e,
    ),
    a,
  );
  const fill = spun(
    eased(
      [
        [0, 0.004],
        [0.0355, 0.004],
        [0.0362, 0.068],
        [0.012, 0.066, 0.01],
        [0, 0.064],
      ],
      easeOf(fine, 1),
    ),
    a,
  );
  const wick = (at: At, top: number): BufferGeometry =>
    rod(
      [
        [at[0], top - 0.004, at[2]],
        [at[0] + 0.0006, top + 0.006, at[2]],
        [at[0] + 0.002, top + 0.011, at[2]],
      ],
      0.0011,
      fine ? 3 : 1,
      3,
    );
  const pillar: At = [0.05, 0, -0.012];
  const column = spun(
    eased(
      [
        [0, 0],
        [0.028, 0, 0.003],
        [0.0285, 0.128, 0.004],
        [0.02, 0.127, 0.005],
        [0.006, 0.121, 0.006],
        [0, 0.121],
      ],
      e,
    ),
    a,
  );
  const label: LabelId = wax === T.sage ? 'candleClean' : 'candleNight';
  return [
    glass(T.glass, tumbler.translate(...jar)),
    matte(wax, fill.translate(...jar)),
    matte(T.black, wick(jar, 0.066)),
    print(label, wrapped(0.04, 0.022, 0.07, 1.9, fine ? 8 : 3).translate(...jar), T.paper),
    matte(second, seated(column, 0.128, 0.1).translate(...pillar)),
    matte(T.black, wick(pillar, 0.121)),
  ];
};

/** A reed diffuser: a small bottle of oil and a fan of reeds. */
export const diffuser: GoodsMaker = (fine, [oil = T.amber, card = T.oat]) => {
  const [a, e] = [turnOf(fine, 20, 11), easeOf(fine)];
  const bottle = spun(
    eased(
      [
        [0, 0],
        [0.036, 0, 0.006],
        [0.037, 0.07, 0.012],
        [0.016, 0.086, 0.008],
        [0.016, 0.104],
        [0.0135, 0.105],
        [0.0125, 0.086],
      ],
      e,
    ),
    a,
    { square: 3 },
  );
  const liquid = spun(
    eased(
      [
        [0, 0.004],
        [0.0335, 0.004, 0.005],
        [0.0345, 0.052],
        [0, 0.052],
      ],
      easeOf(fine, 1),
    ),
    a,
    { square: 3 },
  );
  const collar = spun(
    [
      [0.0168, 0.09],
      [0.018, 0.092],
      [0.018, 0.102],
      [0.0168, 0.104],
    ],
    turnOf(fine, 14, 6),
  );
  const roll = dice(31);
  const reeds = Array.from({ length: fine ? 7 : 4 }, (_, i) => {
    const lean = (i / 6 - 0.5) * 0.7 + (roll() - 0.5) * 0.12;
    const sway = (roll() - 0.5) * 0.5;
    const long = 0.17 + roll() * 0.03;
    return rod(
      [
        [0, 0.02, 0],
        [Math.sin(lean) * long, 0.02 + Math.cos(lean) * long, Math.sin(sway) * long * 0.4],
      ],
      0.0016,
      1,
      4,
    );
  });
  return [
    glass(T.glass, bottle),
    gloss(oil, liquid),
    gloss(T.brass, collar),
    ...reeds.map((reed) => matte(T.rattan, reed)),
    print('cedar', wrapped(0.0365, 0.016, 0.058, 1.25, fine ? 6 : 2, { square: 3 }), card),
  ];
};

/** A tall vase: glazed to the shoulder, bare clay at the foot. */
export const vase: GoodsMaker = (fine, [glaze = T.cream, clay = T.clay]) => {
  const [a, e] = [turnOf(fine, 26, 12), easeOf(fine, 4)];
  const foot = spun(
    eased(
      [
        [0, 0],
        [0.034, 0, 0.004],
        [0.04, 0.03],
        [0.0498, 0.062],
      ],
      easeOf(fine, 1),
    ),
    a,
  );
  const body = spun(
    eased(
      [
        [0.05, 0.062],
        [0.066, 0.12, 0.06],
        [0.04, 0.2, 0.05],
        [0.026, 0.236, 0.02],
        [0.034, 0.262, 0.01],
        [0.0325, 0.264],
        [0.0245, 0.238, 0.012],
        [0.03, 0.2],
      ],
      e,
    ),
    a,
  );
  return [matte(clay, seated(foot, 0.26, 0.14)), gloss(glaze, body)];
};

/** A round clock, standing on its edge: a case, a printed face, hands under glass. */
export const clock: GoodsMaker = (fine, [caseTone = T.black, trim = T.brass]) => {
  const a = turnOf(fine, 36, 16);
  const r = 0.13;
  const shell = spun(
    eased(
      [
        [0, 0],
        [r - 0.006, 0, 0.005],
        [r, 0.012, 0.006],
        [r, 0.034, 0.004],
        [r - 0.004, 0.04, 0.003],
        [r - 0.012, 0.04],
        [r - 0.014, 0.03],
      ],
      easeOf(fine),
    ),
    a,
  );
  const stand = (shape: BufferGeometry): BufferGeometry =>
    shape.rotateX(Math.PI / 2).translate(0, r, -0.02);
  const face = roundel(r - 0.013, a, [0, r, 0.0095]);
  const lens = spun(
    [
      [r - 0.0125, 0.034],
      [r - 0.03, 0.0375],
      [0, 0.0375],
    ],
    a,
  );
  const pin = spun(
    [
      [0, 0.031],
      [0.006, 0.031],
      [0.005, 0.034],
      [0, 0.0345],
    ],
    turnOf(fine, 10, 5),
  );
  return [
    gloss(caseTone, stand(shell)),
    print('clock', face),
    glass(T.glass, stand(lens)),
    gloss(trim, stand(pin)),
  ];
};

/** One standing frame: a moulding, a mount, a picture and a strut behind. */
function frameAt(
  fine: boolean,
  size: readonly [number, number],
  border: number,
  tones: readonly [string, string],
  picture: LabelId,
  at: At,
  turn: number,
  lean = 0.16,
  margin = 0.13,
): Piece[] {
  const [w, h] = size;
  const moulding = cut(roundedRect(w, h, 0.004, 1), 0.016, 0.004, fine, [
    roundedRect(w - border * 2, h - border * 2, 0.001, 1),
  ]).translate(0, h / 2, 0);
  const mount = flat(w - border * 2 + 0.002, h - border * 2 + 0.002, [0, h / 2, 0.002]);
  const inset = Math.min(w, h) * margin;
  const shown = flat(w - border * 2 - inset * 2, h - border * 2 - inset * 2, [
    0,
    h / 2,
    0.002 + PROUD,
  ]);
  const back = block([w - 0.004, h - 0.004, 0.004], 0.001, [0, h / 2, -0.004], false);
  /* The strut hangs from high on the back and reaches the shelf behind the frame. */
  const hung: At = [0, h * 0.8 * Math.cos(lean), -0.008 - h * 0.8 * Math.sin(lean)];
  const splay = 0.3;
  const reach = hung[1] / Math.cos(splay);
  const strut = set(
    block([w * 0.22, reach, 0.004], 0.001, [0, -reach / 2, 0], false).rotateX(splay),
    hung,
  );
  const place = (shape: BufferGeometry): BufferGeometry =>
    set(shape.rotateX(-lean), at, [0, turn, 0]);
  return [
    gloss(tones[0], place(moulding)),
    matte(tones[1], place(mount)),
    print(picture, place(shown)),
    matte(T.card, place(back)),
    matte(T.card, set(strut, at, [0, turn, 0])),
  ];
}

/** Two small frames with a snapshot in each. */
export const photoFrames: GoodsMaker = (fine, [frame = T.oak, mount = T.paper]) => [
  ...frameAt(
    fine,
    [0.13, 0.17],
    0.012,
    [frame, mount],
    'snapA',
    [-0.07, 0, -0.03],
    0.22,
    0.16,
    0.05,
  ),
  ...frameAt(
    fine,
    [0.11, 0.11],
    0.011,
    [frame, mount],
    'snapB',
    [0.078, 0, 0.03],
    -0.3,
    0.16,
    0.05,
  ),
];

const PRINTS: Readonly<Record<string, LabelId>> = {
  [T.oak]: 'arches',
  [T.black]: 'hills',
  [T.white]: 'frond',
  [T.walnut]: 'moon',
};

/** A framed print, leaning: a different picture in each frame. */
export const framedPrint: GoodsMaker = (fine, [frame = T.oak, mount = T.paper]) =>
  frameAt(fine, [0.3, 0.4], 0.014, [frame, mount], PRINTS[frame] ?? 'arches', [0, 0, 0], 0, 0.1);

/** A bedside lamp: a turned base, a brass neck, a drum shade and a flex. */
export const bedsideLamp: GoodsMaker = (fine, [base = T.cream, shade = T.oat, metal = T.brass]) => {
  const [a, e] = [turnOf(fine, 24, 8), easeOf(fine, 3)];
  const body = spun(
    eased(
      [
        [0, 0],
        [0.05, 0, 0.004],
        [0.052, 0.012, 0.006],
        [0.03, 0.03, 0.02],
        [0.058, 0.09, 0.06],
        [0.024, 0.16, 0.04],
        [0.014, 0.17, 0.006],
        [0, 0.17],
      ],
      e,
    ),
    a,
  );
  const neck = spun(
    [
      [0.012, 0.168],
      [0.012, 0.21],
      [0.016, 0.212],
      [0.016, 0.224],
      [0, 0.224],
    ],
    turnOf(fine, 12, 5),
  );
  const bulb = spun(
    eased(
      [
        [0.012, 0.224],
        [0.03, 0.262, 0.03],
        [0, 0.292, 0.03],
      ],
      easeOf(fine, 3),
    ),
    turnOf(fine, 12, 5),
  );
  const drum = spun(
    [
      [0.092, 0.2],
      [0.076, 0.33],
    ],
    a,
  );
  const lining = spun(
    [
      [0.0745, 0.33],
      [0.0905, 0.2],
    ],
    a,
  );
  const band = (y: number, r: number): BufferGeometry =>
    spun(
      [
        [r - 0.0005, y - 0.003],
        [r + 0.0012, y - 0.003],
        [r + 0.0012, y + 0.003],
        [r - 0.0005, y + 0.003],
      ],
      a,
    );
  const flex = rod(
    [
      [0, 0.006, -0.05],
      [0.02, 0.003, -0.085],
      [0.07, 0.003, -0.1],
      [0.12, 0.003, -0.08],
    ],
    0.0022,
    fine ? 8 : 3,
    4,
  );
  return [
    gloss(base, seated(body, 0.2, 0.12)),
    gloss(metal, neck),
    { surface: 'glow', colour: T.bulb, shape: bulb },
    matte(shade, drum),
    matte(T.white, lining),
    gloss(metal, bar(fine, [-0.079, 0.29, 0], [0.079, 0.29, 0], 0.0018, 4)),
    matte(shade, band(0.203, 0.0916)),
    ...(fine ? [matte(shade, band(0.327, 0.0764))] : []),
    matte(T.charcoal, flex),
  ];
};

/** Two lidded boxes, stacked: a slot for a hand and a holder for a label. */
export const storageBoxes: GoodsMaker = (fine, [cloth = T.oat, trim = T.walnut]) => {
  const one = (size: At, lift: number, shift: number, label: LabelId): Piece[] => {
    const [w, h, d] = size;
    const lid = h * 0.24;
    const tub = block(
      [w - 0.008, h - lid + 0.004, d - 0.008],
      0.006,
      [shift, lift + (h - lid) / 2, 0],
      fine,
    );
    const top = block([w, lid, d], 0.007, [shift, lift + h - lid / 2, 0], fine);
    const holder = block(
      [0.062, 0.03, 0.003],
      0.001,
      [shift, lift + (h - lid) * 0.52, d / 2 - 0.004],
      fine,
      1,
    );
    const slip = flat(0.052, 0.022, [shift, lift + (h - lid) * 0.52, d / 2 - 0.0025 + PROUD]);
    return [matte(cloth, tub), matte(cloth, top), gloss(trim, holder), print(label, slip, T.paper)];
  };
  return [
    ...one([0.3, 0.15, 0.22], 0, 0, 'notYours'),
    ...one([0.25, 0.12, 0.19], 0.15, 0.012, 'mine'),
  ];
};
