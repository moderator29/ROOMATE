/**
 * The games room.
 *
 * From `docs/refs/sheets/bonus-games-room-and-living.png` and the games
 * cells of `docs/refs/sheets/bonus-venue-entertainment.png`. Both are a
 * found resource — no slot list asked for them — and both are subject to
 * the three rules in `docs/refs/sheets/00-SHEET-REVIEW.md`.
 *
 * **The dartboard is the one that matters.** The sheet draws a standard
 * competition board face, which is a real standardised mark. The review
 * says invent a target or leave the cell unbuilt. So the cabinet below
 * holds a target of our own: four plain rings and a centre, in the game's
 * own colours, with no wire, no numbers and no alternating segments.
 */

import { PALETTE, PROPS, type InteriorObjectDef } from '@roomate/content';
import { ball, box, cylinder, round, type Part, type Vec3 } from '../shapes.tsx';

/** A turned leg, chunkier than the flat's: a games table carries slate. */
function post(colour: string, at: Vec3, height: number, thick: number): Part {
  return box(colour, [at[0], height / 2, at[2]], [thick, height, thick]);
}

/**
 * Games sheet cell 3 — the pool table.
 *
 * Green bed, cushioned rails standing proud of it, pockets at the corners
 * and the middle, six legs and the balls and cues on top. The rails are
 * what the sheet is for: a flat green slab on legs is a table-tennis table.
 */
export function poolTable(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const bed = h - 0.1;
  const rail = Math.min(0.13, w * 0.07);
  const parts: Part[] = [
    box(PROPS.rugStripe, [0, bed, 0], [w - rail * 2, 0.04, d - rail * 2]),
    box(PALETTE.plant, [0, bed - 0.03, 0], [w - rail * 2, 0.04, d - rail * 2]),
    box(PALETTE.woodWarm, [0, bed - 0.12, 0], [w, 0.18, d]),
  ];
  // The four rails, in the warm wood, with a dark cushion facing the bed.
  for (const sz of [-1, 1] as const) {
    parts.push(
      box(PALETTE.woodWarm, [0, bed + 0.02, sz * (d / 2 - rail / 2)], [w, 0.1, rail]),
      box(PROPS.leafDeep, [0, bed + 0.02, sz * (d / 2 - rail)], [w - rail * 2, 0.08, 0.03]),
    );
  }
  for (const sx of [-1, 1] as const) {
    parts.push(
      box(PALETTE.woodWarm, [sx * (w / 2 - rail / 2), bed + 0.02, 0], [rail, 0.1, d]),
      box(PROPS.leafDeep, [sx * (w / 2 - rail), bed + 0.02, 0], [0.03, 0.08, d - rail * 2]),
    );
  }
  // Six pockets, and six legs under them.
  for (const sx of [-1, 0, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const x = sx * (w / 2 - rail * 0.8);
      const z = sz * (d / 2 - rail * 0.8);
      parts.push(cylinder(PROPS.charcoal, [x, bed + 0.03, z], [rail * 0.7, rail * 0.6, 0.09]));
      // A leg at each corner; the middle pockets have no leg under them.
      if (sx !== 0) parts.push(post(PALETTE.woodWarm, [x, 0, z], bed - 0.2, rail * 1.1));
    }
  }
  // Balls, and two cues laid across the bed.
  const balls = [PROPS.applianceWhite, PALETTE.accent, PROPS.cushion, PROPS.linenBlue];
  for (let i = 0; i < 4; i += 1) {
    parts.push(
      ball(
        balls[i] ?? PROPS.applianceWhite,
        [-w * 0.2 + i * 0.11, bed + 0.06, (i % 2) * 0.1],
        0.035,
      ),
    );
  }
  for (const sz of [-1, 1] as const) {
    parts.push(
      cylinder(PROPS.woodPale, [w * 0.05, bed + 0.05, sz * d * 0.18], [0.012, 0.018, w * 0.66], {
        turn: [0, sz * 0.12, Math.PI / 2],
      }),
    );
  }
  return parts;
}

/**
 * Games sheet cell 4 — the table football.
 *
 * A deep cabinet on four legs with the rods running across it and the
 * little figures hanging off them. The figures alternate two colours, which
 * is what tells a player at a glance that it is a two-sided game.
 */
export function foosball(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const bed = h - 0.14;
  const parts: Part[] = [
    box(PALETTE.woodWarm, [0, bed - 0.09, 0], [w, 0.2, d]),
    box(PALETTE.plant, [0, bed - 0.01, 0], [w - 0.12, 0.04, d - 0.12]),
    box(PROPS.rugStripe, [0, bed, 0], [0.025, 0.02, d - 0.12]),
  ];
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      parts.push(
        post(PALETTE.woodWarm, [sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.08)], bed - 0.18, 0.1),
      );
    }
    // The goal mouth at each end.
    parts.push(box(PALETTE.shadow, [sx * (w / 2 - 0.02), bed + 0.05, 0], [0.04, 0.1, d * 0.4]));
  }
  // Eight rods, and the figures on the middle six of them.
  const sides = [PROPS.cushion, PROPS.linenBlue];
  for (let i = 0; i < 8; i += 1) {
    const x = -w * 0.38 + (i * w * 0.76) / 7;
    parts.push(
      cylinder(PROPS.steel, [x, bed + 0.1, 0], [0.016, 0.016, d + 0.3], {
        turn: [Math.PI / 2, 0, 0],
      }),
      cylinder(PROPS.charcoal, [x, bed + 0.1, d / 2 + 0.17], [0.03, 0.03, 0.1], {
        turn: [Math.PI / 2, 0, 0],
      }),
    );
    if (i === 0 || i === 7) continue;
    const colour = sides[i % 2] ?? PROPS.cushion;
    for (const sz of [-1, 0, 1] as const) {
      parts.push(
        box(colour, [x, bed + 0.06, sz * d * 0.26], [0.045, 0.11, 0.055]),
        ball(colour, [x, bed + 0.13, sz * d * 0.26], 0.028),
      );
    }
  }
  return parts;
}

/**
 * Games sheet cell 5 — the dart cabinet, with **an invented target**.
 *
 * The cabinet, the two doors and the shelf of darts under it are the
 * sheet's. The face is not: four plain concentric rings and a centre, no
 * wire, no numbers, no alternating segments. See the file header.
 */
export function dartCabinet(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const face = d / 2;
  const radius = Math.min(h, w * 0.46) * 0.4;
  const rings = [
    { r: radius, colour: PROPS.linen },
    { r: radius * 0.76, colour: PROPS.leafDeep },
    { r: radius * 0.52, colour: PROPS.linen },
    { r: radius * 0.28, colour: PROPS.cushion },
  ];
  const parts: Part[] = [
    box(PALETTE.woodWarm, [0, h / 2, -0.02], [w * 0.52, h, d * 0.9]),
    box(PROPS.charcoal, [0, h / 2, 0], [w * 0.48, h - 0.06, 0.03]),
  ];
  rings.forEach((ring, i) => {
    parts.push(
      cylinder(ring.colour, [0, h * 0.58, face * 0.5 + i * 0.004], [ring.r, ring.r, 0.01], {
        turn: [Math.PI / 2, 0, 0],
      }),
    );
  });
  parts.push(
    ball(PALETTE.accent, [0, h * 0.58, face * 0.5 + 0.02], radius * 0.1),
    // The shelf under it, and three darts standing in it.
    box(PALETTE.woodWarm, [0, h * 0.12, face * 0.4], [w * 0.5, 0.05, d * 0.5]),
  );
  for (let i = 0; i < 3; i += 1) {
    parts.push(
      cylinder(PROPS.steel, [-0.05 + i * 0.05, h * 0.18, face * 0.4], [0.008, 0.01, 0.1]),
      box(
        i % 2 === 0 ? PALETTE.accent : PROPS.leaf,
        [-0.05 + i * 0.05, h * 0.24, face * 0.4],
        [0.03, 0.04, 0.01],
      ),
    );
  }
  // The two doors, open, standing either side.
  for (const sx of [-1, 1] as const) {
    parts.push(
      box(PALETTE.woodWarm, [sx * w * 0.38, h * 0.54, face * 0.3], [w * 0.26, h * 0.9, 0.05], {
        turn: [0, sx * 0.5, 0],
      }),
      box(PROPS.woodPale, [sx * w * 0.38, h * 0.54, face * 0.3 + 0.03], [w * 0.2, h * 0.76, 0.02], {
        turn: [0, sx * 0.5, 0],
      }),
    );
  }
  return parts;
}

/**
 * Venue sheet cell 4 — the jukebox.
 *
 * An arched cabinet: a dome over a lit window, a grille below it and a
 * plinth under that. The arch is three stacked boxes narrowing as they
 * rise, with a half-ball on top — the cheapest arch in the kit, and the one
 * the gateway in the park uses too.
 */
export function jukebox(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const face = d / 2;
  const parts: Part[] = [
    round(PROPS.pot, [0, h * 0.42, 0], [w, h * 0.84, d]),
    round(PROPS.charcoal, [0, h * 0.06, 0], [w + 0.04, 0.12, d + 0.04]),
    // The dome.
    box(PALETTE.accent, [0, h * 0.86, 0], [w * 0.86, h * 0.09, d * 0.94]),
    box(PALETTE.accent, [0, h * 0.94, 0], [w * 0.62, h * 0.07, d * 0.86]),
    ball(PROPS.pot, [0, h * 0.97, 0], w * 0.26, { scale: [1, 0.5, 0.8] }),
    // The lit window, and the arch of light either side of it.
    box(PROPS.glowWarm, [0, h * 0.62, face], [w * 0.62, h * 0.2, 0.03], { surface: 'glow' }),
    box(PROPS.charcoal, [0, h * 0.62, face + 0.02], [w * 0.5, h * 0.14, 0.02]),
    ...[-1, 1].map((sx) =>
      box(PALETTE.accent, [sx * w * 0.42, h * 0.56, face - 0.01], [w * 0.08, h * 0.5, 0.03], {
        surface: 'glow',
      }),
    ),
    // The grille, in a diamond of slats.
    box(PROPS.woodPale, [0, h * 0.3, face], [w * 0.6, h * 0.26, 0.03]),
  ];
  for (let i = 0; i < 5; i += 1) {
    parts.push(
      box(
        PALETTE.woodWarm,
        [-w * 0.2 + i * w * 0.1, h * 0.3, face + 0.02],
        [0.02, h * 0.22, 0.012],
        {
          turn: [0, 0, 0.6],
        },
      ),
    );
  }
  return parts;
}

/**
 * Venue sheet cell 6 — the popcorn machine.
 *
 * A glass case on a red cabinet under a striped canopy, with the kettle
 * hanging inside it and the popcorn heaped under that. The stripes are two
 * colours the game already owns, alternating across the canopy.
 */
export function popcornMachine(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const cabinet = h * 0.26;
  const caseTop = h * 0.82;
  const parts: Part[] = [
    round(PROPS.cushion, [0, cabinet / 2, 0], [w, cabinet, d]),
    box(PROPS.charcoal, [0, 0.05, 0], [w * 0.9, 0.1, d * 0.9]),
    // The case: four posts and glass between them.
    box(PROPS.glass, [0, (cabinet + caseTop) / 2, 0], [w * 0.92, caseTop - cabinet, d * 0.92], {
      opacity: 0.35,
    }),
    box(PROPS.steel, [0, cabinet + 0.03, 0], [w * 0.94, 0.06, d * 0.94]),
    // The kettle inside, and the popcorn heaped under it.
    box(PROPS.steel, [0, caseTop - 0.14, 0], [w * 0.34, 0.16, d * 0.34]),
    cylinder(PROPS.charcoal, [0, caseTop - 0.04, 0], [0.02, 0.02, 0.1]),
    ball(PALETTE.accent, [0, cabinet + 0.12, 0], w * 0.34, { scale: [1, 0.5, 0.9] }),
    ball(PROPS.linen, [-w * 0.14, cabinet + 0.16, d * 0.1], w * 0.14),
    ball(PROPS.linen, [w * 0.16, cabinet + 0.14, -d * 0.08], w * 0.12),
  ];
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      parts.push(
        post(PROPS.cushionShade, [sx * (w / 2 - 0.03), 0, sz * (d / 2 - 0.03)], caseTop, 0.05),
      );
    }
  }
  // The canopy: a shallow pitch of alternating stripes.
  const stripes = 6;
  for (let i = 0; i < stripes; i += 1) {
    const x = -w / 2 + ((i + 0.5) * w) / stripes;
    parts.push(
      box(
        i % 2 === 0 ? PROPS.cushion : PROPS.linen,
        [x, h - 0.07, 0],
        [w / stripes - 0.01, 0.1, d * 1.1],
        { turn: [0, 0, 0] },
      ),
    );
  }
  parts.push(ball(PALETTE.accent, [0, h, 0], w * 0.07));
  return parts;
}
