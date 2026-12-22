/**
 * The rebuilt home's own pieces (`look: 'loft'`), built to a raccoon's sizes.
 *
 * Real construction, softened: joinery with thickness and shadow gaps,
 * stuffed upholstery, cloth that folds, a fire with logs in it. Each is a
 * list of parts merged with the room, so a whole living room of them costs
 * one draw for each surface. In the object's own space: x along its width,
 * z towards the room, the floor at 0.
 */

import type { InteriorObjectDef, ObjectKind } from '@roomate/content';
import { ball, box, cylinder, lathe, tube, type Part, type PartExtra } from '../shapes.tsx';
import { cloth } from '../softForms.ts';
import { hearth } from './loft/hearth.ts';
import { C, CLOTH, made, TIMBER } from './loft/kit.ts';
import { library } from './loft/library.ts';
import {
  coffeeTable,
  drumTable,
  gourdLamp,
  knitPouf,
  logBasket,
  velvetSofa,
} from './loft/seating.ts';

/** A steel-framed mill window: slim bars in a grid, a deep oak sill inside. */
function millWindow(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const frame = 0.055;
  const bar = 0.024;
  const columns = Math.max(2, Math.round(w / 0.5));
  const rows = 4;
  const parts: Part[] = [
    ...[-1, 1].map((s) => box(C.iron, [(s * (w - frame)) / 2, h / 2, 0], [frame, h, 0.07])),
    ...[-1, 1].map((s) => box(C.iron, [0, h / 2 + (s * (h - frame)) / 2, 0], [w, frame, 0.07])),
    box('#cfe0e6', [0, h / 2, 0], [w - frame, h - frame, 0.008], { surface: 'pane' }),
    box(C.oak, [0, -0.03, 0.13], [w + 0.06, 0.05, 0.24], TIMBER),
  ];
  for (let i = 1; i < columns; i += 1) {
    parts.push(box(C.iron, [-w / 2 + (i * w) / columns, h / 2, 0], [bar, h - frame, 0.045]));
  }
  for (let i = 1; i < rows; i += 1) {
    parts.push(box(C.iron, [0, (i * h) / rows, 0], [w - frame, bar, 0.045]));
  }
  return parts;
}

/** Linen drapes drawn back either side of a window, on an iron pole. */
function drapes(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const pole = h - 0.03;
  const each = 0.5;
  return [
    cylinder(C.iron, [0, pole, 0], [0.013, 0.013, w], { turn: [0, 0, Math.PI / 2] }),
    ...[-1, 1].flatMap((s) => [
      ball(C.iron, [(s * w) / 2, pole, 0], 0.032),
      made(
        C.linen,
        [s * (w / 2 - each / 2 - 0.04), 0, 0],
        cloth(
          [
            [0, pole - 0.03, 0],
            [0, h * 0.5, 0.005],
            [0, 0.015, 0.02],
          ],
          each,
          { folds: 5, depth: 0.032, flare: 1.12, steps: 6 },
        ),
        CLOTH,
      ),
    ]),
  ];
}

/** A ball of wool's outline, sat a little flat. */
const WOOL = [
  [0.001, 0],
  [0.03, 0.006],
  [0.052, 0.034],
  [0.055, 0.058],
  [0.04, 0.094],
  [0.001, 0.109],
] as const;

/** A ball of pale wool the cat has had: where it rolled to, near the rug's corner, and its thread. */
function catsWool(w: number, d: number): Part[] {
  const x = -w / 2 + 1.85;
  const z = d / 2 - 1.05;
  return [
    lathe('#dfe3da', [x, 0.013, z], WOOL, { ...CLOTH, sides: 14 }),
    /* The winding: loops laid over one another at every angle. */
    ...Array.from({ length: 9 }, (_, i) =>
      tube(
        i % 2 === 0 ? '#f2f1e6' : '#b9c4bd',
        [x, 0.068, z],
        Array.from({ length: 9 }, (_, k) => {
          const a = (k / 9) * Math.PI * 2;
          const out = 0.054;
          return [
            Math.cos(a) * out,
            Math.sin(a) * out * Math.cos(i * 0.9),
            Math.sin(a) * out * Math.sin(i * 0.9),
          ] as const;
        }),
        0.0055,
        { closed: true, sides: 3, turn: [i * 0.7, i * 1.3, i * 0.4] },
      ),
    ),
    tube(
      '#eef0e6',
      [x, 0.03, z],
      [
        [0, -0.01, 0],
        [-0.16, -0.012, 0.1],
        [-0.34, -0.012, 0.02],
        [-0.24, -0.002, -0.2],
        [-0.02, -0.002, -0.24],
        [0.1, -0.002, -0.4],
      ],
      0.005,
      { sides: 4 },
    ),
  ];
}

/** The rug's own body and its fringe, and the cat's wool run out across it. `LoftPrints` lays on the pattern. */
function knottedRug(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const flat: PartExtra = { surface: 'floor' };
  const count = Math.round(d / 0.045);
  return [
    box('#cdbb98', [0, 0.006, 0], [w, 0.012, d], flat),
    ...Array.from({ length: count }, (_, i) => {
      const z = -d / 2 + ((i + 0.5) * d) / count;
      const turn = [0, ((i * 7) % 5) * 0.09 - 0.18, 0] as const;
      return [-1, 1].map((s) =>
        box(C.cream, [s * (w / 2 + 0.035), 0.005, z], [0.075, 0.008, 0.013], { ...flat, turn }),
      );
    }).flat(),
    ...catsWool(w, d),
  ];
}

/** The kinds the loft builds for itself. */
export const LOFT_BUILDERS: Readonly<
  Partial<Record<ObjectKind, (object: InteriorObjectDef) => Part[]>>
> = {
  glazing: millWindow,
  curtains: drapes,
  bookcase: library,
  sofa: velvetSofa,
  fireplace: hearth,
  rug: knottedRug,
  'coffee-table': coffeeTable,
  'side-table': drumTable,
  'table-lamp': gourdLamp,
  pouf: knitPouf,
  basket: logBasket,
};
