/**
 * The dirty version of the flat: the fifteen states of
 * `docs/refs/props/sheet-13-mess-damage.png`, built as props.
 *
 * What I am matching, from the sheet: chunky soft-edged shapes with one
 * flat colour each, mess read as a few big lumps rather than many small
 * ones, and every pile given a clear silhouette — a heap of washing is
 * three cloths, not thirty. From the green apartment references 03 to 06:
 * matte flat colour, no texture, nothing shiny, and the same prop scale as
 * the furniture it sits on.
 *
 * Two rules hold this file:
 *
 * 1. **Not one new colour.** `mergeParts` batches by surface, colour and
 *    opacity together, so a hex the flat does not already paint with is a
 *    draw call the whole flat pays. Every colour below is one the flat is
 *    already drawing — `apps/client/src/scene/props/mess.test.ts` fails if
 *    that ever stops being true.
 * 2. **Funny, not grim.** Washing up, crumpled paper, a knocked-over cup,
 *    a heap of clothes. No insects, nothing rotten, nothing mouldy.
 *
 * Which state an object is comes from its id (`messIdOf`), so the fifteen
 * cost the shared `ObjectKind` union one member rather than fifteen. The
 * map below is keyed on `MessId`, so TypeScript still insists every one of
 * them is built.
 */

import { PALETTE, PROPS, messIdOf, type InteriorObjectDef, type MessId } from '@roomate/content';
import { ball, box, cylinder, disc, round, type Part, type Vec3 } from '../shapes.tsx';

type MessBuilder = (o: InteriorObjectDef) => Part[];

/** A flat puddle: a disc squashed off round, so no two read as stencils. */
const puddle = (colour: string, at: Vec3, radius: number, squash: number): Part =>
  disc(colour, at, radius, { scale: [1, 1, squash] });

/**
 * A crumpled ball of paper. Three of these and a tin is what "rubbish"
 * reads as on the sheet; a sphere on its own reads as a snowball, so each
 * is squashed a different way.
 */
const paperBall = (at: Vec3, radius: number, squash: number): Part =>
  ball(PROPS.applianceWhite, at, radius, { scale: [1, squash, 1.1] });

/* ------------------------------------------------------------------ */
/* Mess: what four raccoons do to a flat                               */
/* ------------------------------------------------------------------ */

/**
 * The washing up, piled in the sink.
 *
 * Sheet 13, top left: plates stacked flat with two more leaning against
 * the side of the basin, a bowl, a mug and a sponge. The leaning plates
 * are what makes it read as a pile rather than a neat stack.
 */
function dishes(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  return [
    cylinder(PROPS.applianceWhite, [-w * 0.1, 0.02, 0], [w * 0.21, w * 0.19, 0.03]),
    cylinder(PROPS.applianceShade, [-w * 0.07, 0.052, d * 0.06], [w * 0.2, w * 0.18, 0.032]),
    cylinder(PROPS.applianceWhite, [-w * 0.11, 0.085, -d * 0.04], [w * 0.18, w * 0.17, 0.034]),
    // Two leaning against the back of the basin.
    cylinder(PROPS.applianceWhite, [w * 0.12, 0.13, -d * 0.12], [w * 0.2, w * 0.2, 0.03], {
      turn: [1.15, 0.2, 0],
    }),
    cylinder(PROPS.applianceShade, [w * 0.2, 0.12, -d * 0.06], [w * 0.17, w * 0.17, 0.03], {
      turn: [1.05, -0.3, 0],
    }),
    // A bowl upturned on the stack, and the red mug from the sheet.
    cylinder(PROPS.applianceWhite, [-w * 0.09, 0.13, 0], [w * 0.13, w * 0.1, 0.07]),
    cylinder(PROPS.cushion, [w * 0.05, 0.05, d * 0.26], [w * 0.09, w * 0.08, 0.1]),
    box(PROPS.cushion, [w * 0.14, 0.055, d * 0.26], [0.022, 0.05, 0.02]),
    // The sponge, on the edge where somebody left it.
    round(PROPS.leafDeep, [w * 0.3, 0.025, d * 0.3], [0.1, 0.045, 0.07]),
  ];
}

/**
 * The bed, unmade.
 *
 * Sheet 13, bottom row: the quilt pulled off to one side in one big fold
 * with a corner hanging, and the pillow shoved up the bed and turned. The
 * bed's own quilt stays where it is underneath — this is what was thrown
 * on top of it.
 */
function unmadeBed(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  return [
    round(PROPS.linenBlue, [w * 0.12, 0.1, d * 0.1], [w * 0.86, 0.2, d * 0.5], {
      turn: [0, 0.12, 0],
    }),
    round(PROPS.linenBlue, [w * 0.2, 0.16, d * 0.3], [w * 0.6, 0.16, d * 0.26], {
      turn: [0, -0.3, 0.08],
    }),
    // The corner that got away, hanging off the side of the bed.
    round(PROPS.linenDeep, [w * 0.46, 0.0, d * 0.22], [w * 0.3, 0.34, d * 0.2], {
      turn: [0, 0.2, 0.25],
    }),
    round(PROPS.linenBlue, [-w * 0.18, 0.09, d * 0.02], [w * 0.4, 0.14, d * 0.2], {
      turn: [0, 0.45, 0],
    }),
    // The pillow, shoved up the bed and sitting crooked.
    round(PROPS.applianceWhite, [-w * 0.12, 0.12, -d * 0.36], [w * 0.62, 0.15, 0.32], {
      turn: [0, 0.26, 0.06],
    }),
  ];
}

/**
 * The pans nobody washed, stacked on the hob.
 *
 * Sheet 13, bottom right: a red casserole at the bottom, two dark pans
 * nested into it, handles sticking out at different angles.
 */
function pans(o: InteriorObjectDef): Part[] {
  const { width: w } = o;
  return [
    cylinder(PROPS.cushion, [0, 0.045, 0], [w * 0.46, w * 0.4, 0.09]),
    box(PROPS.charcoal, [w * 0.6, 0.05, 0], [w * 0.3, 0.03, 0.035]),
    cylinder(PROPS.charcoal, [w * 0.04, 0.14, 0.01], [w * 0.4, w * 0.35, 0.1]),
    box(PROPS.charcoal, [-w * 0.5, 0.15, w * 0.12], [w * 0.34, 0.03, 0.035], {
      turn: [0, 0.35, 0],
    }),
    cylinder(PROPS.charcoal, [-w * 0.03, 0.225, -0.02], [w * 0.26, w * 0.24, 0.07]),
    box(PROPS.charcoal, [w * 0.38, 0.235, -w * 0.18], [w * 0.3, 0.028, 0.03], {
      turn: [0, -0.5, 0],
    }),
  ];
}

/**
 * The washing that did not make it into the basket.
 *
 * Sheet 13, top right: three cloths heaped, each a different colour, one
 * sleeve trailing onto the floor.
 */
function laundry(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  return [
    round(PROPS.linenBlue, [0, 0.07, 0], [w * 0.82, 0.14, d * 0.78], { turn: [0, 0.18, 0] }),
    round(PROPS.linen, [-w * 0.18, 0.15, d * 0.08], [w * 0.5, 0.12, d * 0.5], {
      turn: [0, -0.35, 0],
    }),
    round(PROPS.cushion, [w * 0.16, 0.2, -d * 0.06], [w * 0.44, 0.11, d * 0.42], {
      turn: [0, 0.5, 0],
    }),
    // The sleeve on the floor, which is what makes it a pile and not a bag.
    round(PROPS.cushion, [w * 0.46, 0.04, d * 0.34], [w * 0.3, 0.07, d * 0.22], {
      turn: [0, 0.8, 0],
    }),
    round(PROPS.linenDeep, [-w * 0.3, 0.05, -d * 0.3], [w * 0.3, 0.1, d * 0.3], {
      turn: [0, 0.6, 0],
    }),
  ];
}

/**
 * Rubbish that missed the bin.
 *
 * Sheet 13, fourth along: crumpled paper, a crushed tin, a cardboard box
 * and a bottle, spread over a stride of floor rather than in a tidy ring.
 */
function rubbish(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  return [
    paperBall([-w * 0.3, 0.045, d * 0.1], 0.05, 0.85),
    paperBall([-w * 0.08, 0.04, -d * 0.22], 0.045, 0.9),
    paperBall([w * 0.3, 0.05, d * 0.22], 0.055, 0.8),
    // A crushed tin, lying down.
    cylinder(PROPS.steel, [w * 0.04, 0.032, d * 0.18], [0.03, 0.033, 0.1], {
      turn: [1.57, 0, 0.3],
    }),
    // A flattened box, and a bottle rolled against it.
    box(PROPS.cork, [w * 0.34, 0.025, -d * 0.2], [0.18, 0.05, 0.13], { turn: [0, 0.4, 0] }),
    cylinder(PROPS.leafDeep, [-w * 0.42, 0.035, -d * 0.1], [0.035, 0.035, 0.16], {
      turn: [1.57, 0, 0.9],
    }),
  ];
}

/**
 * The bin, overflowing.
 *
 * Sheet 13, second along: the lid pushed open by a mound that will not fit,
 * with paper and a box corner sticking out of it. This sits on the neck of
 * the flat's own bin bag, so the bag is the bin and this is what is coming
 * out of it.
 */
function overflowingBin(o: InteriorObjectDef): Part[] {
  const { width: w } = o;
  return [
    ball(PROPS.charcoal, [0, 0.04, 0], w * 0.42, { scale: [1, 0.6, 1] }),
    paperBall([-w * 0.2, 0.11, w * 0.1], 0.055, 0.9),
    paperBall([w * 0.16, 0.13, -w * 0.08], 0.05, 0.85),
    paperBall([w * 0.04, 0.2, w * 0.14], 0.045, 0.9),
    box(PROPS.cork, [w * 0.22, 0.17, w * 0.16], [0.14, 0.11, 0.1], { turn: [0.3, 0.5, 0.2] }),
    cylinder(PROPS.leafDeep, [-w * 0.1, 0.22, -w * 0.12], [0.03, 0.034, 0.17], {
      turn: [0.5, 0, 0.4],
    }),
    round(PROPS.applianceShade, [w * 0.06, 0.26, -w * 0.02], [0.12, 0.03, 0.1], {
      turn: [0.2, 0.3, -0.35],
    }),
  ];
}

/**
 * A spill, with the cup that caused it.
 *
 * Sheet 13, third along: a cup on its side and a puddle running out of it
 * in one blobby shape. Two overlapping discs rather than one, because a
 * single circle reads as a painted mark and not as something spilled.
 */
function spill(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  return [
    puddle(PALETTE.accent, [w * 0.12, 0.004, 0], w * 0.44, 0.78),
    puddle(PALETTE.accent, [-w * 0.18, 0.005, d * 0.12], w * 0.26, 0.9),
    puddle(PALETTE.accent, [w * 0.4, 0.005, -d * 0.1], w * 0.16, 1),
    // The cup, on its side, mouth towards the puddle.
    cylinder(PROPS.cushion, [-w * 0.3, 0.05, -d * 0.16], [0.055, 0.045, 0.11], {
      turn: [1.45, 0, 0.5],
    }),
    cylinder(PROPS.applianceWhite, [-w * 0.21, 0.052, -d * 0.1], [0.05, 0.05, 0.012], {
      turn: [1.45, 0, 0.5],
    }),
  ];
}

/**
 * Muddy footprints, in from the front door.
 *
 * Sheet 13, bottom right: a trail of prints, each a heel and a ball of the
 * foot, fainter and smaller as the mud wears off. Ours get smaller rather
 * than fainter, because fading one would need its own opacity and that is
 * a draw call. The brown is the furniture's own warm wood: the paler tan
 * used first all but disappeared against the hall floor.
 */
function prints(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const trail: readonly (readonly [number, number, number, number])[] = [
    [-0.46, 0.22, 1, 0.5],
    [-0.26, -0.2, 0.94, -0.4],
    [-0.04, 0.18, 0.86, 0.45],
    [0.17, -0.22, 0.78, -0.35],
    [0.36, 0.14, 0.68, 0.4],
    [0.49, -0.2, 0.58, -0.3],
  ];
  return trail.flatMap(([x, z, size, spin]) => [
    disc(PALETTE.woodWarm, [x * w, 0.004, z * d], 0.062 * size, {
      scale: [0.72, 1, 1.25],
      turn: [0, spin, 0],
    }),
    disc(PALETTE.woodWarm, [x * w + 0.014 * size, 0.004, z * d + 0.082 * size], 0.032 * size, {
      scale: [0.8, 1, 1],
      turn: [0, spin, 0],
    }),
  ]);
}

/**
 * Upholstery with its stuffing out.
 *
 * Sheet 13, bottom left: a split along a seam with pale stuffing pushing
 * out of it and a lump or two that has escaped. It runs along the sofa's
 * near arm rather than across a seat cushion, because the sofa stands with
 * its back to the camera and nothing on the seat is ever in shot.
 */
function cushion(o: InteriorObjectDef): Part[] {
  const { depth: d } = o;
  return [
    // The split: a dark seam in the sofa's own shaded red, not a grey of
    // its own, so it reads as upholstery rather than as a shadow.
    box(PROPS.cushionShade, [0, 0.014, 0], [0.03, 0.028, d * 0.72], { turn: [0, 0.04, 0] }),
    ball(PROPS.applianceWhite, [0, 0.055, -d * 0.2], 0.05, { scale: [1.1, 1, 1.2] }),
    ball(PROPS.applianceWhite, [0.015, 0.05, d * 0.06], 0.042, { scale: [1.2, 0.95, 1] }),
    ball(PROPS.applianceWhite, [-0.01, 0.045, d * 0.3], 0.036, { scale: [1, 1, 1.15] }),
    ball(PROPS.applianceWhite, [0.03, 0.03, -d * 0.42], 0.028, { scale: [1, 0.85, 1.1] }),
  ];
}

/**
 * A damp patch, rising off the dado rail.
 *
 * Sheet 13, middle row: a soft irregular stain with a darker heart and a
 * paler edge. Four discs standing in the wall plane and squashed different
 * ways, which is as close to an irregular blob as flat colour and no
 * textures will get — one disc on its own reads as a plate hung on the
 * wall, which is exactly what the first pass of this prop looked like.
 *
 * They stand a few millimetres off the plaster rather than a couple of
 * centimetres, so the shadow they drop falls behind them and the stain
 * stays a stain.
 */
function damp(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const face = 0.003;
  const up = Math.PI / 2;
  return [
    disc(PROPS.woodPale, [0, h * 0.42, face], w * 0.4, { turn: [up, 0, 0], scale: [1.1, 1, 0.62] }),
    disc(PROPS.woodPale, [-w * 0.24, h * 0.2, face], w * 0.28, {
      turn: [up, 0, 0],
      scale: [1, 1, 0.5],
    }),
    disc(PROPS.woodPale, [w * 0.22, h * 0.62, face], w * 0.26, {
      turn: [up, 0, 0],
      scale: [0.9, 1, 0.72],
    }),
    disc(PROPS.woodPale, [w * 0.04, h * 0.78, face], w * 0.17, {
      turn: [up, 0, 0],
      scale: [1.3, 1, 0.5],
    }),
    // The darker heart of the stain, in the same tan as the mud outdoors.
    disc(PROPS.cork, [-w * 0.06, h * 0.34, face + 0.002], w * 0.22, {
      turn: [up, 0, 0],
      scale: [1.2, 1, 0.55],
    }),
  ];
}

/* ------------------------------------------------------------------ */
/* Faults: things that broke, which neglect did not break              */
/* ------------------------------------------------------------------ */

/**
 * A tap that will not stop, and the puddle under it.
 *
 * Sheet 13, middle left: one drop hanging off the spout, one falling, and
 * a puddle on the floor below. Built in the basin's own space, so the
 * drops fall from the basin's spout and the puddle lands in front of it.
 */
function drip(o: InteriorObjectDef): Part[] {
  const { depth: d, height: h } = o;
  const spout = -d * 0.18;
  return [
    ball(PROPS.water, [0, h + 0.13, spout], 0.022, { scale: [1, 1.5, 1] }),
    ball(PROPS.water, [0, h * 0.74, spout], 0.019, { scale: [1, 1.7, 1] }),
    ball(PROPS.water, [0, h * 0.42, spout], 0.016, { scale: [1, 1.6, 1] }),
    puddle(PROPS.water, [0, 0.004, d * 0.34], 0.17, 0.72),
    puddle(PROPS.water, [0.1, 0.005, d * 0.52], 0.08, 0.9),
  ];
}

/**
 * A cracked pane.
 *
 * Sheet 13, middle row: a star of cracks across one pane, radiating from a
 * point low and to one side, in the same white as the window's own bars so
 * it reads as a line in the glass rather than a drawing on it.
 */
function crack(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const face = d * 0.34;
  const origin: Vec3 = [w * 0.18, h * 0.34, face];
  const line = (length: number, angle: number, offset: number): Part =>
    box(
      PALETTE.trimWhite,
      [
        origin[0] + Math.cos(angle) * (length / 2 + offset),
        origin[1] + Math.sin(angle) * (length / 2 + offset),
        face,
      ],
      [length, 0.012, 0.01],
      { turn: [0, 0, angle] },
    );
  return [
    line(w * 0.34, 1.05, 0),
    line(w * 0.3, 2.4, 0),
    line(w * 0.26, -0.5, 0),
    line(w * 0.2, 3.5, 0),
    // Two short ones across the star, which is what stops it reading as a
    // snowflake and starts it reading as glass.
    line(w * 0.14, 0.2, w * 0.2),
    line(w * 0.12, 2.0, w * 0.16),
  ];
}

/**
 * A burst pipe.
 *
 * Sheet 13, middle: a pipe split across its middle with water coming out
 * of the break in an arc and a puddle spreading below it. The flat has no
 * particles, so the spray is drops of falling geometry, which is how the
 * sheet draws it anyway.
 */
function pipe(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const run = h * 0.69;
  const across = Math.PI / 2;
  return [
    cylinder(PROPS.steel, [-w * 0.3, run, 0], [0.05, 0.05, w * 0.38], { turn: [0, 0, across] }),
    cylinder(PROPS.steel, [w * 0.3, run, 0], [0.05, 0.05, w * 0.38], { turn: [0, 0, across] }),
    // The collars either side of the break.
    cylinder(PROPS.steel, [-w * 0.13, run, 0], [0.06, 0.06, 0.05], { turn: [0, 0, across] }),
    cylinder(PROPS.steel, [w * 0.13, run, 0], [0.06, 0.06, 0.05], { turn: [0, 0, across] }),
    // Water out of the break, arcing forward and down.
    ball(PROPS.water, [0, run + 0.12, 0.04], 0.05, { scale: [1, 1.3, 1] }),
    ball(PROPS.water, [-0.06, run + 0.2, 0.12], 0.035, { scale: [1, 1.2, 1] }),
    ball(PROPS.water, [0.09, run + 0.16, 0.16], 0.03, { scale: [1, 1.2, 1] }),
    ball(PROPS.water, [0.03, run - 0.2, 0.2], 0.028, { scale: [1, 1.5, 1] }),
    ball(PROPS.water, [-0.1, run - 0.34, 0.14], 0.024, { scale: [1, 1.5, 1] }),
    puddle(PROPS.water, [0, 0.004, 0.22], 0.3, 0.68),
    puddle(PROPS.water, [0.18, 0.005, 0.38], 0.13, 0.85),
  ];
}

/**
 * A chair with a leg gone.
 *
 * Sheet 13, middle right: the chair still standing, one front leg snapped
 * off short, and the broken piece on the floor under it. It leans onto the
 * missing corner, which is what makes it read as broken at a glance — a
 * chair lying on its side reads as a pile of sticks at phone size, which
 * is what the first pass of this prop did.
 *
 * Built in the flat's own chair colour and proportions, so it is plainly
 * one of these chairs rather than a different chair that came with the
 * damage.
 */
function brokenChair(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const white = PROPS.applianceWhite;
  const seat = h * 0.49;
  // The lean onto the broken corner, about eight degrees.
  const lean: Vec3 = [0.04, 0, 0.14];
  const legs: readonly (readonly [number, number, number])[] = [
    [-w / 2 + 0.05, -d / 2 + 0.05, 1],
    [w / 2 - 0.05, -d / 2 + 0.05, 1],
    [-w / 2 + 0.05, d / 2 - 0.05, 1],
    // The stump of the fourth, snapped off a hand's width down.
    [w / 2 - 0.05, d / 2 - 0.05, 0.3],
  ];
  return [
    round(white, [0, seat, 0], [w, 0.05, d], { turn: lean }),
    box(white, [0, seat + 0.26, -d / 2 + 0.04], [w * 0.92, 0.1, 0.04], { turn: lean }),
    box(white, [0, h - 0.07, -d / 2 + 0.04], [w * 0.92, 0.09, 0.04], { turn: lean }),
    ...[-w / 2 + 0.05, w / 2 - 0.05].map((x) =>
      box(white, [x, seat + (h - seat) / 2 - 0.03, -d / 2 + 0.04], [0.035, h - seat, 0.04], {
        turn: lean,
      }),
    ),
    ...legs.map(([x, z, keep]) =>
      cylinder(
        white,
        [x ?? 0, (seat * (keep ?? 1)) / 2, z ?? 0],
        [0.021, 0.023, seat * (keep ?? 1)],
        {
          turn: lean,
        },
      ),
    ),
    // The piece that broke off, on the floor beside it.
    cylinder(white, [w * 0.52, 0.022, d * 0.46], [0.021, 0.023, seat * 0.62], {
      turn: [1.5, 0, 0.7],
    }),
    // Splinters, which is what says it snapped rather than fell off.
    box(white, [w * 0.34, 0.012, d * 0.3], [0.05, 0.016, 0.014], { turn: [0, 0.7, 0] }),
    box(white, [w * 0.44, 0.01, d * 0.18], [0.04, 0.014, 0.012], { turn: [0, -0.4, 0] }),
  ];
}

/**
 * A bulb that has gone, on its flex.
 *
 * Sheet 13, bottom row: a pendant on a long flex with a plain bulb and a
 * dark crack across it. Ours is painted in the lampshade cream with a dark
 * filament inside, and nothing emissive anywhere near it — a blown bulb
 * that glows is the one thing this prop must not do.
 */
function bulb(o: InteriorObjectDef): Part[] {
  const { height: h } = o;
  const flex = h * 0.58;
  return [
    cylinder(PROPS.charcoal, [0, h - flex / 2, 0], [0.008, 0.008, flex]),
    cylinder(PROPS.charcoal, [0, h * 0.38, 0], [0.034, 0.028, 0.07]),
    cylinder(PROPS.applianceShade, [0, h * 0.31, 0], [0.028, 0.034, 0.055]),
    ball(PROPS.lampShade, [0, h * 0.16, 0], 0.07, { scale: [1, 1.15, 1] }),
    // The dead filament, and the crack the sheet puts across the glass.
    box(PROPS.charcoal, [0, h * 0.2, 0], [0.028, 0.016, 0.004]),
    box(PROPS.charcoal, [0, h * 0.13, 0.066], [0.05, 0.008, 0.006], { turn: [0, 0, 0.5] }),
  ];
}

/** One builder per state, so none of the fifteen can be forgotten. */
const MESS_BUILDERS: Record<MessId, MessBuilder> = {
  dishes,
  bed: unmadeBed,
  pans,
  laundry,
  rubbish,
  bin: overflowingBin,
  spill,
  prints,
  cushion,
  damp,
  drip,
  crack,
  pipe,
  chair: brokenChair,
  bulb,
};

/**
 * The mess object the flat's data asked for.
 *
 * The only thing that makes a `mess` object is `messObjects` in
 * `packages/content`, which spells every id out of `MessId`, so the lookup
 * cannot miss. It still returns nothing rather than throwing if one ever
 * does: a renderer is the wrong place to die over a name.
 */
export function mess(o: InteriorObjectDef): Part[] {
  const id = messIdOf(o.id);
  return id ? MESS_BUILDERS[id](o) : [];
}
