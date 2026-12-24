/**
 * Everything that hangs on a wall, plus the openings and the balcony rail.
 *
 * Dressing the walls is the single biggest difference between the flat we had
 * and the isometric boards: pictures, a clock, open shelves with objects on
 * them, a pinboard, bunting, a painted sign and a curtained window.
 */

import { glowOf } from '../warmth.ts';
import {
  AUTO_DOOR,
  DOOR_PLATES,
  isRiverPicture,
  PALETTE,
  PROPS,
  STREET_DOORS,
  type InteriorObjectDef,
} from '@roomate/content';
import { box, cylinder, lightPool, type Part, type PartExtra } from '../shapes.tsx';
import { LEVER_HEIGHT_M } from '../doorLever.ts';
import { NODE } from './kitchen.ts';
import { riverPicture } from './riverPicture.ts';
import { plateGlyph } from './building.ts';

/** How wide the frame's moulding is, and how much paper shows inside it. */
const FRAME = 0.028;
const MOUNT_BORDER = 0.035;

/**
 * Where the photograph lies in a frame: its size, the height of its middle
 * and how far out from the object's centre plane it sits. `WallArt` lays the
 * picture there, so the frame built here and the photograph always agree.
 */
export function pictureMount(o: InteriorObjectDef): {
  readonly width: number;
  readonly height: number;
  readonly y: number;
  readonly face: number;
} {
  const inset = (FRAME + MOUNT_BORDER) * 2;
  return {
    width: o.width - inset,
    height: o.height - inset,
    y: o.height / 2,
    face: o.depth / 2 + 0.006,
  };
}

/**
 * A picture frame: four mouldings standing proud of a paper mount, so the
 * photograph sits in a rebate. What is in it is a photograph of the game
 * (`scene/WallArt.tsx`).
 */
export function picture(o: InteriorObjectDef): Part[] {
  if (isRiverPicture(o)) return riverPicture(o);
  const { width: w, depth: d, height: h } = o;
  return [
    box(PROPS.paper, [0, h / 2, d / 2 - 0.004], [w - FRAME, h - FRAME, 0.012]),
    box(PROPS.charcoal, [0, h / 2, -0.004], [w - 0.004, h - 0.004, d - 0.008]),
    ...[-1, 1].flatMap((side) => [
      box(PROPS.charcoal, [(side * (w - FRAME)) / 2, h / 2, d / 2 - 0.002], [FRAME, h, 0.024]),
      box(
        PROPS.charcoal,
        [0, h / 2 + (side * (h - FRAME)) / 2, d / 2 - 0.002],
        [w - FRAME * 2, FRAME, 0.024],
      ),
    ]),
  ];
}

export function clock(o: InteriorObjectDef): Part[] {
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

export function shelf(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const top = 0.035;
  return [
    box(PROPS.woodPale, [0, top / 2, 0], [w, top, d]),
    // Black steel brackets, and a warm LED strip under the front edge: the
    // shelf niches of reference 16 are lit from below, not painted.
    ...[-w / 2 + 0.1, w / 2 - 0.1].map((x) =>
      box(PROPS.charcoal, [x, -0.05, -d / 2 + 0.04], [0.03, 0.1, d * 0.6]),
    ),
    box(PROPS.glowWarm, [0, -0.007, d / 2 - 0.03], [w * 0.9, 0.012, 0.02], { surface: 'glow' }),
    // What sits on it, tone on tone (VISUAL-REBOOT §2.4): a few books in
    // linen and charcoal, a pale jar and a plant in a stone pot.
    ...[0, 1, 2, 3].map((i) =>
      box(
        [PROPS.linen, PROPS.applianceShade, PROPS.charcoal, PROPS.paper][i] ?? PROPS.linen,
        [-w / 2 + 0.1 + i * 0.045, top + h * 0.3, 0],
        [0.035, h * 0.6, d * 0.6],
        { turn: [0, 0, i === 3 ? 0.18 : 0] },
      ),
    ),
    cylinder(PROPS.applianceWhite, [w * 0.1, top + h * 0.22, 0], [0.055, 0.06, h * 0.44]),
    cylinder(PROPS.applianceShade, [w * 0.3, top + h * 0.17, 0], [0.06, 0.05, h * 0.34]),
    cylinder(PROPS.leaf, [w * 0.3, top + h * 0.45, 0], [0.02, 0.09, h * 0.26], { surface: 'leaf' }),
  ];
}

export function pinboard(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const notes: readonly (readonly [number, number, number, string])[] = [
    [-w * 0.26, h * 0.62, 0.22, PROPS.paper],
    [w * 0.04, h * 0.58, -0.14, PROPS.linen],
    [w * 0.3, h * 0.38, 0.1, PROPS.paper],
    [-w * 0.18, h * 0.26, -0.2, PROPS.rugStripe],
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

export function bunting(o: InteriorObjectDef): Part[] {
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
export function sign(o: InteriorObjectDef): Part[] {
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

export function window(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  // Thin bars on deep glass: with the pale `sky` behind a thick white
  // frame the whole window read as one blank rectangle at phone size.
  const bar = 0.028;
  const floor = -(o.elevation ?? 0);
  /*
   * A frame round an opening, not a slab over one. The wall is cut right
   * through behind a window (`windowHoles` in `Apartment.tsx`), so the
   * frame is four members and the glass between them lets the street in:
   * `docs/QUALITY-BAR.md`, windows with frames and glass and a real view.
   */
  const rim = 0.08;
  const frameDepth = d * 0.5;
  return [
    ...[-1, 1].map((side) =>
      box(PALETTE.trimWhite, [(side * (w + rim)) / 2, h / 2, 0], [rim, h + rim * 2, frameDepth]),
    ),
    ...[-1, 1].map((side) =>
      box(PALETTE.trimWhite, [0, h / 2 + (side * (h + rim)) / 2, 0], [w, rim, frameDepth]),
    ),
    /* A tint and no more: a pane that greys the street greys whatever is seen through it. */
    box(PROPS.glass, [0, h / 2, d * 0.1], [w, h, 0.02], { surface: 'soft', opacity: 0.03 }),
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
    /*
     * The cream hem, narrower than the sage band it is sewn onto.
     *
     * It used to be the same width, so the hem's left and right faces and
     * the band's stood in exactly the same two planes, with the hem sitting
     * inside the band. Two surfaces at one depth is a coin toss the depth
     * buffer makes again every frame, and the camera moving re-tosses it —
     * which is the blinking the founder reported beside the window frame.
     * A hair in on each side, and the geometry decides instead of rounding.
     */
    ...[-1, 1].map((side) =>
      box(PROPS.curtain, [(side * (w + 0.2)) / 2, h * 0.16, d * 0.62], [w * 0.24, 0.1, 0.066], {
        surface: 'leaf',
      }),
    ),
    // Daylight on the floor under the window.
    ...lightPool(glowOf(o), [0, floor + 0.013, 1], w * 0.9),
  ];
}

export function door(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  /*
   * The leaf swings as one piece: frame, both panels and the handle.
   *
   * This door is laid out the other way round from the fridge's: `w` is the
   * leaf's thickness and `d` is its width, so the hinge is an edge in z, not
   * in x. The handle sits at z = +0.3d, which puts the hinge at the far
   * edge — a handle on the hinge side would be a door you cannot open.
   */
  const hinge: readonly [number, number, number] = [0, 0, -d / 2];
  const swings = { node: NODE.frontDoor, pivot: hinge } as const;
  const own = STREET_DOORS.find(({ objectId }) => objectId === o.id)?.leaf;
  if (own !== undefined)
    return [
      /* Up to the head of its doorway: nothing of the street shows over it. */
      box(own.paint, [0, (h + HEAD_GAP_M) / 2, 0], [w, h + HEAD_GAP_M, d], swings),
      box(PROPS.gold, [0, 0.13, 0], [w + 0.012, 0.16, d - 0.08], { ...swings, surface: 'gloss' }),
      ...(own.keyhole ? keyhole(w, h, swings) : []),
      ...lever(w, d, swings),
    ];
  return [
    /* A flush charcoal leaf with a black-steel lever, the front door of the
       ROOMATE duplex carried inside (reference 16's palette). */
    box(PROPS.charcoal, [0, h / 2, 0], [w, h, d], swings),
    box(PROPS.screen, [w * 0.52, h * 0.5, 0], [0.008, h * 0.96, 0.012], swings),
    ...lever(w, d, swings),
    ...numberPlate(o, swings),
  ];
}

/** The doorway is this much taller than a door object's leaf, metres. */
const HEAD_GAP_M = 0.09;

/** A keyhole big enough to look through, in a brass edge, on both faces: the lettings office's joke and its sign. */
function keyhole(w: number, h: number, extra: PartExtra): Part[] {
  const daylight = '#dcebe4';
  const y = h * 0.66;
  return [1, -1].flatMap((side) =>
    (
      [
        [PROPS.gold, 0.02, w / 2 + 0.004, 'gloss'],
        [daylight, 0, w / 2 + 0.009, 'glow'],
      ] as const
    ).flatMap(([colour, rim, out, surface]) => [
      cylinder(colour, [side * out, y, 0], [0.13 + rim, 0.13 + rim, 0.008], {
        ...extra,
        surface,
        turn: [0, 0, Math.PI / 2],
      }),
      /* The slot under it, wider step by step to its foot. */
      ...[0, 1, 2, 3, 4, 5, 6].map((step) =>
        box(
          colour,
          [side * out, y - 0.12 - step * 0.045, 0],
          [0.008, 0.046 + rim * 2, 0.11 + step * 0.022 + rim * 2],
          { ...extra, surface },
        ),
      ),
    ]),
  );
}

/** The lever on both faces of a door object, by its free edge at a raccoon's elbow. */
function lever(w: number, d: number, extra: PartExtra): Part[] {
  const { edge, rose, neck, bar } = AUTO_DOOR.lever;
  const across: PartExtra = { ...extra, turn: [0, 0, Math.PI / 2] };
  const z = d / 2 - edge;
  const y = LEVER_HEIGHT_M;
  return [1, -1].flatMap((side) => {
    const at = (out: number): number => side * (w / 2 + out);
    return [
      cylinder(
        PROPS.steel,
        [at(rose.deep / 2), y, z],
        [rose.radius, rose.radius, rose.deep],
        across,
      ),
      cylinder(PROPS.steel, [at(neck.out / 2), y, z], [neck.radius, neck.radius, neck.out], across),
      cylinder(
        PROPS.steel,
        [at(neck.out), y, z - bar.length / 2],
        [bar.radius, bar.radius, bar.length + bar.radius * 2],
        { ...extra, turn: [Math.PI / 2, 0, 0] },
      ),
    ];
  });
}

/** How tall one block of a flat number is, in metres. */
const PLATE_CELL = 0.032;

/**
 * The flat number screwed to a door, where a building puts it.
 *
 * Three identical brown leaves on one landing tell a player nothing about
 * which one is theirs, and the landing had exactly that. The number is the
 * building's own, cut from blocks the way the lift's indicator is, and it
 * swings with the leaf because that is what it is fixed to.
 */
function numberPlate(o: InteriorObjectDef, swings: PartExtra): Part[] {
  const plate = DOOR_PLATES[o.id];
  if (plate === undefined) return [];
  const { width: w, height: h } = o;
  const y = h * 0.76;
  const characters = [...plate];
  const span = PLATE_CELL * 4.5;
  /*
   * On both faces, because a door leaf does not say which way it was hung.
   * The landing doors are laid out along the wall and turned a quarter, so
   * which of the two faces the landing sees depends on the quarter, and a
   * number painted on the wrong one is a blank door. Only ever one of them
   * is in shot, and both merge into the same two meshes.
   */
  return [-1, 1].flatMap((side) => {
    const face = side * w * 0.52;
    return [
      box(PROPS.charcoal, [face, y, 0], [0.012, PLATE_CELL * 6.4, span * characters.length + 0.03]),
      ...characters.flatMap((character, index) =>
        plateGlyph(
          character,
          PLATE_CELL,
          [face + side * 0.012, y, side * (characters.length / 2 - index - 0.5) * span],
          { axis: 'z', reverse: side > 0, ...swings },
        ),
      ),
    ];
  });
}

export function rail(o: InteriorObjectDef): Part[] {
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
