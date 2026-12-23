import { PALETTE, PROPS, type InteriorObjectDef } from '@roomate/content';
import { ball, box, disc, type Part } from '../shapes.tsx';

/** One house of the row: from where, how wide, how tall to the eaves, as shares of the picture. */
type House = readonly [from: number, wide: number, eaves: number, gable: boolean];
const FAR: readonly House[] = [
  [0.02, 0.09, 0.56, false],
  [0.13, 0.06, 0.7, false],
  [0.21, 0.11, 0.5, true],
  [0.36, 0.07, 0.64, false],
  [0.55, 0.12, 0.52, true],
  [0.7, 0.06, 0.76, false],
  [0.78, 0.08, 0.6, false],
  [0.88, 0.1, 0.5, true],
];
const NEAR: readonly House[] = [
  [0, 0.13, 0.36, true],
  [0.13, 0.1, 0.42, false],
  [0.23, 0.14, 0.33, true],
  [0.44, 0.12, 0.38, true],
  [0.56, 0.09, 0.45, false],
  [0.65, 0.15, 0.34, true],
  [0.84, 0.16, 0.39, true],
];
const RIVER = 0.17;

/**
 * Riverside at dusk, cut from thin board and laid in steps: the towers, the
 * Row in front of them, the river, and somebody on a roof who should be in
 * bed. Shapes and not a print, so it is as sharp from a hand away as from
 * across the room.
 */
export function riverPicture({ width, height, depth }: InteriorObjectDef): Part[] {
  const rim = 0.03;
  const [w, h] = [width - rim * 2, height - rim * 2];
  const back = -depth / 2;
  const step = 0.007;
  const at = (share: number): number => (share - 0.5) * w;
  const board = (layer: number, colour: string, x: number, y: number, bw: number, bh: number) =>
    box(colour, [x, rim + y, back + 0.012 + layer * step], [bw, bh, step]);
  const row = (houses: readonly House[], layer: number, colours: readonly string[]): Part[] =>
    houses.flatMap(([from, wide, eaves, gable], i): Part[] => {
      const colour = colours[i % colours.length] ?? PROPS.bookA;
      const [x, bw, top] = [at(from + wide / 2), wide * w, eaves * h];
      /* A square stood on its corner, its lower half behind the house. */
      const roof = box(
        colour,
        [x, rim + top, back + 0.0115 + layer * step],
        [bw * 0.705, bw * 0.705, step],
        { turn: [0, 0, Math.PI / 4] },
      );
      const panes = [0.3, 0.7].flatMap((u, n) =>
        (i + n) % 2 === 0
          ? [board(layer + 0.6, PROPS.bookC, x + (u - 0.5) * bw, top * 0.78, 0.022, 0.03)]
          : [],
      );
      return [board(layer, colour, x, top / 2, bw, top), ...(gable ? [roof] : []), ...panes];
    });
  const [roofX, roofY] = [at(0.495), rim + 0.38 * h + 0.12 * w * 0.5];
  const front = back + 0.012 + 3.6 * step;
  return [
    box(PALETTE.woodWarm, [0, height / 2, back + 0.005], [width, height, 0.01]),
    board(0, PROPS.linen, 0, h / 2, w, h),
    disc(PROPS.bookC, [at(0.29), rim + h * 0.8, back + 0.012 + step], h * 0.085, {
      turn: [Math.PI / 2, 0, 0],
    }),
    ...row(FAR, 1, [PROPS.linenBlue, PROPS.linenDeep]),
    ...row(NEAR, 3, [PROPS.bookA, PROPS.cork, PROPS.cushionShade]),
    board(5, PROPS.linenDeep, 0, (RIVER * h) / 2, w, RIVER * h),
    board(6, PROPS.leafDeep, 0, h * 0.02, w, h * 0.04),
    ...[0.12, 0.34, 0.61, 0.83].map((x, i) =>
      board(5.7, PROPS.linenBlue, at(x), h * (0.07 + (i % 2) * 0.05), w * 0.1, 0.006),
    ),
    /* Somebody. */
    ball(PROPS.charcoal, [roofX, roofY + 0.028, front], 0.022, { scale: [0.9, 1.25, 0.3] }),
    ball(PROPS.charcoal, [roofX, roofY + 0.064, front], 0.017, { scale: [1.15, 1, 0.3] }),
    ...[-1, 1].map((s) =>
      ball(PROPS.charcoal, [roofX + s * 0.013, roofY + 0.079, front], 0.0065, {
        scale: [1, 1, 0.4],
      }),
    ),
    ...[0, 1, 2, 3].map((n) =>
      box(
        n % 2 === 0 ? PROPS.charcoal : PROPS.linen,
        [roofX + 0.024 + n * 0.009, roofY + 0.014 - n * 0.006, front],
        [0.01, 0.016, 0.006],
        { turn: [0, 0, -0.6] },
      ),
    ),
    /* The frame, proud of it all. */
    ...[-1, 1].flatMap((s) => [
      box(PALETTE.woodWarm, [(s * (width - rim)) / 2, height / 2, 0], [rim, height, depth]),
      box(PALETTE.woodWarm, [0, height / 2 + (s * (height - rim)) / 2, 0], [width, rim, depth]),
    ]),
  ];
}
