/**
 * Everything that hangs on a wall, plus the openings and the balcony rail.
 *
 * Dressing the walls is the single biggest difference between the flat we had
 * and the isometric boards: pictures, a clock, open shelves with objects on
 * them, a pinboard, bunting, a painted sign and a curtained window.
 */

import { glowOf } from '../warmth.ts';
import { PALETTE, PROPS, type ObjectDef } from '@roomate/content';
import { box, cylinder, lightPool, type Part } from '../shapes.tsx';

export function picture(o: ObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    box(PALETTE.woodWarm, [0, h / 2, 0], [w, h, d]),
    box(PROPS.paper, [0, h / 2, d / 2 + 0.006], [w - 0.07, h - 0.07, 0.01]),
    // A plain two-band picture: a sky over a hill, never a photograph.
    box(PROPS.sky, [0, h * 0.62, d / 2 + 0.012], [w - 0.11, h * 0.38, 0.01]),
    box(PROPS.leafDeep, [0, h * 0.33, d / 2 + 0.012], [w - 0.11, h * 0.2, 0.01]),
  ];
}

export function clock(o: ObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const r = Math.min(w, h) / 2;
  return [
    cylinder(PALETTE.woodWarm, [0, h / 2, 0], [r, r, d], { turn: [Math.PI / 2, 0, 0] }),
    cylinder(PROPS.paper, [0, h / 2, d / 2 + 0.006], [r * 0.86, r * 0.86, 0.01], {
      turn: [Math.PI / 2, 0, 0],
    }),
    box(PROPS.charcoal, [0, h / 2 + r * 0.26, d / 2 + 0.014], [0.014, r * 0.52, 0.01]),
    box(PROPS.charcoal, [r * 0.2, h / 2, d / 2 + 0.014], [r * 0.4, 0.014, 0.01]),
  ];
}

export function shelf(o: ObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const top = 0.035;
  return [
    box(PROPS.woodPale, [0, top / 2, 0], [w, top, d]),
    ...[-w / 2 + 0.1, w / 2 - 0.1].map((x) =>
      box(PALETTE.woodWarm, [x, -0.05, -d / 2 + 0.04], [0.03, 0.1, d * 0.6]),
    ),
    // What sits on it: a row of books, a jar and a small pot.
    ...[0, 1, 2, 3].map((i) =>
      box(
        [PROPS.bookA, PROPS.bookB, PROPS.bookC, PROPS.leafDeep][i] ?? PROPS.bookA,
        [-w / 2 + 0.1 + i * 0.045, top + h * 0.3, 0],
        [0.035, h * 0.6, d * 0.6],
        { turn: [0, 0, i === 3 ? 0.18 : 0] },
      ),
    ),
    cylinder(PROPS.applianceWhite, [w * 0.1, top + h * 0.22, 0], [0.055, 0.06, h * 0.44]),
    cylinder(PROPS.pot, [w * 0.3, top + h * 0.17, 0], [0.06, 0.05, h * 0.34]),
    cylinder(PROPS.leaf, [w * 0.3, top + h * 0.45, 0], [0.02, 0.09, h * 0.26], { surface: 'leaf' }),
  ];
}

export function pinboard(o: ObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const notes: readonly (readonly [number, number, number, string])[] = [
    [-w * 0.26, h * 0.62, 0.22, PROPS.paper],
    [w * 0.04, h * 0.58, -0.14, PROPS.buntingB],
    [w * 0.3, h * 0.38, 0.1, PROPS.paper],
    [-w * 0.18, h * 0.26, -0.2, PROPS.buntingD],
  ];
  return [
    box(PALETTE.woodWarm, [0, h / 2, 0], [w, h, d]),
    box(PROPS.cork, [0, h / 2, d / 2 + 0.006], [w - 0.07, h - 0.07, 0.01]),
    ...notes.flatMap(([x, y, tilt, colour]) => [
      box(colour, [x, y, d / 2 + 0.014], [w * 0.2, h * 0.28, 0.008], { turn: [0, 0, tilt] }),
      cylinder(PROPS.buntingA, [x, y + h * 0.1, d / 2 + 0.022], [0.008, 0.008, 0.012], {
        turn: [Math.PI / 2, 0, 0],
      }),
    ]),
  ];
}

export function bunting(o: ObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const flags = Math.max(4, Math.round(w / 0.3));
  const colours = [PROPS.buntingA, PROPS.buntingB, PROPS.buntingC, PROPS.buntingD];
  const parts: Part[] = [];
  for (let i = 0; i < flags; i += 1) {
    const t = (i + 0.5) / flags;
    const x = -w / 2 + t * w;
    // The string sags in the middle, so the run reads as hung, not painted.
    const sag = Math.sin(t * Math.PI) * h * 0.4;
    const flag = h * 0.52;
    parts.push(
      box(PALETTE.woodWarm, [x, h - sag, 0], [w / flags + 0.01, 0.012, 0.012], {
        turn: [0, 0, Math.cos(t * Math.PI) * 0.22],
      }),
      box(
        colours[i % colours.length] ?? PROPS.buntingA,
        [x, h - sag - flag * 0.42, 0],
        [flag * 0.62, flag * 0.62, d * 0.3],
        { turn: [0, 0, Math.PI / 4], surface: 'leaf' },
      ),
    );
  }
  return parts;
}

/** A 3 by 5 block alphabet, enough for the one painted sign on the wall. */
const GLYPHS: Record<string, readonly string[]> = {
  G: ['111', '100', '101', '101', '111'],
  O: ['111', '101', '101', '101', '111'],
  D: ['110', '101', '101', '101', '110'],
  V: ['101', '101', '101', '101', '010'],
  I: ['111', '010', '010', '010', '111'],
  B: ['110', '101', '110', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  S: ['111', '100', '111', '001', '111'],
};

const SIGN_LINES = ['GOOD', 'VIBES'] as const;

/**
 * The painted wall sign from the founder's board. Letters are built from
 * little blocks rather than a font, so there is no typeface to download and
 * nothing to go wrong at 40 px tall on a phone.
 */
export function sign(o: ObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const widest = Math.max(...SIGN_LINES.map((line) => line.length * 4 - 1));
  const cell = w / (widest + 1);
  const parts: Part[] = [];
  SIGN_LINES.forEach((line, row) => {
    const lineWidth = (line.length * 4 - 1) * cell;
    const startX = -lineWidth / 2;
    const baseY = (SIGN_LINES.length - 1 - row) * 6 * cell;
    [...line].forEach((letter, index) => {
      const glyph = GLYPHS[letter];
      if (!glyph) return;
      glyph.forEach((bits, r) => {
        [...bits].forEach((bit, c) => {
          if (bit !== '1') return;
          parts.push(
            box(
              PROPS.gold,
              [startX + (index * 4 + c + 0.5) * cell, baseY + (4.5 - r) * cell, d / 2],
              [cell, cell, d * 0.6],
            ),
          );
        });
      });
    });
  });
  return parts;
}

export function window(o: ObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  // Thin bars on deep glass: with the pale `sky` behind a thick white
  // frame the whole window read as one blank rectangle at phone size.
  const bar = 0.028;
  const floor = -(o.elevation ?? 0);
  return [
    box(PALETTE.trimWhite, [0, h / 2, 0], [w + 0.16, h + 0.16, d * 0.5]),
    box(PROPS.glass, [0, h / 2, d * 0.1], [w, h, 0.02]),
    box(PALETTE.trimWhite, [0, h / 2, d * 0.3], [bar, h, 0.028]),
    ...[h * 0.3, h * 0.7].map((y) => box(PALETTE.trimWhite, [0, y, d * 0.3], [w, bar, 0.028])),
    // Sill, pelmet and a curtain either side, as in references 04 and 25.
    box(PALETTE.trimWhite, [0, -0.06, d * 0.5], [w + 0.3, 0.08, 0.18]),
    // A wooden pelmet over sage curtains with a cream hem, as reference 25
    // hangs them. Cream curtains on a cream frame read as one pale slab.
    box(PALETTE.woodWarm, [0, h + 0.18, d * 0.55], [w + 0.42, 0.14, 0.1]),
    ...[-1, 1].map((side) =>
      box(
        PROPS.curtainBand,
        [(side * (w + 0.2)) / 2, h * 0.5 + 0.08, d * 0.6],
        [w * 0.26, h + 0.16, 0.07],
        { surface: 'leaf' },
      ),
    ),
    ...[-1, 1].map((side) =>
      box(PROPS.curtain, [(side * (w + 0.2)) / 2, h * 0.16, d * 0.62], [w * 0.26, 0.1, 0.07], {
        surface: 'leaf',
      }),
    ),
    // Daylight on the floor under the window.
    ...lightPool(glowOf(o), [0, floor + 0.013, 1], w * 0.9),
  ];
}

export function door(o: ObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    box(PALETTE.woodWarm, [0, h / 2, 0], [w, h, d]),
    box(PROPS.woodPale, [w * 0.6, h * 0.62, 0], [0.012, h * 0.3, d * 0.56]),
    box(PROPS.woodPale, [w * 0.6, h * 0.26, 0], [0.012, h * 0.3, d * 0.56]),
    cylinder(PROPS.gold, [w * 0.9, h * 0.46, d * 0.3], [0.03, 0.03, 0.05], {
      turn: [0, 0, Math.PI / 2],
    }),
  ];
}

export function rail(o: ObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const posts = Math.max(3, Math.round(w / 0.18));
  return [
    box(PROPS.rail, [0, h - 0.03, 0], [w, 0.06, d * 1.4]),
    box(PROPS.rail, [0, h * 0.42, 0], [w, 0.035, d]),
    ...Array.from({ length: posts }, (_, i) =>
      box(PROPS.rail, [-w / 2 + ((i + 0.5) * w) / posts, h / 2, 0], [0.025, h, 0.025]),
    ),
    ...[-w / 2 + 0.03, w / 2 - 0.03].map((x) =>
      box(PROPS.rail, [x, h / 2, 0], [0.055, h, d * 1.2]),
    ),
  ];
}
