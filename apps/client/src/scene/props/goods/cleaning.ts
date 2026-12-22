/**
 * Under the sink: bottles, a box and a pack of sponges. Metres, standing on
 * zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import { block, type Corner, cut, eased, flat, PROUD, seated, set, spun, wrapped } from './form.ts';
import { hugging } from './kit.ts';
import { type GoodsMaker, gloss, matte, type Piece, print } from './piece.ts';

const turnOf = (fine: boolean, near = 22, far = 11): number => (fine ? near : far);
const easeOf = (fine: boolean, near = 2): number => (fine ? near : 0);

/** A ridged screw cap, `r` wide, sitting at `y`. */
function cap(fine: boolean, r: number, y: number, tall: number): BufferGeometry {
  return spun(
    eased(
      [
        [r, y],
        [r, y + tall, 0.003],
        [0, y + tall],
      ],
      fine ? 1 : 0,
    ),
    fine ? 14 : 6,
  );
}

/** Washing-up liquid: a waisted squeeze bottle with a pull-up spout. */
export const washingUp: GoodsMaker = (fine, [liquid = T.leafLight, trim = T.white]) => {
  const [a, e] = [turnOf(fine), easeOf(fine, 3)];
  const section = { deep: 0.6 };
  const corners: readonly Corner[] = [
    [0, 0],
    [0.044, 0, 0.008],
    [0.047, 0.05, 0.03],
    [0.04, 0.1, 0.04],
    [0.045, 0.15, 0.03],
    [0.02, 0.19, 0.022],
    [0.02, 0.2],
  ];
  const body = spun(eased(corners, e), a, section);
  const collar = spun(
    eased(
      [
        [0.022, 0.196],
        [0.022, 0.214, 0.003],
        [0.01, 0.218],
        [0.008, 0.236, 0.002],
        [0, 0.237],
      ],
      fine ? 1 : 0,
    ),
    fine ? 14 : 6,
  );
  return [
    gloss(liquid, seated(body, 0.2, 0.14)),
    gloss(trim, collar),
    hugging(fine, 'dishes', corners, 0.062, 0.14, 1.5, T.paper, {
      ...section,
      near: 22,
      far: 11,
      ease: 3,
    }),
  ];
};

/** Surface spray: a flat bottle under a trigger head. */
export const spray: GoodsMaker = (fine, [liquid = T.sky, trim = T.white]) => {
  const [a, e] = [turnOf(fine), easeOf(fine, 3)];
  const section = { deep: 0.56, square: 2.6 };
  const body = spun(
    eased(
      [
        [0, 0],
        [0.046, 0, 0.008],
        [0.048, 0.1, 0.03],
        [0.03, 0.15, 0.03],
        [0.018, 0.168, 0.012],
        [0.018, 0.18],
      ],
      e,
    ),
    a,
    section,
  );
  const neck = spun(
    [
      [0.02, 0.176],
      [0.02, 0.194],
      [0.016, 0.196],
    ],
    fine ? 14 : 6,
  );
  /* The head in profile, nozzle to the left: cut from a sheet and rounded. */
  const head = cut(
    [
      [-0.06, 0.232],
      [-0.06, 0.212],
      [-0.03, 0.208],
      [-0.016, 0.196],
      [0.016, 0.196],
      [0.03, 0.204],
      [0.034, 0.224],
      [0.02, 0.24],
      [-0.03, 0.242],
    ],
    0.03,
    0.007,
    fine,
  );
  const nozzle = block([0.012, 0.016, 0.016], 0.003, [-0.064, 0.222, 0], fine, 1);
  const trigger = cut(
    [
      [-0.034, 0.21],
      [-0.044, 0.176],
      [-0.04, 0.16],
      [-0.032, 0.162],
      [-0.034, 0.178],
      [-0.022, 0.204],
    ],
    0.016,
    0.004,
    fine,
  );
  return [
    gloss(liquid, seated(body, 0.2, 0.14)),
    gloss(trim, neck),
    gloss(trim, head),
    gloss(T.tomato, nozzle),
    gloss(trim, trigger),
    print('surfaces', wrapped(0.047, 0.022, 0.1, 1.2, fine ? 8 : 3, section), T.paper),
  ];
};

/** Bleach: a squat square bottle, an offset neck and a ridged cap. */
export const bleach: GoodsMaker = (fine, [body = T.white, top = T.sky]) => {
  const [a, e] = [turnOf(fine), easeOf(fine, 3)];
  const section = { deep: 0.66, square: 3.2 };
  const bottle = spun(
    eased(
      [
        [0, 0],
        [0.05, 0, 0.008],
        [0.052, 0.13, 0.03],
        [0.022, 0.172, 0.02],
        [0.022, 0.182],
      ],
      e,
    ),
    a,
    section,
  );
  const ridges = cap(fine, 0.026, 0.18, 0.03);
  return [
    gloss(body, seated(bottle, 0.2, 0.14)),
    gloss(top, ridges),
    print('bleach', wrapped(0.0512, 0.034, 0.118, 1.05, fine ? 8 : 3, section), T.paper),
  ];
};

/** Laundry powder: a printed box with a tear strip along the top. */
export const powder: GoodsMaker = (fine, [card = T.sky, flap = T.white]) => {
  const [w, h, d] = [0.17, 0.2, 0.075];
  const box = block([w, h, d], 0.004, [0, h / 2, 0], fine, 1);
  const front = flat(w - 0.012, w - 0.012, [0, h * 0.44, d / 2 + PROUD]);
  const strip = block([w + 0.001, 0.012, d + 0.001], 0.003, [0, h - 0.022, 0], fine, 1);
  const scoop = block([0.03, 0.004, 0.02], 0.002, [0, h + 0.001, 0], fine, 1);
  return [
    matte(card, seated(box, h, 0.12)),
    print('powder', front, card),
    matte(flap, strip),
    matte(flap, scoop),
  ];
};

/** Three sponges in a paper band: foam underneath, a scourer on top. */
export const sponges: GoodsMaker = (fine, [foam = T.lemon, scour = T.deepSage]) => {
  const out: Piece[] = [];
  const [w, d] = [0.105, 0.068];
  for (let i = 0; i < 3; i += 1) {
    const lift = i * 0.037;
    const turn = (i - 1) * 0.05;
    const place = (shape: BufferGeometry): BufferGeometry => set(shape, [0, lift, 0], [0, turn, 0]);
    out.push(
      matte(foam, place(block([w, 0.026, d], 0.008, [0, 0.013, 0], fine))),
      matte(scour, place(block([w, 0.011, d], 0.004, [0, 0.0305, 0], fine, 1))),
    );
  }
  const band = block([0.034, 0.113, d + 0.003], 0.002, [0, 0.0555, 0], fine, 1);
  out.push(matte(T.paper, band));
  out.push(print('ticket', flat(0.028, 0.014, [0, 0.07, d / 2 + 0.0016 + PROUD]), T.paper));
  return out;
};
