/**
 * The small things on every surface. Ten of these beat one more big object:
 * they are what makes a room look lived in rather than furnished.
 *
 * All of them are `solid: false` in the data, so a raccoon walks straight
 * through a pile of books rather than getting stuck on a mug.
 */

import { PALETTE, PROPS, type InteriorObjectDef } from '@roomate/content';
import { box, cylinder, round, type Part } from '../shapes.tsx';

export function mug(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    cylinder(PROPS.applianceWhite, [0, h / 2, 0], [w * 0.42, w * 0.36, h]),
    cylinder(PROPS.woodPale, [0, h - 0.012, 0], [w * 0.34, w * 0.34, 0.01]),
    box(PROPS.applianceWhite, [w * 0.46, h * 0.58, 0], [0.02, h * 0.5, 0.025]),
  ];
}

export function books(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const colours = [PROPS.bookA, PROPS.bookB, PROPS.bookC];
  const count = 3;
  return Array.from({ length: count }, (_, i) =>
    round(
      colours[i % colours.length] ?? PROPS.bookA,
      [0, (h / count) * (i + 0.5), 0],
      [w - i * 0.02, h / count - 0.008, d - i * 0.015],
      { turn: [0, i * 0.12 - 0.12, 0] },
    ),
  );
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
    cylinder(PROPS.buntingB, [0, h * 0.94, 0], [w * 0.15, w * 0.15, h * 0.1]),
  ];
}

export function laptop(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    box(PROPS.steel, [0, 0.012, 0], [w, 0.024, d]),
    box(PROPS.charcoal, [0, 0.026, 0], [w - 0.05, 0.004, d - 0.05]),
    box(PROPS.steel, [0, h * 0.55, -d / 2 + 0.02], [w, h * 0.95, 0.02], { turn: [-0.22, 0, 0] }),
    box(PROPS.glowCool, [0, h * 0.55, -d / 2 + 0.035], [w - 0.04, h * 0.8, 0.008], {
      turn: [-0.22, 0, 0],
      surface: 'glow',
    }),
  ];
}

export function slippers(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [-1, 1].flatMap((side) => [
    round(PROPS.cushion, [(side * w) / 4, h / 2, 0], [w * 0.4, h, d], {
      turn: [0, side * 0.12, 0],
    }),
    round(PALETTE.fabric, [(side * w) / 4, h * 0.85, -d * 0.22], [w * 0.38, h * 0.5, d * 0.4], {
      turn: [0, side * 0.12, 0],
    }),
  ]);
}

export function basket(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PROPS.applianceWhite, [0, h / 2, 0], [w, h, d]),
    /* The rim stands a couple of millimetres proud of the weave. Flush, its
       top face and the basket's were the same plane and the same size, and
       two up-facing surfaces at one depth is a coin toss the depth buffer
       re-tosses every time the camera moves — a lid that blinks. */
    round(PROPS.applianceShade, [0, h - 0.018, 0], [w + 0.03, 0.044, d + 0.03]),
    // Washing spilling over the edge.
    round(PROPS.linenBlue, [-w * 0.12, h + 0.03, 0], [w * 0.5, 0.1, d * 0.7]),
    round(PROPS.buntingA, [w * 0.2, h + 0.05, w * 0.05], [w * 0.3, 0.09, d * 0.5]),
  ];
}
