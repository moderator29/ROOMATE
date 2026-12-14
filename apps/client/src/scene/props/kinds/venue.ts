/**
 * The social venue kit.
 *
 * From `docs/refs/sheets/batch-2A-social-venue-kit.png` and
 * `docs/refs/sheets/bonus-venue-entertainment.png`. Both sheets came back as
 * glossy mobile-icon renders; `docs/refs/sheets/00-SHEET-REVIEW.md` records
 * that and `docs/GRAPHICS.md` §0 forbids it, so what is taken from them is
 * the kit list, the silhouette and the proportion. The paint is the flat's
 * own, which is why a room built out of this file belongs to the same game
 * as the flat upstairs.
 *
 * Two cells of those sheets are deliberately not reproduced. The drinks
 * machine at 2A cell 2 closely resembles a real machine type, so the one
 * below is invented: a tall column of taps over a drip tray, which is a
 * thing nobody makes. The dartboard's standard face is handled in
 * `games.ts`, where it is replaced with a target of our own.
 */

import { PALETTE, PROPS, type InteriorObjectDef } from '@roomate/content';
import { ball, box, cone, cylinder, lightPool, round, type Part, type Vec3 } from '../shapes.tsx';
import { glowOf } from '../warmth.ts';

/** A tapered leg, the same one the flat's own furniture stands on. */
function leg(colour: string, at: Vec3, height: number, radius: number): Part {
  return cylinder(colour, [at[0], height / 2, at[2]], [radius * 0.78, radius, height]);
}

/**
 * A panelled front: a frame colour with recessed fields standing in it.
 *
 * The one move that separates a bar from a crate. 2A's counter, its DJ
 * booth and its display case all have it, and so does half the games room.
 */
function panels(colour: string, at: Vec3, size: Vec3, count: number): Part[] {
  const [w, h, d] = size;
  const field = (w - 0.1) / count;
  return Array.from({ length: count }, (_, i) =>
    box(
      colour,
      [at[0] - w / 2 + 0.05 + field * (i + 0.5), at[1], at[2] + d],
      [field - 0.08, h - 0.14, 0.02],
    ),
  );
}

/**
 * 2A cell 1 — the bar counter.
 *
 * A panelled front, a pale top that overhangs it, the back gantry with
 * bottles on two shelves, and the till. The gantry is what makes it a bar:
 * without it the sheet's cell is a reception desk.
 */
export function barCounter(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const top = 0.07;
  const body = h - top;
  const parts: Part[] = [
    round(PALETTE.woodWarm, [0, body / 2, 0], [w, body, d]),
    round(PROPS.woodPale, [0, h - top / 2, 0], [w + 0.08, top, d + 0.08]),
    box(PALETTE.woodWarm, [0, body * 0.92, 0], [w - 0.02, 0.05, d + 0.04]),
    ...panels(PROPS.woodPale, [0, body * 0.5, d / 2], [w, body, 0], 3),
    // The till, on the south end of the top where the camera sees it.
    round(PROPS.charcoal, [w * 0.33, h + 0.11, -d * 0.1], [0.3, 0.22, 0.24]),
    box(PROPS.screen, [w * 0.33, h + 0.16, -d * 0.1 + 0.13], [0.24, 0.16, 0.02], {
      surface: 'glow',
    }),
  ];
  // The gantry behind: two shelves of bottles, in the colours the flat owns.
  const bottles = [PROPS.leafDeep, PROPS.pot, PROPS.linenBlue, PALETTE.accent, PROPS.cushion];
  const back = -d / 2 - 0.26;
  parts.push(
    box(PALETTE.woodWarm, [0, h * 0.62, back], [w * 0.92, 0.06, 0.3]),
    box(PALETTE.woodWarm, [0, h * 1.02, back], [w * 0.92, 0.06, 0.3]),
    box(PALETTE.woodWarm, [0, h * 0.82, back - 0.14], [w * 0.92, h * 0.5, 0.05]),
  );
  const count = Math.max(4, Math.round(w / 0.3));
  for (let i = 0; i < count; i += 1) {
    const x = -w * 0.44 + ((i + 0.5) * (w * 0.88)) / count;
    const colour = bottles[i % bottles.length] ?? PROPS.leafDeep;
    for (const shelf of [h * 0.65, h * 1.05] as const) {
      parts.push(
        cylinder(colour, [x, shelf + 0.1, back], [0.035, 0.05, 0.2]),
        cylinder(PROPS.steel, [x, shelf + 0.22, back], [0.02, 0.025, 0.05]),
      );
    }
  }
  return parts;
}

/**
 * 2A cell 6 — the bar stool.
 *
 * A round upholstered top, four splayed legs and the footring that makes it
 * a bar stool rather than a kitchen one. The flat already has a `stool`;
 * this is the tall one, and the two are different objects on purpose.
 */
export function barStool(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const parts: Part[] = [
    cylinder(PROPS.cushion, [0, h - 0.05, 0], [w * 0.46, w * 0.44, 0.1]),
    cylinder(PROPS.cushionShade, [0, h - 0.11, 0], [w * 0.44, w * 0.4, 0.05]),
  ];
  const foot = h * 0.32;
  for (let i = 0; i < 4; i += 1) {
    const bearing = (i * Math.PI) / 2 + Math.PI / 4;
    const x = Math.sin(bearing) * w * 0.32;
    const z = Math.cos(bearing) * w * 0.32;
    parts.push(leg(PALETTE.woodWarm, [x, 0, z], h - 0.1, 0.026));
    const next = ((i + 1) * Math.PI) / 2 + Math.PI / 4;
    parts.push(
      box(
        PALETTE.woodWarm,
        [(x + Math.sin(next) * w * 0.32) / 2, foot, (z + Math.cos(next) * w * 0.32) / 2],
        [w * 0.46, 0.035, 0.035],
        { turn: [0, bearing + Math.PI / 4, 0] },
      ),
    );
  }
  return parts;
}

/**
 * 2A cell 7 — the banquette.
 *
 * A long fixed bench in the green: a buttoned back divided into bays, a
 * deep seat and a plinth rather than legs, which is what a fitted bench in
 * a venue stands on.
 */
export function banquette(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const seat = h * 0.46;
  const bays = Math.max(2, Math.round(w / 0.8));
  const parts: Part[] = [
    box(PALETTE.woodWarm, [0, 0.07, 0], [w - 0.1, 0.14, d - 0.1]),
    round(PROPS.rugStripe, [0, seat, 0], [w, 0.2, d]),
    round(PROPS.rugStripe, [0, (seat + h) / 2 + 0.06, -d / 2 + 0.11], [w, h - seat, 0.22]),
  ];
  for (let i = 0; i < bays; i += 1) {
    const x = -w / 2 + ((i + 0.5) * w) / bays;
    parts.push(
      box(
        PALETTE.plant,
        [x, (seat + h) / 2 + 0.06, -d / 2 + 0.22],
        [w / bays - 0.07, h - seat - 0.1, 0.03],
      ),
      box(PALETTE.plant, [x, seat + 0.11, 0], [w / bays - 0.07, 0.03, d - 0.08]),
    );
  }
  return parts;
}

/**
 * 2A cell 8 — the armchair.
 *
 * The deep red one, with a cushion dropped in the corner of it. Built like
 * the flat's sofa — frame in the shaded red, cushions in the lighter — so
 * the two sit in a room together without either looking imported.
 */
export function armchair(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const seat = h * 0.4;
  return [
    round(PROPS.cushionShade, [0, seat / 2 + 0.09, 0], [w, seat, d]),
    round(PROPS.cushionShade, [0, h / 2 + 0.08, -d / 2 + 0.12], [w, h, 0.24]),
    ...[-w / 2 + 0.11, w / 2 - 0.11].map((x) =>
      round(PROPS.cushionShade, [x, seat / 2 + 0.24, 0.02], [0.22, seat + 0.26, d - 0.07]),
    ),
    ...[-w / 2 + 0.11, w / 2 - 0.11].map((x) =>
      round(PALETTE.fabric, [x, h * 0.74, 0.02], [0.2, 0.07, d - 0.12]),
    ),
    round(PALETTE.fabric, [0, seat + 0.2, 0.05], [w - 0.3, 0.2, d - 0.3]),
    // The green cushion the sheet drops in the corner of it.
    round(PROPS.rugStripe, [-w * 0.18, seat + 0.4, -d * 0.2], [0.3, 0.3, 0.12], {
      turn: [0.2, 0.3, 0.3],
    }),
    ...[-w / 2 + 0.14, w / 2 - 0.14].flatMap((x) => [
      leg(PALETTE.woodWarm, [x, 0, -d / 2 + 0.14], 0.1, 0.025),
      leg(PALETTE.woodWarm, [x, 0, d / 2 - 0.14], 0.1, 0.025),
    ]),
  ];
}

/**
 * 2A cell 14 — the café table.
 *
 * A round top on a column over a weighted disc foot. The foot is what the
 * sheet is for: on four legs this is a side table, and on one column with a
 * wide base it is a café table you can get your knees under.
 */
export function cafeTable(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    cylinder(PALETTE.woodWarm, [0, h - 0.03, 0], [w * 0.5, w * 0.48, 0.06]),
    cylinder(PROPS.woodPale, [0, h - 0.08, 0], [w * 0.46, w * 0.44, 0.045]),
    cylinder(PROPS.charcoal, [0, h / 2, 0], [w * 0.07, w * 0.08, h - 0.1]),
    cylinder(PROPS.charcoal, [0, 0.035, 0], [w * 0.3, w * 0.34, 0.07]),
  ];
}

/**
 * Venue sheet cell 17 — the barrel table.
 *
 * A standing barrel with hoops and a timber top. Staves are a ring of thin
 * boxes, which gives the barrel its bulge without a lathe.
 */
export function barrelTable(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const parts: Part[] = [
    cylinder(PALETTE.woodWarm, [0, h / 2, 0], [w * 0.44, w * 0.44, h]),
    cylinder(PROPS.woodPale, [0, h - 0.025, 0], [w * 0.52, w * 0.5, 0.05]),
  ];
  const staves = 12;
  for (let i = 0; i < staves; i += 1) {
    const bearing = (i * Math.PI * 2) / staves;
    parts.push(
      box(
        PROPS.woodPale,
        [Math.sin(bearing) * w * 0.46, h * 0.5, Math.cos(bearing) * w * 0.46],
        [w * 0.17, h * 0.92, 0.03],
        { turn: [0, bearing, 0] },
      ),
    );
  }
  for (const y of [h * 0.18, h * 0.5, h * 0.84] as const) {
    parts.push(cylinder(PROPS.charcoal, [0, y, 0], [w * 0.49, w * 0.49, 0.05]));
  }
  return parts;
}

/**
 * 2A cell 10 — the pendant lamp.
 *
 * A dark dome on a drop rod with the light painted inside its mouth. Hung
 * from a ceiling, so the object carries an elevation and the parts are
 * built downwards from it.
 */
export function pendantLamp(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const shade = Math.min(0.26, h * 0.52);
  return [
    cylinder(PROPS.charcoal, [0, h - 0.04, 0], [0.06, 0.07, 0.08]),
    cylinder(PROPS.charcoal, [0, (h + shade) / 2, 0], [0.018, 0.018, h - shade]),
    cone(PROPS.charcoal, [0, shade / 2, 0], [w * 0.5, shade], { turn: [Math.PI, 0, 0] }),
    cylinder(PROPS.glowWarm, [0, 0.03, 0], [w * 0.42, w * 0.3, 0.05], { surface: 'glow' }),
    ball(PROPS.glowWarm, [0, 0.01, 0], 0.05, { surface: 'glow' }),
  ];
}

/**
 * 2A cell 11 — the stage.
 *
 * A low riser with a lit strip along its front edge and a wedge monitor on
 * it. The lit strip is the whole trick: an unlit riser is a pallet.
 */
export function stage(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    box(PALETTE.woodWarm, [0, h / 2, 0], [w, h, d]),
    box(PROPS.woodPale, [0, h - 0.03, 0], [w - 0.1, 0.06, d - 0.1]),
    // The strip, on the south and east faces: the two the camera ever sees.
    box(PROPS.glowWarm, [0, h * 0.42, d / 2 + 0.012], [w - 0.2, 0.05, 0.02], { surface: 'glow' }),
    box(PROPS.glowWarm, [w / 2 + 0.012, h * 0.42, 0], [0.02, 0.05, d - 0.2], { surface: 'glow' }),
    // The wedge monitor, leaning back towards whoever is standing on it.
    box(PROPS.charcoal, [w * 0.28, h + 0.12, d * 0.2], [0.42, 0.24, 0.3], { turn: [-0.5, 0, 0] }),
    box(PROPS.screen, [w * 0.28, h + 0.14, d * 0.33], [0.3, 0.16, 0.03], { turn: [-0.5, 0, 0] }),
    ...lightPool(glowOf(o), [0, -(o.elevation ?? 0) + 0.014, d * 0.5], w * 0.8),
  ];
}

/**
 * 2A cell 12 — the speaker cabinet.
 *
 * Two cones in a dark box with a port under them and a plate on the corner.
 * Stood on the floor; the venue sheet's tripod version is the same cabinet
 * and is placed with an elevation instead.
 */
export function speaker(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const face = d / 2 + 0.01;
  return [
    round(PROPS.charcoal, [0, h / 2, 0], [w, h, d]),
    box(PROPS.screen, [0, h / 2, face], [w - 0.05, h - 0.05, 0.02]),
    cylinder(PROPS.steel, [0, h * 0.3, face + 0.015], [w * 0.34, w * 0.36, 0.03], {
      turn: [Math.PI / 2, 0, 0],
    }),
    ball(PROPS.charcoal, [0, h * 0.3, face + 0.04], w * 0.12),
    cylinder(PROPS.steel, [0, h * 0.68, face + 0.015], [w * 0.22, w * 0.24, 0.03], {
      turn: [Math.PI / 2, 0, 0],
    }),
    ball(PROPS.charcoal, [0, h * 0.68, face + 0.035], w * 0.08),
    box(PALETTE.accent, [w * 0.3, h * 0.1, face + 0.012], [w * 0.2, 0.04, 0.012]),
  ];
}

/**
 * 2A cell 13 — the booth.
 *
 * A panelled console with two decks, a row of knobs and a screen standing
 * up behind them. Nothing on it carries a letter or a number.
 */
export function djBooth(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const top = h - 0.06;
  const parts: Part[] = [
    round(PALETTE.woodWarm, [0, (h - 0.06) / 2, 0], [w, h - 0.06, d]),
    round(PROPS.charcoal, [0, h - 0.03, 0], [w + 0.06, 0.06, d + 0.06]),
    ...panels(PROPS.woodPale, [0, (h - 0.06) * 0.5, d / 2], [w, h - 0.06, 0], 2),
    // The screen, standing on the back edge.
    box(PROPS.charcoal, [0, h + 0.13, -d * 0.28], [0.34, 0.26, 0.04]),
    box(PROPS.glowCool, [0, h + 0.13, -d * 0.28 + 0.025], [0.28, 0.2, 0.01], { surface: 'glow' }),
  ];
  for (const sx of [-1, 1] as const) {
    parts.push(
      box(PROPS.screen, [sx * w * 0.28, top + 0.02, d * 0.08], [w * 0.3, 0.04, d * 0.5]),
      cylinder(PROPS.steel, [sx * w * 0.28, top + 0.05, d * 0.08], [0.07, 0.075, 0.02], {
        turn: [Math.PI / 2, 0, 0],
      }),
    );
  }
  const knobs = [PALETTE.accent, PROPS.cushion, PROPS.leaf, PROPS.linenBlue];
  for (let i = 0; i < 8; i += 1) {
    parts.push(
      cylinder(
        knobs[i % knobs.length] ?? PALETTE.accent,
        [-w * 0.1 + i * w * 0.028, top + 0.04, d * 0.1],
        [0.012, 0.014, 0.02],
        {
          turn: [Math.PI / 2, 0, 0],
        },
      ),
    );
  }
  return parts;
}

/**
 * Venue sheet cell 18 — the rope barrier.
 *
 * Two posts and the rope slung between them. The catenary is five short
 * boxes stepping down and back up, which at this scale reads as a hang.
 */
export function ropeBarrier(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const parts: Part[] = [];
  for (const sx of [-1, 1] as const) {
    const x = sx * (w / 2 - 0.06);
    parts.push(
      cylinder(PROPS.charcoal, [x, 0.03, 0], [0.13, 0.15, 0.06]),
      cylinder(PALETTE.accent, [x, h * 0.5, 0], [0.035, 0.045, h - 0.1]),
      ball(PALETTE.accent, [x, h - 0.03, 0], 0.055),
    );
  }
  const links = 5;
  const span = w - 0.12;
  for (let i = 0; i < links; i += 1) {
    const t = (i + 0.5) / links;
    const x = -span / 2 + t * span;
    const drop = Math.sin(t * Math.PI) * h * 0.18;
    parts.push(
      cylinder(PROPS.cushion, [x, h * 0.78 - drop, 0], [0.028, 0.028, span / links + 0.02], {
        turn: [0, 0, Math.PI / 2 + (t - 0.5) * 1.1],
      }),
    );
  }
  return parts;
}

/**
 * 2A cell 16 — the coat stand.
 *
 * A column on a dished foot with four arms and a coat on one of them. The
 * coat is a soft mass rather than a garment: this is the rail's job, not
 * the wardrobe's.
 */
export function coatStand(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const parts: Part[] = [
    cylinder(PALETTE.woodWarm, [0, 0.03, 0], [w * 0.38, w * 0.5, 0.06]),
    cylinder(PALETTE.woodWarm, [0, h * 0.5, 0], [0.032, 0.045, h]),
    cylinder(PALETTE.woodWarm, [0, h * 0.42, 0], [0.06, 0.055, 0.07]),
    ball(PALETTE.woodWarm, [0, h, 0], 0.05),
  ];
  for (let i = 0; i < 4; i += 1) {
    const bearing = (i * Math.PI) / 2 + Math.PI / 4;
    const x = Math.sin(bearing) * w * 0.3;
    const z = Math.cos(bearing) * w * 0.3;
    parts.push(
      cylinder(PALETTE.woodWarm, [x / 2, h - 0.08, z / 2], [0.022, 0.026, w * 0.34], {
        turn: [Math.PI / 2 - 0.5, bearing, 0],
      }),
      ball(PALETTE.woodWarm, [x, h - 0.03, z], 0.038),
    );
  }
  // One coat and one bag, because a coat stand with nothing on it is a post.
  parts.push(
    round(PROPS.leafDeep, [-w * 0.26, h * 0.6, w * 0.08], [0.22, h * 0.46, 0.14]),
    round(PROPS.woodPale, [w * 0.26, h * 0.68, -w * 0.06], [0.18, 0.16, 0.08]),
    cylinder(PROPS.woodPale, [w * 0.26, h * 0.78, -w * 0.06], [0.07, 0.07, 0.02], {
      turn: [Math.PI / 2, 0, 0],
    }),
  );
  return parts;
}

/**
 * 2A cell 19 — the menu board.
 *
 * A folding A-board with a dark panel in each leaf. **Both faces are
 * blank.** A board with writing on it is a language and a language is a
 * country, and this is the object that tempts a lane into breaking that
 * rule more than any other in the kit.
 */
export function menuBoard(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [];
  for (const sz of [-1, 1] as const) {
    const lean = sz * 0.18;
    const z = sz * d * 0.22;
    parts.push(
      box(PALETTE.woodWarm, [0, h / 2, z], [w, h, 0.05], { turn: [lean, 0, 0] }),
      box(PROPS.screen, [0, h * 0.54, z + sz * 0.035], [w - 0.16, h * 0.68, 0.02], {
        turn: [lean, 0, 0],
      }),
    );
    for (const sx of [-1, 1] as const) {
      parts.push(
        box(PALETTE.woodWarm, [sx * (w / 2 - 0.04), h / 2, z], [0.08, h, 0.07], {
          turn: [lean, 0, 0],
        }),
      );
    }
  }
  parts.push(
    cylinder(PROPS.steel, [0, h * 0.4, 0], [0.012, 0.012, d * 0.44], { turn: [Math.PI / 2, 0, 0] }),
  );
  return parts;
}

/**
 * 2A cell 20 — the bin station.
 *
 * A timber surround with a tray of cups on it and a bin under the hatch.
 * **The recycling mark on the sheet is not reproduced**, on the note in
 * `docs/refs/sheets/00-SHEET-REVIEW.md`: it is a real standardised symbol.
 */
export function binStation(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [
    round(PALETTE.woodWarm, [0, h / 2, 0], [w, h, d]),
    round(PROPS.charcoal, [0, h - 0.03, 0], [w + 0.05, 0.06, d + 0.05]),
    ...panels(PROPS.woodPale, [0, h * 0.5, d / 2], [w, h, 0], 2),
    // The hatch, and the tray beside it.
    box(PALETTE.shadow, [w * 0.24, h + 0.015, 0], [w * 0.34, 0.03, d * 0.56]),
    box(PROPS.charcoal, [w * 0.24, h + 0.05, -d * 0.34], [w * 0.36, 0.1, 0.05]),
  ];
  for (let i = 0; i < 3; i += 1) {
    parts.push(
      cylinder(
        PROPS.applianceWhite,
        [-w * 0.26, h + 0.1 + i * 0.002, -d * 0.12 + i * 0.16],
        [0.06, 0.05, 0.18],
      ),
    );
  }
  return parts;
}

/**
 * 2A cell 2 — the drinks machine, **invented**.
 *
 * The sheet's cell is close enough to a real machine type that the review
 * forbids copying it. So this is ours: a cabinet with three glass columns
 * of different juices, a row of taps and a drip tray, which is nobody's
 * product. The venue sheet's cell 7 is the same idea and is what the form
 * is taken from.
 */
export function drinksMachine(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const base = h * 0.3;
  const parts: Part[] = [
    round(PROPS.charcoal, [0, base / 2, 0], [w, base, d]),
    box(PROPS.steel, [0, base + 0.015, 0], [w - 0.05, 0.03, d - 0.05]),
    // The drip tray and the taps over it.
    box(PROPS.steel, [0, base * 0.42, d / 2 + 0.03], [w * 0.8, 0.03, 0.12]),
  ];
  const juices = [PALETTE.accent, PROPS.pot, PROPS.leaf];
  for (let i = 0; i < 3; i += 1) {
    const x = -w / 2 + ((i + 0.5) * w) / 3;
    const column = h - base - 0.1;
    parts.push(
      box(PROPS.glass, [x, base + column / 2 + 0.05, 0], [w / 3 - 0.05, column, d * 0.76], {
        opacity: 0.45,
      }),
      box(
        juices[i] ?? PALETTE.accent,
        [x, base + column * 0.42, 0],
        [w / 3 - 0.1, column * 0.68, d * 0.6],
      ),
      box(PROPS.charcoal, [x, h - 0.04, 0], [w / 3 - 0.03, 0.08, d * 0.8]),
      cylinder(PROPS.steel, [x, base + 0.1, d / 2 + 0.02], [0.016, 0.018, 0.1]),
      box(PROPS.charcoal, [x, base + 0.17, d / 2 + 0.02], [0.05, 0.05, 0.06]),
    );
  }
  return parts;
}

/**
 * 2A cell 18 — the display case.
 *
 * A panelled plinth under a curved glass hood with two shelves of cakes in
 * it. The curve is four leaning panes, which is as round as glass gets in a
 * kit with no bent primitive.
 */
export function displayCase(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const plinth = h * 0.46;
  const parts: Part[] = [
    round(PALETTE.woodWarm, [0, plinth / 2, 0], [w, plinth, d]),
    ...panels(PROPS.woodPale, [0, plinth * 0.5, d / 2], [w, plinth, 0], 2),
    box(PROPS.woodPale, [0, plinth + 0.02, 0], [w + 0.04, 0.05, d + 0.04]),
  ];
  const hood = h - plinth;
  for (let i = 0; i < 4; i += 1) {
    const t = (i + 0.5) / 4;
    const lean = -0.55 + t * 1.1;
    parts.push(
      box(
        PROPS.glass,
        [0, plinth + hood * (0.3 + t * 0.62), d / 2 - 0.06 - t * d * 0.5],
        [w - 0.06, hood * 0.42, 0.02],
        { turn: [lean, 0, 0], opacity: 0.4 },
      ),
    );
  }
  parts.push(
    box(PROPS.steel, [0, plinth + hood * 0.5, 0], [w - 0.02, 0.025, d - 0.1]),
    box(PROPS.glowWarm, [0, h - 0.04, -d * 0.2], [w - 0.12, 0.025, 0.06], { surface: 'glow' }),
  );
  const cakes = [PROPS.cushion, PROPS.linen, PALETTE.accent, PROPS.pot];
  for (let shelf = 0; shelf < 2; shelf += 1) {
    for (let i = 0; i < 4; i += 1) {
      const x = -w / 2 + ((i + 0.5) * w) / 4;
      const y = plinth + 0.06 + shelf * hood * 0.5;
      parts.push(
        cylinder(PROPS.linen, [x, y + 0.03, 0], [0.07, 0.07, 0.06]),
        ball(cakes[(i + shelf) % cakes.length] ?? PROPS.cushion, [x, y + 0.08, 0], 0.045),
      );
    }
  }
  return parts;
}

/**
 * Venue sheet cell 20, games sheet cell 13 — the beanbag.
 *
 * One soft mass with a dish pressed into the top of it. Two squashed balls:
 * one for the bag and a darker one sunk into it for the seat, which is what
 * gives it the slump the sheet draws.
 */
export function beanbag(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    ball(PALETTE.accent, [0, h * 0.44, 0], w * 0.5, { scale: [1, (h * 0.9) / w, 1] }),
    ball(PALETTE.accent, [0, h * 0.78, -w * 0.12], w * 0.34, { scale: [1, 0.72, 0.8] }),
    ball(PROPS.applianceShade, [0, h * 0.82, w * 0.08], w * 0.3, {
      scale: [1, 0.3, 0.9],
      opacity: 0.55,
    }),
  ];
}

/**
 * Venue sheet cell 16 — the fireplace.
 *
 * A brick surround with a pale mantel, a hood and a chimney, and a fire in
 * the opening. The fire is painted light like everything else that burns in
 * this game: three warm masses and the pool they throw on the floor.
 */
export function fireplace(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const mantel = h * 0.52;
  const mouth = w * 0.44;
  return [
    box(PROPS.pot, [0, mantel / 2, 0], [w, mantel, d]),
    box(PALETTE.trimWhite, [0, 0.07, 0], [w + 0.08, 0.14, d + 0.06]),
    box(PALETTE.trimWhite, [0, mantel + 0.05, 0], [w + 0.1, 0.1, d + 0.08]),
    // The hood and the chimney over it, stepping back as they rise.
    box(PROPS.pot, [0, mantel + h * 0.18, -d * 0.06], [w * 0.72, h * 0.22, d * 0.86]),
    box(PROPS.charcoal, [0, h - 0.06, -d * 0.1], [w * 0.4, 0.12, d * 0.7]),
    box(PROPS.charcoal, [0, h * 0.86, -d * 0.1], [w * 0.34, h * 0.14, d * 0.6]),
    // The opening, and the fire in it.
    box(PALETTE.shadow, [0, mantel * 0.44, d / 2 - 0.04], [mouth, mantel * 0.6, 0.1]),
    box(PROPS.charcoal, [0, mantel * 0.18, d / 2 - 0.02], [mouth - 0.04, 0.06, 0.1]),
    ball(PALETTE.accent, [0, mantel * 0.34, d / 2 - 0.04], mouth * 0.3, {
      surface: 'glow',
      scale: [1, 1.3, 0.5],
    }),
    ball(PROPS.glowWarm, [-mouth * 0.2, mantel * 0.3, d / 2 - 0.04], mouth * 0.17, {
      surface: 'glow',
      scale: [1, 1.2, 0.5],
    }),
    ball(PROPS.glowWarm, [mouth * 0.22, mantel * 0.31, d / 2 - 0.04], mouth * 0.15, {
      surface: 'glow',
      scale: [1, 1.2, 0.5],
    }),
    ...lightPool(glowOf(o), [0, -(o.elevation ?? 0) + 0.015, d * 0.8], w * 1.1),
  ];
}

/**
 * Venue sheet cell 20 — the folding screen.
 *
 * Four leaves hinged in a zigzag, each a pale panel in a timber frame. The
 * zigzag is what holds it up, so the leaves alternate the way they turn.
 */
export function foldingScreen(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const leaves = 4;
  const leaf = w / leaves;
  const parts: Part[] = [];
  for (let i = 0; i < leaves; i += 1) {
    const turn = i % 2 === 0 ? 0.3 : -0.3;
    const x = -w / 2 + leaf * (i + 0.5);
    const z = (i % 2 === 0 ? 1 : -1) * leaf * 0.12;
    parts.push(
      box(PALETTE.woodWarm, [x, h / 2, z], [leaf, h, 0.05], { turn: [0, turn, 0] }),
      box(PROPS.paper, [x, h * 0.52, z + 0.02], [leaf - 0.1, h * 0.84, 0.02], {
        turn: [0, turn, 0],
      }),
      box(PALETTE.woodWarm, [x, h * 0.52, z + 0.03], [leaf - 0.1, 0.04, 0.012], {
        turn: [0, turn, 0],
      }),
    );
  }
  return parts;
}
