/**
 * The building's shared parts: the stair, the lift and the pigeonholes.
 *
 * Matching apartment references 03 to 06, 04 the target: flat matte colour,
 * chunky low-poly masses with a visible thickness to every slab, nothing
 * glossy and nothing metallic. A stair is a stack of boxes with a rail; a
 * lift is a pair of doors in a surround with a warm gold panel beside it, the
 * one gold in the game, from brand board 01. No new colours are invented —
 * every surface here is already a material the flat pays for.
 */

import { LIFT_INDICATORS, PALETTE, PROPS, type InteriorObjectDef } from '@roomate/content';
import { box, cylinder, type Part, type PartExtra } from '../shapes.tsx';

/**
 * The glyphs a plate in this building can show, on the seven-by-five
 * grid the game's own lettering uses. The digits are the lift's floors; the
 * three letters are the flat numbers on the landing doors, which is the only
 * other place in the world a character is cut out of blocks.
 */
const PLATE_GLYPHS: Readonly<Record<string, readonly string[]>> = {
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
};

/**
 * One floor character, built out of little gold blocks, centred on the
 * origin of whatever it is handed to: five `cell`s tall and a little over
 * three and a half wide, cut on a grid of seven by five. It was three blocks
 * across, where a 3 can only be a backwards E, and that is how it was read.
 *
 * A plate on the north wall is read by a raccoon standing in the room and
 * looking north, so their left hand is world -x and the first column goes
 * there. It ran the other way until this pass, which is why the 3 over the
 * lift doors on the third floor was its own mirror image in every landing
 * screenshot taken since — nobody had read it as a number.
 */
export interface GlyphOptions extends PartExtra {
  /**
   * Which way the glyph's columns run. The lift's indicator faces the room
   * across the north wall, so its columns lie in x; a plate on a door leaf
   * faces the same way but the leaf's width is laid out in z, so its columns
   * lie there instead.
   */
  readonly axis?: 'x' | 'z';
  /**
   * Which way along that axis the columns run. A plate is read from the side
   * it faces, so the face on the other side of a door leaf needs its columns
   * the other way round or the number comes out as its own mirror image.
   */
  readonly reverse?: boolean;
  readonly colour?: string;
  /** Thickness of each little block, into the surface it is fixed to. */
  readonly relief?: number;
}

export function plateGlyph(
  character: string,
  cell: number,
  at: readonly [number, number, number],
  options: GlyphOptions = {},
): Part[] {
  const rows = PLATE_GLYPHS[character];
  if (rows === undefined) return [];
  const { axis = 'x', colour = PROPS.gold, relief = 0.012, reverse = false, ...extra } = options;
  const block = (cell * 5) / 7;
  const parts: Part[] = [];
  rows.forEach((row, r) => {
    const y = at[1] + (3 - r) * block;
    /* One box to a run of blocks: rounder letters for fewer triangles. */
    for (const run of row.matchAll(/1+/g)) {
      const length = run[0].length * block;
      const across = (run.index + run[0].length / 2 - 2.5) * block * (reverse ? -1 : 1);
      parts.push(
        box(
          colour,
          axis === 'x' ? [at[0] + across, y, at[2]] : [at[0], y, at[2] + across],
          axis === 'x' ? [length, block, relief] : [relief, block, length],
          { surface: 'glow', ...extra },
        ),
      );
    }
  });
  return parts;
}

/** How many treads a flight is cut into. Enough to read as stairs at phone size. */
const TREADS = 9;

/**
 * A flight going up, with the underside of the flight above it coming down
 * the other way: what a stairwell actually looks like from a landing.
 */
export function stair(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const rise = h / TREADS;
  const run = (d * 0.62) / TREADS;
  const flightWidth = w * 0.58;
  const parts: Part[] = [];

  for (let i = 0; i < TREADS; i += 1) {
    const y = rise * (i + 0.5);
    const z = -d / 2 + run * (i + 0.5);
    parts.push(
      box(PROPS.tilePale, [-w / 2 + flightWidth / 2, y, z], [flightWidth, rise, run]),
      // A dark nosing on each tread, so a flight reads as steps rather than
      // as one pale wedge when the camera is above it.
      box(
        PALETTE.shadow,
        [-w / 2 + flightWidth / 2, y + rise / 2 - 0.012, z + run / 2 - 0.01],
        [flightWidth, 0.024, 0.02],
      ),
    );
  }

  // The newel, the handrail climbing with the flight, and the balusters.
  const railRise = 0.95;
  parts.push(
    box(
      PROPS.rail,
      [-w / 2 + flightWidth + 0.04, h * 0.5, -d / 2 + (run * TREADS) / 2],
      [0.07, h, 0.07],
    ),
  );
  for (let i = 0; i < TREADS; i += 2) {
    const z = -d / 2 + run * (i + 0.5);
    const y = rise * (i + 0.5);
    parts.push(
      box(PROPS.rail, [-w / 2 + flightWidth - 0.05, y + railRise / 2, z], [0.03, railRise, 0.03]),
      box(
        PALETTE.woodWarm,
        [-w / 2 + flightWidth - 0.05, y + railRise, z],
        [0.09, 0.05, run * 2.1],
      ),
    );
  }

  // The flight overhead, coming down the other way: a raked soffit, which is
  // what tells a player at a glance that the stair goes up as well as down.
  parts.push(
    box(
      PROPS.applianceShade,
      [w / 2 - flightWidth / 2, h * 0.86, d * 0.1],
      [flightWidth, 0.14, d * 0.7],
      {
        turn: [-0.42, 0, 0],
      },
    ),
    // The half-landing the flight arrives on.
    box(PROPS.tilePale, [0, h - 0.07, d / 2 - 0.35], [w, 0.14, 0.7]),
  );
  return parts;
}

/**
 * A lift: two leaves in a surround, a call panel and the floor indicator.
 *
 * Three things changed after the first landing was photographed on a phone.
 * The reveal behind the leaves was `PALETTE.shadow`, which under this light
 * rig read as a hole punched in the wall — the references have no black in
 * them anywhere, so it is now the same charcoal as the panel. The call panel
 * sat at `w / 2`, so half of it hung off the surround and over the wainscot
 * behind. And the indicator was a cream bar on a dark plate, which at phone
 * size read as a sticker rather than as a lit sign: it now shows the floor
 * the doors open onto, in the game's own lettering, which is the one number
 * in the building worth reading.
 */
export function lift(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const face = d / 2;
  /** The jamb either side of the opening: room for the buttons to live on. */
  const jamb = 0.22;
  const opening = w - jamb * 2;
  const leaf = (opening - 0.06) / 2;
  const plate = LIFT_INDICATORS[o.id] ?? null;
  return [
    // The surround, deeper than the leaves so it frames them.
    box(PROPS.applianceShade, [0, h / 2, 0], [w, h, d]),
    box(PROPS.rail, [0, (h - 0.12) / 2, face + 0.01], [opening, h - 0.12, 0.02]),
    /*
     * The two leaves, parted by a hair so the joint reads. They stop short
     * of the lintel so the indicator has a wall to hang on: at full height
     * the plate shared a back plane with the leaf and the two z-fought into
     * a band of stripes, which the first ground-floor screenshot caught.
     */
    box(PROPS.steel, [-(leaf / 2 + 0.015), h * 0.42, face + 0.03], [leaf, h * 0.78, 0.05]),
    box(PROPS.steel, [leaf / 2 + 0.015, h * 0.42, face + 0.03], [leaf, h * 0.78, 0.05]),
    // A brushed band across both, at hand height.
    box(PROPS.applianceWhite, [0, h * 0.46, face + 0.055], [opening - 0.12, 0.05, 0.012]),
    // The call panel on the jamb: charcoal plate, gold button, from board 01.
    box(PROPS.charcoal, [w / 2 - jamb / 2, h * 0.46, face + 0.02], [0.14, 0.3, 0.03]),
    cylinder(PROPS.gold, [w / 2 - jamb / 2, h * 0.46, face + 0.04], [0.035, 0.035, 0.02], {
      turn: [Math.PI / 2, 0, 0],
      surface: 'glow',
    }),
    // The indicator over the doors, and the floor it is lit with.
    box(PROPS.charcoal, [0, h - 0.22, face + 0.075], [0.46, 0.3, 0.03]),
    ...(plate === null ? [] : plateGlyph(plate, 0.044, [0, h - 0.22, face + 0.095])),
  ];
}

/** The pigeonholes: a grid of little doors, each one somebody's post. */
export function postbox(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const cols = Math.max(2, Math.round(w / 0.38));
  const rows = Math.max(2, Math.round(h / 0.34));
  const cellW = (w - 0.06) / cols;
  const cellH = (h - 0.06) / rows;
  const parts: Part[] = [box(PROPS.charcoal, [0, h / 2, 0], [w, h, d])];
  for (let c = 0; c < cols; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      const x = -w / 2 + 0.03 + cellW * (c + 0.5);
      const y = 0.03 + cellH * (r + 0.5);
      parts.push(
        box(PROPS.woodPale, [x, y, d / 2 + 0.008], [cellW - 0.035, cellH - 0.035, 0.016]),
        // The slot, and a dot of gold for the lock.
        box(PALETTE.shadow, [x, y + cellH * 0.22, d / 2 + 0.02], [cellW * 0.52, 0.016, 0.006]),
        box(PROPS.gold, [x + cellW * 0.3, y - cellH * 0.16, d / 2 + 0.02], [0.022, 0.022, 0.006]),
      );
    }
  }
  // One letter left sticking out of a hole, because it always is.
  parts.push(
    box(
      PROPS.paper,
      [-w / 2 + 0.03 + cellW * 1.5, 0.03 + cellH * 0.5, d / 2 + 0.07],
      [cellW * 0.5, 0.01, 0.1],
    ),
  );
  return parts;
}
