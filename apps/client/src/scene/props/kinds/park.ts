/**
 * The park and the square.
 *
 * Built from `docs/refs/sheets/batch-2D-park-and-square.png`, which passed
 * review twenty cells out of twenty. The sheet is read for **form and
 * silhouette only**: it came back as glossy soft-shadowed renders, which
 * `docs/GRAPHICS.md` §0 forbids, so what is taken from it is the shape of a
 * bench end, the pitch of a bandstand roof and the proportion of a lamp
 * column. Every colour below is already in `PALETTE` or `PROPS` — the paint
 * is the flat's own, pushed outdoors, exactly as `STREET_PAINT` does it.
 *
 * Two rules the whole file obeys:
 *
 * - **No letters.** Cell 12's noticeboard came back genuinely blank and it
 *   stays blank here. Nothing in this file carries a glyph.
 * - **South and east only.** The camera's yaw is fixed at 45 degrees, so a
 *   north or west face is never on screen and is never detailed.
 */

import { PALETTE, PROPS, type InteriorObjectDef } from '@roomate/content';
import { ball, box, cone, cylinder, decal, disc, type Part, type Vec3 } from '../shapes.tsx';

/** Dark ironwork: bench ends, railings, bin hoods, lamp columns. */
const IRON = PROPS.rail;
/** Pale cast stone: basins, plinths, kerbs, piers. */
const STONE = PROPS.applianceShade;
/** The lighter face of that stone, where a top catches the sun. */
const STONE_PALE = PROPS.tilePale;

/** A plank, the one shape every seat and tabletop in the park is made of. */
function plank(colour: string, at: Vec3, size: Vec3): Part {
  return box(colour, at, size);
}

/**
 * Cell 1 — the park bench.
 *
 * Two cast ends with an arm swept over them, four slats across the seat and
 * three up the back. The sheet draws the ends as one dark mass and the
 * timber as the warm element; that division is what makes it read as a park
 * bench rather than as a dining chair stretched sideways.
 */
export function parkBench(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const seatY = h * 0.47;
  /* Four slats from the back to the front edge: at a set width they hung 9 cm out over a shallow bench. */
  const pitch = (d - 0.13) / 4;
  const ends: Part[] = [];
  for (const side of [-1, 1] as const) {
    const x = side * (w / 2 - 0.06);
    ends.push(
      box(IRON, [x, seatY / 2, 0], [0.09, seatY, d * 0.9]),
      // The arm, swept from the back down to the front of the seat.
      box(IRON, [x, seatY + 0.2, d * 0.06], [0.07, 0.07, d * 0.8]),
      box(IRON, [x, seatY + 0.1, d / 2 - 0.08], [0.07, 0.22, 0.07]),
      box(IRON, [x, (seatY + h) / 2, -d / 2 + 0.1], [0.08, h - seatY, 0.09]),
    );
  }
  const seat = [0, 1, 2, 3].map((i) =>
    plank(
      PALETTE.woodWarm,
      [0, seatY, -d / 2 + 0.12 + pitch * (i + 0.5)],
      [w - 0.08, 0.05, pitch - 0.03],
    ),
  );
  const back = [0, 1, 2].map((i) =>
    plank(PALETTE.woodWarm, [0, seatY + 0.16 + i * 0.15, -d / 2 + 0.11], [w - 0.08, 0.11, 0.05]),
  );
  return [...ends, ...seat, ...back];
}

/**
 * Cell 3 — the picnic table.
 *
 * Top, two benches and the splayed A-frames that carry both. The frames are
 * what the sheet is for: a picnic table with straight legs reads as a desk
 * somebody left outside.
 */
export function picnicTable(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const seatY = h * 0.56;
  const parts: Part[] = [
    plank(PALETTE.woodWarm, [0, h - 0.04, 0], [w, 0.08, d * 0.46]),
    plank(PROPS.woodPale, [0, h - 0.1, 0], [w - 0.2, 0.05, d * 0.36]),
  ];
  for (const side of [-1, 1] as const) {
    parts.push(plank(PALETTE.woodWarm, [0, seatY, side * d * 0.33], [w - 0.1, 0.06, d * 0.17]));
  }
  for (const end of [-1, 1] as const) {
    const x = end * (w / 2 - 0.22);
    parts.push(
      // The two splayed legs, and the rail that ties them under the top.
      box(IRON, [x, seatY / 2 + 0.04, -d * 0.2], [0.08, h, 0.08], { turn: [0.3, 0, 0] }),
      box(IRON, [x, seatY / 2 + 0.04, d * 0.2], [0.08, h, 0.08], { turn: [-0.3, 0, 0] }),
      box(IRON, [x, seatY - 0.04, 0], [0.07, 0.07, d * 0.78]),
    );
  }
  return parts;
}

/**
 * Cell 4 — the fountain.
 *
 * A square basin of cast stone with a stepped pedestal in it, a dished bowl
 * on top and the water coming out of it. The jets are geometry, not
 * particles: there is no particle system in this project and a fountain
 * that stands still is the dullest thing in a square.
 */
export function fountain(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const wall = Math.min(0.42, w * 0.13);
  const rim = 0.46;
  const parts: Part[] = [];
  // The four sides of the basin, each with a pale coping along its top.
  for (const [sx, sz, lx, lz] of [
    [0, d / 2 - wall / 2, w, wall],
    [0, -(d / 2 - wall / 2), w, wall],
    [w / 2 - wall / 2, 0, wall, d - wall * 2],
    [-(w / 2 - wall / 2), 0, wall, d - wall * 2],
  ] as const) {
    parts.push(
      box(STONE, [sx, rim / 2, sz], [lx, rim, lz]),
      box(STONE_PALE, [sx, rim - 0.03, sz], [lx + 0.06, 0.07, lz + 0.06]),
    );
  }
  parts.push(
    // The water, a hand's breadth below the coping.
    decal(PROPS.water, [0, rim - 0.12, 0], [w - wall * 2, d - wall * 2], { surface: 'floor' }),
    // The pedestal: three steps, a column and the dished bowl over it.
    cylinder(STONE, [0, rim + 0.06, 0], [w * 0.2, w * 0.26, 0.26]),
    cylinder(STONE, [0, rim + 0.34, 0], [w * 0.09, w * 0.13, 0.34]),
    cylinder(STONE_PALE, [0, rim + 0.58, 0], [w * 0.24, w * 0.12, 0.16]),
    cylinder(STONE, [0, h - 0.26, 0], [w * 0.05, w * 0.07, h - rim - 0.84]),
    cylinder(STONE_PALE, [0, h - 0.16, 0], [w * 0.14, w * 0.06, 0.12]),
  );
  // The water leaving the top, and falling back into the basin.
  parts.push(ball(PROPS.water, [0, h, 0], 0.09, { scale: [1, 1.5, 1] }));
  for (let i = 0; i < 4; i += 1) {
    const bearing = (i * Math.PI) / 2 + Math.PI / 4;
    const reach = w * 0.17;
    parts.push(
      ball(PROPS.water, [Math.sin(bearing) * reach, h - 0.1, Math.cos(bearing) * reach], 0.055, {
        scale: [1, 1.8, 1],
      }),
      ball(
        PROPS.water,
        [Math.sin(bearing) * reach * 2.1, rim - 0.02, Math.cos(bearing) * reach * 2.1],
        0.05,
        { scale: [1, 2.4, 1] },
      ),
    );
  }
  return parts;
}

/**
 * Cell 5 — the park tree.
 *
 * Bigger than the street tree and built differently: a trunk that divides
 * into two limbs, a crown of four overlapping masses rather than one blob,
 * and the ring of rough grass a tree in a paved square always stands in.
 */
export function parkTree(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const trunk = h * 0.38;
  const crown = h - trunk;
  return [
    disc(PROPS.rugStripe, [0, 0.012, 0], w * 0.42, { surface: 'floor' }),
    cylinder(PALETTE.woodWarm, [0, trunk / 2, 0], [w * 0.07, w * 0.12, trunk]),
    // Two limbs out of the fork, which is what stops it reading as a lollipop.
    cylinder(PALETTE.woodWarm, [-w * 0.09, trunk * 0.92, 0], [w * 0.04, w * 0.06, trunk * 0.5], {
      turn: [0, 0, 0.38],
    }),
    cylinder(
      PALETTE.woodWarm,
      [w * 0.09, trunk * 0.92, w * 0.05],
      [w * 0.04, w * 0.06, trunk * 0.5],
      {
        turn: [0.2, 0, -0.38],
      },
    ),
    ball(PROPS.leafDeep, [0, trunk + crown * 0.4, 0], w * 0.38, { scale: [1, 0.78, 1] }),
    ball(PROPS.leaf, [w * 0.2, trunk + crown * 0.56, w * 0.14], w * 0.3, { scale: [1, 0.8, 1] }),
    ball(PROPS.leaf, [-w * 0.22, trunk + crown * 0.48, w * 0.06], w * 0.27, {
      scale: [1, 0.82, 1],
    }),
    ball(PROPS.leafDeep, [w * 0.04, trunk + crown * 0.74, -w * 0.08], w * 0.26, {
      scale: [1, 0.8, 1],
    }),
  ];
}

/**
 * Cell 7 — the raised flowerbed.
 *
 * A kerb of cast stone, soil standing proud of it and planting that breaks
 * the line of the kerb in a few places. The flowers are dots of colours the
 * game already owns; four of them, so a bed does not read as one colour.
 */
export function flowerbed(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const kerb = h * 0.62;
  const parts: Part[] = [
    box(STONE, [0, kerb / 2, 0], [w, kerb, d]),
    box(STONE_PALE, [0, kerb - 0.02, 0], [w + 0.05, 0.06, d + 0.05]),
    box(PROPS.cork, [0, kerb + 0.02, 0], [w - 0.18, 0.08, d - 0.18]),
  ];
  const blooms = [PALETTE.accent, PROPS.cushion, PROPS.linenBlue, PROPS.buntingA];
  const across = Math.max(2, Math.round(w / 0.42));
  const deep = Math.max(1, Math.round(d / 0.42));
  for (let i = 0; i < across; i += 1) {
    for (let j = 0; j < deep; j += 1) {
      const x = -w / 2 + ((i + 0.5) * (w - 0.2)) / across;
      const z = -d / 2 + ((j + 0.5) * (d - 0.2)) / deep;
      const tall = ((i * 7 + j * 5) % 3) * 0.04;
      parts.push(
        ball(j % 2 === 0 ? PROPS.leaf : PROPS.leafDeep, [x, kerb + 0.14 + tall, z], 0.16, {
          scale: [1, 0.72, 1],
          surface: 'leaf',
        }),
      );
      if ((i + j) % 2 === 0) {
        const bloom = blooms[(i + j * 2) % blooms.length] ?? PALETTE.accent;
        parts.push(ball(bloom, [x, kerb + 0.24 + tall, z], 0.055, { surface: 'leaf' }));
      }
    }
  }
  return parts;
}

/**
 * Cell 8 — the litter bin.
 *
 * **Cell 20 of the venue sheet carries a recycling mark and this one does
 * not** — `docs/refs/sheets/00-SHEET-REVIEW.md` forbids reproducing a real
 * standardised symbol, so the bin is built from its body, its hood and its
 * opening and nothing else.
 */
export function parkBin(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const body = h * 0.78;
  return [
    box(IRON, [0, 0.04, 0], [w, 0.08, d]),
    box(PROPS.leafDeep, [0, body / 2 + 0.06, 0], [w, body, d]),
    // Two bands, so the body is not one flat slab from the playing camera.
    box(PROPS.leaf, [0, body * 0.78, d / 2 + 0.006], [w - 0.06, 0.06, 0.012]),
    box(PROPS.leaf, [w / 2 + 0.006, body * 0.78, 0], [0.012, 0.06, d - 0.06]),
    // The hood, sloping south, with the mouth under its overhang.
    box(PROPS.charcoal, [0, h - 0.08, 0], [w + 0.06, 0.14, d + 0.06], { turn: [-0.12, 0, 0] }),
    box(PALETTE.shadow, [0, h - 0.2, d / 2 - 0.02], [w * 0.62, 0.16, 0.05]),
  ];
}

/**
 * Cell 9 — the park lamp.
 *
 * The square's lamp, not the street's: a fluted column on a stepped base,
 * a tapered lantern with a cap and finial, and the light inside it. The
 * street's own fitting stays where it is — this is the one that belongs
 * beside a bench.
 */
export function parkLamp(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const post = h * 0.74;
  const lantern = h * 0.17;
  return [
    cylinder(IRON, [0, 0.07, 0], [w * 0.4, w * 0.52, 0.14]),
    cylinder(IRON, [0, 0.2, 0], [w * 0.26, w * 0.38, 0.14]),
    cylinder(IRON, [0, post / 2 + 0.2, 0], [w * 0.11, w * 0.16, post]),
    cylinder(IRON, [0, post * 0.74, 0], [w * 0.22, w * 0.2, 0.08]),
    /* The lantern: tapered, glass-sided, with the bulb painted inside it.
       Built out of boxes rather than low-sided cylinders — a four-sided
       lantern is what the sheet draws, and `cylinder` takes its side count
       from the shape rather than from the extras. */
    box(PROPS.charcoal, [0, post + 0.24, 0], [w * 0.58, 0.08, w * 0.58]),
    box(PROPS.lampShade, [0, post + lantern / 2 + 0.28, 0], [w * 0.46, lantern, w * 0.46], {
      surface: 'glow',
    }),
    box(PROPS.charcoal, [0, post + lantern + 0.34, 0], [w * 0.62, 0.1, w * 0.62]),
    cone(PROPS.charcoal, [0, post + lantern + 0.45, 0], [w * 0.3, 0.16]),
    ball(PROPS.gold, [0, h - 0.04, 0], w * 0.07),
  ];
}

/**
 * Cell 10 — the bandstand.
 *
 * A raised deck, six posts, a bench round the back of it and a pitched roof
 * with a finial. The roof is a five-sided cone, which is the one shape in
 * the kit that gives a pitch without a hundred triangles.
 */
export function bandstand(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const deck = 0.34;
  const post = h * 0.52;
  const parts: Part[] = [
    cylinder(STONE, [0, deck / 2, 0], [w * 0.52, w * 0.56, deck]),
    cylinder(PALETTE.woodWarm, [0, deck - 0.03, 0], [w * 0.5, w * 0.5, 0.08]),
    // The step up, on the side the camera looks from.
    box(STONE, [0, 0.09, d * 0.52], [w * 0.3, 0.18, 0.34]),
  ];
  for (let i = 0; i < 6; i += 1) {
    const bearing = (i * Math.PI) / 3 + Math.PI / 6;
    const x = Math.sin(bearing) * w * 0.42;
    const z = Math.cos(bearing) * d * 0.42;
    parts.push(
      box(PALETTE.woodWarm, [x, deck + post / 2, z], [0.14, post, 0.14]),
      box(PROPS.woodPale, [x, deck + post - 0.16, z], [0.2, 0.1, 0.2]),
    );
    // A bench between the back four posts; the front pair is the way in.
    if (i >= 2 && i <= 4) {
      const next = ((i + 1) * Math.PI) / 3 + Math.PI / 6;
      parts.push(
        box(
          PALETTE.woodWarm,
          [(x + Math.sin(next) * w * 0.42) / 2, deck + 0.2, (z + Math.cos(next) * d * 0.42) / 2],
          [w * 0.34, 0.07, 0.3],
          { turn: [0, bearing + Math.PI / 6, 0] },
        ),
      );
    }
  }
  parts.push(
    box(PROPS.woodPale, [0, deck + post + 0.06, 0], [w * 0.96, 0.12, d * 0.96]),
    cone(PROPS.pot, [0, deck + post + h * 0.18, 0], [w * 0.62, h * 0.3]),
    ball(PROPS.gold, [0, h + 0.06, 0], w * 0.05),
  );
  return parts;
}

/**
 * Cell 12 — the noticeboard.
 *
 * **It is blank, and it stays blank.** The sheet came back with no writing
 * and no letter-like marks on it, which the review calls the cell most
 * likely to have failed. A glyph cut into geometry is a language, and a
 * language is a country.
 */
export function noticeboard(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const faceY = h * 0.62;
  const board = h * 0.56;
  const parts: Part[] = [
    box(PALETTE.woodWarm, [0, faceY, 0], [w, board, d]),
    box(PROPS.paper, [0, faceY, d / 2 + 0.01], [w - 0.18, board - 0.18, 0.02]),
    box(PROPS.cork, [0, faceY, d / 2 + 0.015], [w - 0.3, board - 0.3, 0.012]),
  ];
  for (const side of [-1, 1] as const) {
    const x = side * (w / 2 - 0.07);
    parts.push(
      box(PALETTE.woodWarm, [x, (faceY - board / 2) / 2, 0], [0.12, faceY - board / 2, d]),
      ball(PROPS.gold, [x, faceY + board / 2 + 0.05, 0], 0.055),
    );
  }
  return parts;
}

/**
 * Cell 13 — the climbing frame.
 *
 * A platform under a pitched roof, a ladder up one side and a slide down
 * the other. The slide is a tilted slab with a lip either side of it, which
 * is the whole of what makes it read as a slide at phone size.
 */
export function climbingFrame(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const deck = h * 0.44;
  const tower = w * 0.42;
  const parts: Part[] = [box(PALETTE.woodWarm, [-w * 0.18, deck, 0], [tower, 0.1, d * 0.8])];
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      parts.push(
        box(
          PALETTE.woodWarm,
          [-w * 0.18 + sx * (tower / 2 - 0.07), (deck + h * 0.78) / 2, sz * (d * 0.4 - 0.07)],
          [0.13, deck + h * 0.78, 0.13],
        ),
      );
    }
  }
  parts.push(
    // The roof over the tower, and the guard panel on the open side.
    cone(PROPS.pot, [-w * 0.18, h * 0.88, 0], [tower * 0.85, h * 0.24]),
    box(PROPS.linenBlue, [-w * 0.18, deck + 0.3, -d * 0.4], [tower - 0.1, 0.5, 0.06]),
    ball(PALETTE.trimWhite, [-w * 0.18, deck + 0.34, -d * 0.4 - 0.04], 0.05, {
      scale: [1, 1, 0.4],
    }),
    // The slide, and its two lips.
    box(PROPS.cushion, [w * 0.24, deck * 0.56, d * 0.1], [w * 0.4, 0.07, 0.56], {
      turn: [0, 0, -0.62],
    }),
  );
  for (const sz of [-1, 1] as const) {
    parts.push(
      box(
        PROPS.cushionShade,
        [w * 0.24, deck * 0.56 + 0.07, d * 0.1 + sz * 0.26],
        [w * 0.4, 0.1, 0.05],
        {
          turn: [0, 0, -0.62],
        },
      ),
    );
  }
  // The ladder: two stringers and four rungs.
  for (const sz of [-1, 1] as const) {
    parts.push(
      box(PALETTE.woodWarm, [-w * 0.44, deck / 2 + 0.04, sz * 0.22], [0.08, deck + 0.3, 0.08], {
        turn: [0, 0, 0.3],
      }),
    );
  }
  for (let i = 0; i < 4; i += 1) {
    parts.push(
      cylinder(PROPS.woodPale, [-w * 0.44 + i * 0.03, 0.18 + i * 0.22, 0], [0.035, 0.035, 0.46], {
        turn: [Math.PI / 2, 0, 0],
      }),
    );
  }
  return parts;
}

/**
 * Cell 14 — the swing set.
 *
 * Two A-frames, a top bar and two seats hung off it. The chains are thin
 * boxes rather than links: a link at this scale is four triangles the
 * player will never see.
 */
export function swingSet(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [
    cylinder(PALETTE.woodWarm, [0, h - 0.09, 0], [0.09, 0.09, w - 0.2], {
      turn: [0, 0, Math.PI / 2],
    }),
  ];
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      parts.push(
        box(
          PALETTE.woodWarm,
          [sx * (w / 2 - 0.16) - sx * 0.08, h / 2, sz * d * 0.3],
          [0.14, h, 0.14],
          { turn: [-sz * 0.32, 0, 0] },
        ),
      );
    }
    parts.push(box(PROPS.woodPale, [sx * (w / 2 - 0.2), h * 0.42, 0], [0.1, 0.1, d * 0.52]));
  }
  for (const seat of [-1, 1] as const) {
    const x = seat * w * 0.19;
    const seatY = h * 0.12;
    parts.push(box(PROPS.linenBlue, [x, seatY, 0], [0.4, 0.06, 0.2]));
    for (const sz of [-1, 1] as const) {
      parts.push(
        box(PROPS.steel, [x, (seatY + h - 0.1) / 2, sz * 0.08], [0.025, h - 0.1 - seatY, 0.025]),
      );
    }
  }
  return parts;
}

/**
 * Cell 16 — the drinking fountain.
 *
 * A pedestal, a dished basin and a spout with the water arcing out of it.
 * Short: the sheet draws it at about hip height, which against the cast of
 * this game means it is a thing a raccoon can actually reach.
 */
export function drinkingFountain(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    box(STONE, [0, 0.06, 0], [w * 0.9, 0.12, w * 0.9]),
    box(STONE, [0, h * 0.46, 0], [w * 0.5, h * 0.84, w * 0.5]),
    cylinder(STONE_PALE, [0, h - 0.07, 0], [w * 0.62, w * 0.42, 0.16]),
    cylinder(PROPS.water, [0, h - 0.03, 0], [w * 0.48, w * 0.48, 0.03], { surface: 'floor' }),
    cylinder(PROPS.steel, [0, h + 0.04, -w * 0.2], [0.03, 0.035, 0.18]),
    cylinder(PROPS.steel, [0, h + 0.12, -w * 0.12], [0.028, 0.028, 0.16], { turn: [0.9, 0, 0] }),
    ball(PROPS.water, [0, h + 0.17, -w * 0.04], 0.045, { scale: [1, 0.7, 1.6] }),
    ball(PROPS.water, [0, h + 0.1, w * 0.08], 0.04, { scale: [1, 1.4, 1] }),
  ];
}

/**
 * Cell 17 — the bicycle rack.
 *
 * Hoops on a plinth. A hoop is two uprights and a flat top with the corners
 * leaned in, which from the playing camera is indistinguishable from a bend
 * and costs four boxes instead of a torus.
 */
export function bikeRack(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [box(PROPS.charcoal, [0, 0.04, 0], [w, 0.08, d])];
  const hoops = Math.max(2, Math.round(w / 0.42));
  for (let i = 0; i < hoops; i += 1) {
    const x = -w / 2 + ((i + 0.5) * w) / hoops;
    const span = Math.min(0.3, d * 0.62);
    for (const sz of [-1, 1] as const) {
      parts.push(
        box(IRON, [x, h * 0.44, (sz * span) / 2], [0.055, h * 0.82, 0.055]),
        box(IRON, [x, h - 0.07, (sz * span) / 3.4], [0.055, 0.1, 0.1], { turn: [sz * 0.8, 0, 0] }),
      );
    }
    parts.push(box(IRON, [x, h - 0.03, 0], [0.055, 0.055, span * 0.52]));
  }
  return parts;
}

/**
 * Cell 18 — the park railing.
 *
 * Posts, two rails and the tufts of rough grass that always grow along the
 * foot of one. One section; a run of them is several objects in the data.
 */
export function parkRailing(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [
    box(PROPS.leafDeep, [0, h * 0.42, 0], [w - 0.3, 0.07, d * 0.5]),
    box(PROPS.leafDeep, [0, h * 0.74, 0], [w - 0.3, 0.07, d * 0.5]),
  ];
  for (const sx of [-1, 1] as const) {
    const x = sx * (w / 2 - 0.09);
    parts.push(
      box(STONE, [x, h * 0.46, 0], [0.18, h * 0.92, 0.18]),
      box(STONE_PALE, [x, h - 0.04, 0], [0.22, 0.09, 0.22]),
      ball(STONE_PALE, [x, h + 0.05, 0], 0.07),
    );
  }
  for (let i = 0; i < 3; i += 1) {
    const x = -w * 0.3 + i * w * 0.3;
    parts.push(
      ball(PROPS.leaf, [x, 0.08, d * 0.12], 0.14, { scale: [1, 0.8, 0.6], surface: 'leaf' }),
    );
  }
  return parts;
}

/**
 * Cell 19 — the gateway arch.
 *
 * Two piers with ball finials, an arch of voussoirs turned between them and
 * a bush at each foot. The arch is nine small blocks on a circle, which is
 * the cheapest honest arch there is.
 */
export function parkArch(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const pier = w * 0.17;
  const springY = h * 0.6;
  const radius = (w - pier * 2) / 2 + pier * 0.4;
  const parts: Part[] = [];
  for (const sx of [-1, 1] as const) {
    const x = sx * (w / 2 - pier / 2);
    parts.push(
      box(STONE, [x, springY / 2, 0], [pier, springY, d]),
      box(STONE_PALE, [x, springY * 0.52, 0], [pier + 0.05, 0.1, d + 0.05]),
      box(STONE_PALE, [x, springY + 0.06, 0], [pier + 0.08, 0.12, d + 0.06]),
      ball(STONE_PALE, [x, springY + 0.24, 0], pier * 0.4),
      // The bush at the foot of each pier.
      ball(PROPS.leafDeep, [x - sx * pier * 0.9, 0.26, d * 0.2], 0.34, {
        scale: [1, 0.78, 1],
        surface: 'leaf',
      }),
      ball(PROPS.leaf, [x - sx * pier * 1.2, 0.2, -d * 0.1], 0.26, {
        scale: [1, 0.8, 1],
        surface: 'leaf',
      }),
    );
  }
  const stones = 9;
  for (let i = 0; i < stones; i += 1) {
    const angle = (Math.PI * (i + 0.5)) / stones;
    parts.push(
      box(
        /* Alternating stone, not charcoal: a dark arc over a pale square
           read as a hole in the screenshot rather than a gateway. Both
           colours are already in the piers, so neither costs a draw call. */
        i % 2 === 0 ? STONE : STONE_PALE,
        [Math.cos(angle) * radius, springY + Math.sin(angle) * radius * 0.78, 0],
        [0.3, 0.26, d * 0.78],
        { turn: [0, 0, angle - Math.PI / 2] },
      ),
    );
  }
  return parts;
}

/**
 * Cell 20 — the sculpture.
 *
 * Abstract and ours: a plinth, and a form that turns as it rises. Nothing
 * representational, nothing anybody could read as a crest, an emblem or a
 * figure from a country — the whole point of putting an abstract one in a
 * square that has to belong to no nation.
 */
export function sculpture(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const plinth = h * 0.2;
  const parts: Part[] = [
    disc(PROPS.rugStripe, [0, 0.012, 0], w * 0.6, { surface: 'floor' }),
    cylinder(STONE, [0, plinth / 2, 0], [w * 0.38, w * 0.46, plinth]),
    cylinder(STONE_PALE, [0, plinth - 0.03, 0], [w * 0.42, w * 0.4, 0.08]),
  ];
  const steps = 7;
  for (let i = 0; i < steps; i += 1) {
    const t = i / (steps - 1);
    parts.push(
      box(
        STONE_PALE,
        [Math.sin(t * 3.4) * w * 0.14, plinth + 0.1 + t * (h - plinth - 0.2), 0],
        [w * 0.34, (h - plinth) / steps + 0.08, w * 0.2],
        { turn: [0, t * 2.2, Math.sin(t * 2.6) * 0.3] },
      ),
    );
  }
  return parts;
}
