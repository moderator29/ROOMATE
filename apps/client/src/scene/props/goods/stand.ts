/**
 * What the things in a shop window stand on, ten ways (`GOODS_WINDOW_STANDS`):
 * the plinth, and the pile under each thing that is held up.
 *
 * Plain painted parts and few triangles, so a window costs no more calls for
 * being unlike the one beside it.
 */

import { GOODS_TONE as T, GOODS_WINDOW, type WindowStand } from '@roomate/content';
import { box, cylinder, type Part, type Vec3 } from '../shapes.tsx';
import { pushed, sheet, spun } from './form.ts';

const { depth } = GOODS_WINDOW;

/** One storey of a pile, in metres: every height a thing stands at is so many of these. */
const STOREY = 0.14;

/** What is to be held up: the middle of its foot on the plinth, its room, and how high it goes. */
export interface Held {
  readonly x: number;
  readonly z: number;
  readonly wide: number;
  readonly deep: number;
  readonly up: number;
}

const made = (colour: string, geometry: NonNullable<ReturnType<typeof sheet>>): Part => ({
  shape: { form: 'made', geometry },
  colour,
  at: [0, 0, 0],
});

/** Pleats across the front of something: a skirt hanging from `top` to the floor of it. */
function skirt(colour: string, width: number, from: number, top: number, z: number): Part {
  const folds = Math.max(8, Math.round(width / 0.05));
  return made(
    colour,
    sheet(folds, 1, (u, v) => [
      (u - 0.5) * width,
      from + v * (top - from),
      z + (Math.round(u * folds) % 2 === 0 ? 0.002 : 0.036) * (1 - v * 0.7),
    ]),
  );
}

/** The plinth, its foot on the floor. */
export function plinthParts({ plinth, high, front }: WindowStand, width: number): Part[] {
  const body = T[plinth];
  const face = depth / 2;
  if (front === 'planks') {
    const planks = 3;
    const each = high / planks;
    return [
      box(T.black, [0, high / 2, -0.008], [width - 0.01, high - 0.004, depth - 0.016]),
      ...Array.from({ length: planks }, (_, i) =>
        box(body, [0, each * (i + 0.5), 0], [width, each - 0.012, depth]),
      ),
    ];
  }
  if (front === 'capped')
    return [
      box(T.charcoal, [0, (high - 0.05) / 2, -0.02], [width - 0.05, high - 0.05, depth - 0.05]),
      box(body, [0, high - 0.025, 0], [width, 0.05, depth]),
    ];
  const parts = [box(body, [0, high / 2, 0], [width, high, depth])];
  if (front === 'skirt') parts.push(skirt(body, width, 0.004, high, face));
  else parts.push(box(T.charcoal, [0, 0.02, 0.001], [width + 0.002, 0.04, depth + 0.002]));
  return parts;
}

/** A pile of `storeys` boxes, each `size` of its own. */
const piled = (
  held: Held,
  floor: number,
  count: number,
  one: (i: number, y: number, tall: number) => Part[],
): Part[] =>
  Array.from({ length: count }, (_, i) => {
    const tall = held.up / count;
    return one(i, floor + tall * (i + 0.5), tall);
  }).flat();

/** What holds one thing up, standing on the plinth at `floor`. */
export function standParts({ shape, tones, high: floor }: WindowStand, held: Held): Part[] {
  const { x, z, wide, deep, up } = held;
  const storeys = Math.round(up / STOREY);
  const tone = (i: number): string => T[tones[i % tones.length] ?? tones[0]];
  const middle: Vec3 = [x, floor + up / 2, z];
  switch (shape) {
    case 'tiers':
      return piled(held, floor, storeys, (i, y, tall) => {
        const out = (storeys - 1 - i) * 0.02;
        return [box(tone(i), [x, y, z], [wide + out, tall, deep + out])];
      });
    case 'slabs':
      return piled(held, floor, storeys * 2, (i, y, tall) => {
        const [aside, out] = [[0.008, -0.01, 0.002, -0.004][i % 4] ?? 0, i % 2 === 0 ? 0 : 0.018];
        return [box(tone(i), [x + aside, y, z], [wide - out, tall - 0.002, deep - out])];
      });
    case 'bricks':
      return piled(held, floor, storeys, (i, y, tall) => [
        box(
          tone(i + Math.round(Math.abs(x) * 7)),
          [x, y, z],
          [wide - 0.01, tall - 0.003, deep - 0.01],
          {
            turn: [0, [0.07, -0.09, 0.05][i % 3] ?? 0, 0],
          },
        ),
      ]);
    case 'books':
      return piled(held, floor, storeys * 2, (i, y, tall) => {
        const aside = [0, 0.012, -0.008, 0.006, -0.012, 0.004][i % 6] ?? 0;
        const cover = tone(i + Math.round(Math.abs(x) * 5));
        const board = 0.012;
        return [
          box(T.vellum, [x + aside, y, z - 0.004], [wide - 0.016, tall - board * 2, deep - 0.014]),
          ...[-1, 1].map((side) =>
            box(cover, [x + aside, y + side * (tall / 2 - board / 2), z], [wide, board, deep]),
          ),
        ];
      });
    case 'crates':
      return [
        box(tone(1), middle, [wide - 0.014, up - 0.002, deep - 0.014]),
        ...piled(held, floor, storeys * 2, (_, y, tall) => [
          box(tone(0), [x, y, z], [wide, tall - 0.016, deep]),
        ]),
      ];
    case 'shelves': {
      const back = -depth / 2 + 0.026;
      const front = z + deep / 2;
      const thick = 0.026;
      return [
        box(
          tone(0),
          [x, floor + up - thick / 2, (back + front) / 2],
          [wide + 0.02, thick, front - back],
        ),
        box(
          tone(1),
          [x, floor + up - thick / 2, front + 0.002],
          [wide + 0.024, thick + 0.004, 0.008],
        ),
      ];
    }
    case 'drums':
      return [cylinder(tone(0), middle, [0.5, 0.5, up], { scale: [wide * 1.04, 1, deep * 1.04] })];
    case 'logs':
      return [
        cylinder(tone(0), middle, [0.5, 0.53, up], { scale: [wide * 1.02, 1, deep * 1.02] }),
        cylinder(tone(1), [x, floor + up + 0.0005, z], [0.44, 0.44, 0.002], {
          scale: [wide * 1.02, 1, deep * 1.02],
        }),
      ];
    case 'cloth': {
      /* Pleats all round, deeper at the hem: every other line of points is drawn in. */
      const around = 22;
      let point = 0;
      const cloth = pushed(
        spun(
          [
            [0.5, 0.004],
            [0.47, up],
            [0, up + 0.001],
          ],
          around,
          { square: 4 },
        ),
        (at) => {
          const drawnIn = (point % (around + 1)) % 2 === 1;
          point += 1;
          const out = at.y > up * 0.5 ? 1.02 : drawnIn ? 0.94 : 1.16;
          at.set(x + at.x * wide * out, at.y + floor, z + at.z * deep * out);
        },
      );
      return [made(tone(0), cloth)];
    }
    case 'stools': {
      const seat = 0.03;
      return [
        cylinder(tone(0), [x, floor + up - seat / 2, z], [0.5, 0.47, seat], {
          scale: [wide * 1.04, 1, deep * 1.04],
        }),
        ...[0.3, 2.4, 4.5].map((round) =>
          box(
            tone(1),
            [
              x + Math.cos(round) * wide * 0.34,
              floor + (up - seat) / 2,
              z + Math.sin(round) * deep * 0.34,
            ],
            [0.022, up - seat, 0.022],
          ),
        ),
      ];
    }
  }
}
