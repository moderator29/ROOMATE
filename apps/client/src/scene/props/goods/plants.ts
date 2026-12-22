/**
 * What grows, and what it grows in. Metres, standing on zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import {
  type At,
  block,
  dice,
  eased,
  leaf,
  pushed,
  rod,
  seated,
  set,
  spun,
  toned,
  wrapped,
} from './form.ts';
import type { LabelId } from './labelArt.ts';
import { type GoodsMaker, gloss, matte, type Piece, print } from './piece.ts';

const turnOf = (fine: boolean, near = 20, far = 10): number => (fine ? near : far);
const easeOf = (fine: boolean, near = 2): number => (fine ? near : 0);

/** A pot: `r` at the rim, `tall` high, a rolled lip, and soil to just under it. */
function potAt(
  fine: boolean,
  r: number,
  tall: number,
  around: number,
  at: At,
  taper = 0.74,
  e = easeOf(fine),
): { readonly shell: BufferGeometry; readonly soil: BufferGeometry } {
  const lip = Math.min(0.012, tall * 0.16);
  const shell = spun(
    eased(
      [
        [0, 0],
        [r * taper, 0, r * 0.08],
        [r * 0.97, tall - lip],
        [r, tall - lip],
        [r, tall, 0.002],
        [r - 0.004, tall, 0.002],
        /* The inside of the lip, which only a near lens can see over. */
        ...(fine ? [[r - 0.006, tall - lip * 1.6] as const] : []),
      ],
      e,
    ),
    around,
  ).translate(...at);
  const soil = toned(
    spun(
      [
        [r - 0.005, tall - lip * 1.4],
        [r * 0.5, tall - lip * 1.1],
        [0, tall - lip * 0.9],
      ],
      around,
    ),
    (p) => 0.8 + 0.2 * Math.min(1, Math.hypot(p.x, p.z) / r),
  ).translate(...at);
  return { shell, soil };
}

/** A succulent: a rosette of fat leaves in a small glazed pot. */
export const succulent: GoodsMaker = (fine, [glaze = T.white, green = T.leafLight]) => {
  const a = turnOf(fine, 20, 11);
  const { shell, soil } = potAt(fine, 0.052, 0.062, a, [0, 0, 0], 0.8);
  const petal = (long: number, lift: number, turn: number, tilt: number): BufferGeometry =>
    set(
      spun(
        eased(
          [
            [0, 0],
            [0.011, long * 0.25, 0.008],
            [0.0125, long * 0.6, 0.01],
            [0, long, 0.006],
          ],
          fine ? 1 : 0,
        ),
        fine ? 6 : 4,
        { deep: 0.5 },
      ),
      [Math.sin(turn) * 0.006, lift, Math.cos(turn) * 0.006],
      [tilt, turn, 0],
    );
  const rings: readonly (readonly [count: number, long: number, tilt: number])[] = fine
    ? [
        [8, 0.05, 1.12],
        [7, 0.044, 0.72],
        [5, 0.034, 0.3],
      ]
    : [
        [5, 0.05, 1.1],
        [3, 0.04, 0.4],
      ];
  const leaves = rings.flatMap(([count, long, tilt], ring) =>
    Array.from({ length: count }, (_, i) =>
      toned(
        petal(long, 0.052 + ring * 0.004, (i / count) * Math.PI * 2 + ring * 0.5, tilt),
        (p) => 0.74 + 0.26 * Math.min(1, Math.hypot(p.x, p.z) / 0.04 + (p.y - 0.05) / 0.04),
      ),
    ),
  );
  return [
    gloss(glaze, seated(shell, 0.062, 0.1)),
    matte(T.soil, soil),
    ...leaves.map((one) => matte(green, one)),
  ];
};

/** A cactus: a ribbed column with a pup beside it and one flower on top. */
export const cactus: GoodsMaker = (fine, [clay = T.pot, green = T.leaf]) => {
  const a = turnOf(fine, 20, 11);
  const { shell, soil } = potAt(fine, 0.05, 0.07, fine ? a : 6, [0, 0, 0]);
  const column = (r: number, tall: number, ribs: number, at: At): BufferGeometry => {
    const around = fine ? ribs * 4 : ribs;
    const body = spun(
      eased(
        [
          [r * 0.8, 0],
          [r, tall * 0.3, tall * 0.2],
          [r * 0.94, tall * 0.8, tall * 0.2],
          [r * 0.5, tall * 0.97, r * 0.4],
          [0, tall],
        ],
        fine ? 3 : 0,
      ),
      around,
    );
    if (fine) {
      pushed(body, (p) => {
        const k = 1 + 0.11 * Math.cos(Math.atan2(p.x, p.z) * ribs);
        p.x *= k;
        p.z *= k;
      });
      toned(body, (p) => 0.72 + 0.28 * (0.5 + 0.5 * Math.cos(Math.atan2(p.x, p.z) * ribs)));
    }
    return body.translate(...at);
  };
  const flower = set(
    spun(
      eased(
        [
          [0, 0],
          [0.006, 0.002],
          [0.011, 0.012, 0.004],
          [0.004, 0.009],
          [0, 0.008],
        ],
        0,
      ),
      fine ? 8 : 5,
    ),
    [0.004, 0.196, 0.003],
    [0.2, 0, -0.2],
  );
  return [
    matte(clay, seated(shell, 0.07, 0.12)),
    matte(T.soil, soil),
    matte(green, column(0.027, 0.14, 8, [0, 0.06, 0])),
    matte(green, column(0.015, 0.05, 6, [0.03, 0.062, 0.012])),
    matte(T.blush, flower),
  ];
};

/** Three pots of herbs on a wooden tray, each with its name on the front. */
export const herbs: GoodsMaker = (fine, [glaze = T.white, wood = T.oak]) => {
  const a = turnOf(fine, 18, 5);
  const tray = block([0.36, 0.014, 0.12], 0.005, [0, 0.007, 0], fine);
  const names: readonly LabelId[] = ['basil', 'chives', 'mint'];
  const roll = dice(5);
  const out: Piece[] = [matte(wood, seated(tray, 0.05, 0.14))];
  names.forEach((name, i) => {
    const x = (i - 1) * 0.116;
    const at: At = [x, 0.014, 0];
    const { shell, soil } = potAt(fine, 0.046, 0.076, a, at, 0.82, fine ? 1 : 0);
    out.push(gloss(glaze, shell), matte(T.soil, soil));
    out.push(
      print(
        name,
        wrapped(0.0424, 0.041, 0.062, 1.0, fine ? 5 : 2, {}, 0.0438).translate(x, 0, 0),
        T.paper,
      ),
    );
    const top = 0.014 + 0.07;
    if (name === 'chives') {
      for (let k = 0; k < (fine ? 10 : 2); k += 1) {
        const [dx, dz] = [(roll() - 0.5) * 0.04, (roll() - 0.5) * 0.04];
        const tall = 0.09 + roll() * 0.05;
        out.push(
          matte(
            T.leaf,
            rod(
              [
                [x + dx, top, dz],
                [x + dx * 1.6, top + tall * 0.6, dz * 1.6],
                [x + dx * 2.6, top + tall, dz * 2.6],
              ],
              0.0017,
              fine ? 3 : 1,
              3,
            ),
          ),
        );
      }
      return;
    }
    const count = fine ? 7 : 2;
    for (let k = 0; k < count; k += 1) {
      const turn = (k / count) * Math.PI * 2 + roll();
      const tilt = 0.25 + roll() * 0.7;
      const basil = name === 'basil';
      const long = (basil ? 0.058 : 0.04) * (0.8 + roll() * 0.4);
      const blades = leaf(long, long * (basil ? 0.72 : 0.6), 0.5, fine, basil ? 0.34 : 0.18, 4);
      const stem = 0.02 + roll() * (basil ? 0.05 : 0.07);
      for (const blade of blades) {
        out.push(
          matte(
            basil ? T.leafLight : T.leaf,
            set(
              blade,
              [x + Math.sin(turn) * 0.008, top + stem, Math.cos(turn) * 0.008],
              [tilt, turn, 0],
            ),
          ),
        );
      }
    }
    out.push(
      matte(
        T.leafDark,
        rod(
          [
            [x, top - 0.006, 0],
            [x, top + 0.06, 0],
          ],
          0.0035,
          1,
          4,
        ),
      ),
    );
  });
  return out;
};

/** A terracotta pot on its saucer, empty, with a drainage hole to prove it. */
export const clayPot: GoodsMaker = (fine, [clay = T.pot, dish = T.pot]) => {
  const [a, e] = [turnOf(fine, 26, 12), easeOf(fine)];
  const saucer = spun(
    eased(
      [
        [0, 0],
        [0.062, 0, 0.004],
        [0.074, 0.016],
        [0.0715, 0.017],
        [0.06, 0.005],
        [0, 0.005],
      ],
      fine ? 1 : 0,
    ),
    a,
  );
  const r = 0.076;
  const tall = 0.13;
  const outside = spun(
    eased(
      [
        [0, 0.005],
        [0.05, 0.005, 0.004],
        [r - 0.006, tall - 0.027],
        [r, tall - 0.027],
        [r + 0.001, tall + 0.005, 0.003],
        [r - 0.005, tall + 0.005, 0.003],
      ],
      e,
    ),
    a,
  );
  const inside = toned(
    spun(
      eased(
        [
          [r - 0.005, tall + 0.005],
          [0.046, 0.012, 0.006],
          [0.008, 0.012],
          [0.008, 0.006],
        ],
        e,
      ),
      a,
    ),
    (p) => 0.55 + 0.45 * Math.min(1, p.y / tall),
  );
  return [matte(dish, seated(saucer, 0.03, 0.14)), matte(clay, outside), matte(clay, inside)];
};

/** A watering can: an oval body, a long spout with a rose, a handle over the back. */
export const wateringCan: GoodsMaker = (fine, [body = T.sage, trim = T.brass]) => {
  const [a, e] = [turnOf(fine, 24, 11), easeOf(fine)];
  const tank = spun(
    eased(
      [
        [0, 0],
        [0.072, 0, 0.006],
        [0.076, 0.13, 0.006],
        [0.072, 0.136],
        [0.066, 0.132],
        [0.066, 0.012, 0.01],
        [0, 0.012],
      ],
      e,
    ),
    a,
    { deep: 0.72 },
  );
  const spout = rod(
    [
      [-0.06, 0.04, 0],
      [-0.12, 0.085, 0],
      [-0.2, 0.16, 0],
    ],
    0.011,
    fine ? 8 : 2,
    fine ? 8 : 4,
  );
  const rose = set(
    spun(
      eased(
        [
          [0.011, 0],
          [0.024, 0.03],
          [0.025, 0.034, 0.002],
          [0.012, 0.038, 0.006],
          [0, 0.039],
        ],
        fine ? 1 : 0,
      ),
      turnOf(fine, 12, 5),
    ),
    [-0.19, 0.15, 0],
    [0, 0, 0.82],
  );
  const handle = rod(
    [
      [0.02, 0.134, 0],
      [0.07, 0.2, 0],
      [0.125, 0.16, 0],
      [0.1, 0.07, 0],
      [0.07, 0.04, 0],
    ],
    0.0075,
    fine ? 14 : 4,
    fine ? 6 : 3,
  ).scale(1, 1, 1.6);
  return [
    gloss(body, seated(tank, 0.14, 0.1)),
    gloss(body, spout),
    gloss(trim, rose),
    gloss(body, handle),
  ];
};
