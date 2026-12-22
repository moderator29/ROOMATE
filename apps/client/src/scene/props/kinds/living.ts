/**
 * Living and dining props.
 *
 * Reference 04 gives the mid-century sideboard on splayed legs, the white
 * table and chairs and the big leafed plants in terracotta; the in-game board
 * gives the deep sofa with arms and cushions, the lit television and the warm
 * pool a lamp throws on the floor.
 */

import { PALETTE, PROPS, REST, type InteriorObjectDef } from '@roomate/content';
import { ball, box, cylinder, decal, lightPool, round, type Part, type Vec3 } from '../shapes.tsx';
import { NODE } from './kitchen.ts';
import { glowOf } from '../warmth.ts';

/** A tapered leg, the one shape every piece of furniture here stands on. */
function leg(colour: string, at: Vec3, height: number, radius: number, tilt = 0): Part {
  return cylinder(colour, [at[0], height / 2, at[2]], [radius * 0.78, radius, height], {
    turn: [0, 0, tilt],
  });
}

export function sofa(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const seat = 0.36;
  return [
    // The frame is the darker red and the cushions the lighter one. With a
    // single red the whole sofa read as one block at phone size.
    round(PROPS.cushionShade, [0, seat / 2 + 0.1, 0], [w, seat, d]),
    round(PROPS.cushionShade, [0, h / 2 + 0.08, -d / 2 + 0.13], [w, h, 0.26]),
    ...[-w / 2 + 0.11, w / 2 - 0.11].map((x) =>
      round(PROPS.cushionShade, [x, seat / 2 + 0.22, 0.03], [0.22, seat + 0.24, d - 0.08]),
    ),
    /*
     * A pad along the top of each arm, in the lighter red.
     *
     * The sofa stands with its back to the camera, so what the player
     * actually looks at is one unbroken slab of the darker red, and at
     * 390 px tall it was the flattest object in the room. The concept board
     * draws arms as their own upholstered piece, so they are given one here.
     * It tops out at 0.75 m: nothing in this prop may reach above the
     * backrest, whose height is the founder's open decision, so the pad is
     * kept well under it rather than capping it.
     */
    ...[-w / 2 + 0.11, w / 2 - 0.11].map((x) =>
      round(PALETTE.fabric, [x, 0.715, 0.03], [0.2, 0.07, d - 0.13]),
    ),
    ...[-w * 0.22, w * 0.22].map((x) =>
      round(PALETTE.fabric, [x, seat + 0.2, 0.06], [w * 0.36, 0.2, d - 0.34]),
    ),
    ...[-w * 0.22, w * 0.22].map((x) =>
      round(PALETTE.fabric, [x, seat + 0.36, -d / 2 + 0.23], [w * 0.34, 0.3, 0.14]),
    ),
    ...[-w / 2 + 0.16, w / 2 - 0.16].flatMap((x) => [
      leg(PALETTE.woodWarm, [x, 0, -d / 2 + 0.16], 0.1, 0.026),
      leg(PALETTE.woodWarm, [x, 0, d / 2 - 0.16], 0.1, 0.026),
    ]),
  ];
}

/**
 * Sideboard and television stand.
 *
 * Form from sheet 08's bedside cabinet and chest of drawers: a top that
 * overhangs the carcass on every side, drawer fronts standing proud of it
 * with a round pale knob on each, and the legs splayed under. It was one
 * pale scratch across a plain brown box before, which at 390 px tall read
 * as a crate. Colour stays ours — reference 04's warm wood, not the sheet's
 * orange.
 */
export function tvStand(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const lip = 0.05;
  const body = h - 0.16 - lip;
  const mid = 0.16 + body / 2;
  const drawer = Math.min(body * 0.5, 0.22);
  return [
    round(PALETTE.woodWarm, [0, h - lip / 2, 0], [w + 0.04, lip, d + 0.03]),
    round(PALETTE.woodWarm, [0, mid, 0], [w, body, d]),
    // Two fronts across the width, which suits a long low cabinet better
    // than the stack of three the sheet draws on a tall chest.
    ...[-w * 0.24, w * 0.24].flatMap((x) => [
      round(PROPS.woodPale, [x, mid, d / 2 + 0.008], [w * 0.42, drawer, 0.016]),
      cylinder(PROPS.applianceWhite, [x, mid, d / 2 + 0.026], [0.016, 0.016, 0.02], {
        turn: [Math.PI / 2, 0, 0],
      }),
    ]),
    ...[
      [-w / 2 + 0.1, -d / 2 + 0.08, 0.14],
      [w / 2 - 0.1, -d / 2 + 0.08, -0.14],
      [-w / 2 + 0.1, d / 2 - 0.08, 0.14],
      [w / 2 - 0.1, d / 2 - 0.08, -0.14],
    ].map(([x, z, tilt]) => leg(PALETTE.woodWarm, [x ?? 0, 0, z ?? 0], 0.18, 0.024, tilt ?? 0)),
  ];
}

export const sideboard = tvStand;

/**
 * The television.
 *
 * Form from sheet 09's flat-screen set: the panel is lifted clear of the
 * surface on a short neck over a wide flat foot, and the picture sits
 * inside a dark bezel with a deeper chin along the bottom. Ours was a bare
 * slab with the picture running out to its edges, which read as a lit
 * rectangle leaning on the furniture rather than as a television.
 */
/**
 * Where a set's picture is, in the object's own space: its centre height,
 * its size and the face it sits on. `KitLife` hangs the programme there.
 */
export function tvPicture(o: InteriorObjectDef): {
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly face: number;
} {
  const { width: w, depth: d, height: h } = o;
  /** How far the neck holds the panel off the surface below it. */
  const lift = Math.min(0.09, h * 0.16);
  const panel = h - lift;
  /* A thin bezel, as a current set has: the picture nearly meets the edge. */
  const bezel = Math.min(0.012, w * 0.012);
  const chin = bezel * 1.7;
  const picture = panel - bezel - chin;
  return { y: lift + chin + picture / 2, width: w - bezel * 2, height: picture, face: d / 2 };
}

/** Above this a set is hung on a wall rather than stood on something. */
const WALL_HUNG = 1.2;

export function tv(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const lift = Math.min(0.09, h * 0.16);
  const panel = h - lift;
  /* A thin bezel, as a current set has: the picture nearly meets the edge. */
  const bezel = Math.min(0.012, w * 0.012);
  const { y: pictureY, height: picture } = tvPicture(o);
  return [
    round(PROPS.screen, [0, lift + panel / 2, 0], [w, panel, d]),
    // The picture: its own named group, so it can blink and change colour.
    box(PROPS.glowCool, [0, pictureY, d / 2 + 0.008], [w - bezel * 2, picture, 0.01], {
      surface: 'glow',
      node: NODE.screen,
      pivot: [0, pictureY, d / 2],
    }),
    // High on a wall (a ward, a waiting room) a set hangs on a bracket
    // behind it; on a stand it has a neck and a foot.
    ...((o.elevation ?? 0) >= WALL_HUNG
      ? [box(PROPS.charcoal, [0, lift + panel / 2, -d / 2 - 0.03], [w * 0.3, panel * 0.4, 0.06])]
      : [
          box(PROPS.charcoal, [0, lift / 2, 0], [w * 0.1, lift + 0.03, d * 0.8]),
          /* The foot, raised a hair so its top is inside the set rather than
             exactly on the stand's surface: flush, the two up-facing faces
             shared a plane and the shelf flickered through the foot. */
          round(PROPS.charcoal, [0, -0.039, 0], [w * 0.34, 0.082, d + 0.16]),
        ]),
    // What the screen throws on the room in front of it.
    ...lightPool(glowOf(o), [0, -(o.elevation ?? 0) + 0.013, 0.8], 1.1),
    // And behind it: a soft halo round the set, the light a screen spills on
    // the wall at night. The hour dims it by day, as it does every pool.
    ...lightPool(glowOf(o), [0, 0, 0], w * 0.95).map((halo, layer): Part => ({
      ...halo,
      at: [0, lift + panel / 2, -d / 2 - 0.05 - layer * 0.004],
      turn: [Math.PI / 2, 0, 0],
    })),
  ];
}

/**
 * The coffee table.
 *
 * It sits in the middle of every frame of the flat and it was a 6 cm plank
 * on four pins. Sheet 10's garden table is the form taken: a top thick
 * enough to have an edge, an apron set back under it so the top reads as
 * laid on a frame, and legs with some timber in them. The lower shelf, which
 * is ours and not the sheet's, stays — it is where the clutter lives.
 */
export function coffeeTable(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const top = 0.075;
  return [
    round(PALETTE.woodWarm, [0, h - top / 2, 0], [w, top, d]),
    round(PALETTE.woodWarm, [0, h - top - 0.028, 0], [w - 0.14, 0.056, d - 0.14]),
    box(PROPS.woodPale, [0, h - 0.19, 0], [w * 0.78, 0.032, d * 0.64]),
    ...[
      [-w / 2 + 0.09, -d / 2 + 0.09],
      [w / 2 - 0.09, -d / 2 + 0.09],
      [-w / 2 + 0.09, d / 2 - 0.09],
      [w / 2 - 0.09, d / 2 - 0.09],
    ].map(([x, z]) => leg(PALETTE.woodWarm, [x ?? 0, 0, z ?? 0], h - top, 0.029)),
  ];
}

export function table(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PROPS.applianceWhite, [0, h - 0.03, 0], [w, 0.06, d]),
    box(PROPS.applianceShade, [0, h - 0.09, 0], [w - 0.12, 0.06, d - 0.12]),
    ...[
      [-w / 2 + 0.1, -d / 2 + 0.1],
      [w / 2 - 0.1, -d / 2 + 0.1],
      [-w / 2 + 0.1, d / 2 - 0.1],
      [w / 2 - 0.1, d / 2 - 0.1],
    ].map(([x, z]) => leg(PROPS.applianceWhite, [x ?? 0, 0, z ?? 0], h - 0.06, 0.03)),
  ];
}

export function chair(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  /*
   * The slab's centre, worked back from the surface a raccoon is seated on:
   * `REST.seat.chairSurfaceY` is the top of it, and the sim seats him on
   * that same number. It was a 0.42 written here and a share of the
   * chair's height written in the sim, and the two disagreed by a quarter
   * of a metre — the founder's raccoon perched in the air over the seat.
   */
  const slab = REST.seat.chairSlab;
  const seat = REST.seat.chairSurfaceY - slab / 2;
  return [
    round(PROPS.applianceWhite, [0, seat, 0], [w, slab, d]),
    box(PROPS.applianceWhite, [0, seat + 0.26, -d / 2 + 0.04], [w * 0.92, 0.1, 0.04]),
    box(PROPS.applianceWhite, [0, h - 0.05, -d / 2 + 0.04], [w * 0.92, 0.09, 0.04]),
    ...[-w / 2 + 0.05, w / 2 - 0.05].map((x) =>
      box(PROPS.applianceWhite, [x, seat + (h - seat) / 2, -d / 2 + 0.04], [0.035, h - seat, 0.04]),
    ),
    ...[
      [-w / 2 + 0.05, -d / 2 + 0.05],
      [w / 2 - 0.05, -d / 2 + 0.05],
      [-w / 2 + 0.05, d / 2 - 0.05],
      [w / 2 - 0.05, d / 2 - 0.05],
    ].map(([x, z]) => leg(PROPS.applianceWhite, [x ?? 0, 0, z ?? 0], seat, 0.021)),
  ];
}

export function rug(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  return [
    decal(PROPS.rug, [0, 0.006, 0], [w, d], { surface: 'floor' }),
    decal(PROPS.rugStripe, [0, 0.008, 0], [w * 0.82, d * 0.74], { surface: 'floor' }),
    decal(PROPS.rug, [0, 0.01, 0], [w * 0.52, d * 0.44], { surface: 'floor' }),
  ];
}

/**
 * A house plant.
 *
 * Form from sheet 08's potted plant: a rosette of broad pointed leaves that
 * all spring from one crown just above the soil and sweep up and outward,
 * dense enough that no stem shows through. Ours was a bare stick with six
 * flat plates floating off it, which from the flat's camera read as lily
 * pads hanging in the air. Colour stays ours: reference 04's terracotta pot
 * and the two palette greens, not the sheet's cream pot.
 *
 * The one prop in the flat worth the parts: four of them stand on the
 * balcony alone, and more again through the building.
 */
export function plant(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const potH = Math.min(0.3, h * 0.32);
  const canopy = h - potH;
  /** Where every leaf is rooted: the middle of the soil, a little proud. */
  const crown = potH + 0.05;
  const reach = canopy * 0.38;
  /*
   * Bearing spreads the leaves around the crown; `tilt` is how far each one
   * is lifted out of the horizontal, and the inner ones stand nearly
   * upright. `out` is small on purpose — a leaf's root has to meet the
   * crown, or the plant comes apart again.
   */
  const leaves = [
    { bearing: 0.2, tilt: -0.72, size: 1 },
    { bearing: 0.95, tilt: -1.12, size: 0.86 },
    { bearing: 1.7, tilt: -0.66, size: 0.96 },
    { bearing: 2.5, tilt: -1.02, size: 0.8 },
    { bearing: 3.2, tilt: -0.74, size: 1 },
    { bearing: 3.9, tilt: -1.18, size: 0.74 },
    { bearing: 4.6, tilt: -0.62, size: 0.92 },
    { bearing: 5.4, tilt: -1.06, size: 0.84 },
    { bearing: 6.0, tilt: -1.34, size: 0.66 },
  ].map((leaf, i) => {
    /* The sphere's radius is the leaf's half-length, so the middle sits one
       of these out along the bearing and up the tilt: that puts the inner
       tip on the crown and the pointed end in the air. */
    const half = reach * leaf.size;
    const out = Math.cos(leaf.tilt) * half;
    return ball(
      i % 2 === 0 ? PROPS.leaf : PROPS.leafDeep,
      [
        Math.sin(leaf.bearing) * out,
        crown - Math.sin(leaf.tilt) * half,
        Math.cos(leaf.bearing) * out,
      ],
      half,
      {
        turn: [leaf.tilt, leaf.bearing, 0],
        // A leaf is a plate, not a ball: thin, and longer than it is wide.
        scale: [0.62, 0.14, 1],
        surface: 'leaf',
      },
    );
  });
  return [
    cylinder(PROPS.pot, [0, potH / 2, 0], [w * 0.44, w * 0.3, potH]),
    // The lip, wider than the pot and standing proud of the soil in it.
    cylinder(PROPS.potDark, [0, potH - 0.015, 0], [w * 0.48, w * 0.46, 0.055]),
    cylinder(PALETTE.woodWarm, [0, potH - 0.02, 0], [w * 0.42, w * 0.42, 0.04]),
    ball(PROPS.leafDeep, [0, crown - 0.02, 0], w * 0.17, { surface: 'leaf', scale: [1, 0.8, 1] }),
    ...leaves,
  ];
}

export function lamp(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const shade = Math.min(0.28, h * 0.4);
  /* Sheet 08's lamp: a wide dished foot, a turned column with a collar at
     its waist and a shade that flares properly rather than standing
     straight. The column was 18 mm of dowel and looked like wire. */
  const post = Math.min(0.032, w * 0.11);
  return [
    cylinder(PALETTE.woodWarm, [0, 0.022, 0], [w * 0.4, w * 0.58, 0.044]),
    cylinder(PALETTE.woodWarm, [0, h / 2, 0], [post * 0.8, post, h]),
    cylinder(PALETTE.woodWarm, [0, h * 0.3, 0], [post * 1.9, post * 1.6, 0.05]),
    cylinder(PROPS.lampShade, [0, h - shade / 2, 0], [w * 0.42, w * 0.68, shade], {
      node: NODE.lamp,
      pivot: [0, 0, 0],
    }),
    ball(PROPS.glowWarm, [0, h - shade - 0.02, 0], 0.045, {
      surface: 'glow',
      node: NODE.lamp,
      pivot: [0, 0, 0],
    }),
    // The warm pool it paints on the floor. Painted, not a light: the budget
    // is one hemisphere and one sun. Two discs, so the edge steps down
    // instead of stopping dead.
    ...lightPool(glowOf(o), [0, -(o.elevation ?? 0) + 0.015, 0], w * 3.4),
  ];
}
