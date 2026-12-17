/**
 * The small things on every surface. Ten of these beat one more big object:
 * they are what makes a room look lived in rather than furnished.
 *
 * All of them are `solid: false` in the data, so a raccoon walks straight
 * through a pile of books rather than getting stuck on a mug.
 */

import { PROPS, type InteriorObjectDef } from '@roomate/content';
import { box, cylinder, round, type Part } from '../shapes.tsx';

export function mug(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    cylinder(PROPS.applianceWhite, [0, h / 2, 0], [w * 0.42, w * 0.36, h]),
    cylinder(PROPS.woodPale, [0, h - 0.012, 0], [w * 0.34, w * 0.34, 0.01]),
    box(PROPS.applianceWhite, [w * 0.46, h * 0.58, 0], [0.02, h * 0.5, 0.025]),
  ];
}

/**
 * A stack of books.
 *
 * Form from sheet 08's pile: each book is a coloured cover with a block of
 * cream page edges sitting inside it, so the stack reads as paper rather
 * than as three painted slabs.
 */
export function books(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const colours = [PROPS.bookA, PROPS.bookB, PROPS.bookC];
  const count = 3;
  const thick = h / count;
  return Array.from({ length: count }, (_, i) => {
    const bw = w - i * 0.02;
    const bd = d - i * 0.015;
    const spin = i * 0.12 - 0.12;
    const base = thick * i;
    return [
      round(
        colours[i % colours.length] ?? PROPS.bookA,
        [0, base + thick * 0.3, 0],
        [bw, thick * 0.6, bd],
        { turn: [0, spin, 0] },
      ),
      round(PROPS.paper, [0, base + thick * 0.77, 0], [bw - 0.016, thick * 0.34, bd - 0.012], {
        turn: [0, spin, 0],
      }),
    ];
  }).flat();
}

export function bowl(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const fruit: readonly (readonly [number, number, string])[] = [
    [-w * 0.14, 0, PROPS.buntingA],
    [w * 0.13, w * 0.1, PROPS.buntingC],
    [w * 0.02, -w * 0.14, PROPS.buntingB],
  ];
  return [
    cylinder(PROPS.applianceWhite, [0, h * 0.5, 0], [w * 0.5, w * 0.26, h]),
    // Fruit, three of them, barely bigger than a thumbnail.
    ...fruit.map(([x, z, colour]) =>
      cylinder(colour, [x, h + w * 0.06, z], [w * 0.1, w * 0.1, w * 0.14]),
    ),
  ];
}

export function bottle(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    cylinder(PROPS.leafDeep, [0, h * 0.34, 0], [w * 0.34, w * 0.36, h * 0.68]),
    cylinder(PROPS.leafDeep, [0, h * 0.78, 0], [w * 0.14, w * 0.3, h * 0.22]),
    cylinder(PROPS.charcoal, [0, h * 0.94, 0], [w * 0.15, w * 0.15, h * 0.1]),
  ];
}

/**
 * A laptop, open.
 *
 * Form from sheet 09: a rounded wedge of a base with a dark keyboard well
 * and a pale trackpad in front of it, and a lid whose picture sits inside a
 * dark bezel with a margin of the case showing all round. It was four flat
 * boxes, and it is the one prop on a desk a player looks straight at.
 */
export function laptop(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const lid = h * 0.95;
  return [
    round(PROPS.steel, [0, 0.013, 0], [w, 0.026, d]),
    round(PROPS.charcoal, [0, 0.0275, -d * 0.14], [w - 0.05, 0.005, d * 0.54]),
    round(PROPS.applianceShade, [0, 0.0265, d * 0.28], [w * 0.32, 0.003, d * 0.26]),
    box(PROPS.steel, [0, h * 0.55, -d / 2 + 0.02], [w, lid, 0.02], { turn: [-0.22, 0, 0] }),
    box(PROPS.charcoal, [0, h * 0.55, -d / 2 + 0.031], [w - 0.028, lid - 0.028, 0.008], {
      turn: [-0.22, 0, 0],
    }),
    box(PROPS.glowCool, [0, h * 0.55, -d / 2 + 0.038], [w - 0.05, lid - 0.05, 0.008], {
      turn: [-0.22, 0, 0],
      surface: 'glow',
    }),
  ];
}

/**
 * A pair of slippers.
 *
 * Form from sheet 08: a pale sole with the heel open and a rounded blue
 * vamp over the toes. Ours were two red lumps with a redder lump on top.
 */
export function slippers(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [-1, 1].flatMap((side) => [
    round(PROPS.applianceWhite, [(side * w) / 4, h * 0.21, 0], [w * 0.42, h * 0.42, d], {
      turn: [0, side * 0.12, 0],
    }),
    round(PROPS.linenBlue, [(side * w) / 4, h * 0.62, -d * 0.2], [w * 0.4, h * 0.6, d * 0.46], {
      turn: [0, side * 0.12, 0],
    }),
  ]);
}

/**
 * A laundry basket.
 *
 * Form from sheet 08: a cream woven tub, oval, flaring to a rolled rim,
 * with banded weave round its sides and a mound of washing in three colours
 * heaped over the edge. Round, never a box: 16 December, the founder's
 * frame read the old rounded box as a crate.
 */
export function basket(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const r = w / 2;
  const oval: [number, number, number] = [1, 1, d / w];
  /* The tub's radius at a height up it: it flares from the foot to the rim. */
  const at = (y: number): number => r * (0.84 + 0.16 * (y / h));
  const bands = [0.22, 0.42, 0.62, 0.82].map((share) =>
    cylinder(
      PROPS.applianceShade,
      [0, h * share, 0],
      [at(h * share) + 0.006, at(h * share) + 0.006, h * 0.07],
      {
        scale: oval,
      },
    ),
  );
  return [
    cylinder(PROPS.applianceWhite, [0, h / 2, 0], [r, r * 0.84, h], { scale: oval }),
    ...bands,
    /* The rolled rim stands proud of the tub's top, so the two never share a plane. */
    cylinder(PROPS.applianceShade, [0, h - 0.016, 0], [r + 0.016, r + 0.016, 0.04], {
      scale: oval,
    }),
    // Washing heaped over the edge, three colours deep.
    round(PROPS.linenBlue, [-w * 0.12, h + 0.028, 0], [w * 0.56, 0.095, d * 0.72]),
    round(PROPS.buntingA, [w * 0.18, h + 0.062, d * 0.08], [w * 0.4, 0.085, d * 0.5]),
    round(PROPS.buntingB, [-w * 0.06, h + 0.095, -d * 0.1], [w * 0.3, 0.07, d * 0.36]),
  ];
}
