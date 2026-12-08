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

export function tvStand(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const body = h - 0.16;
  return [
    round(PALETTE.woodWarm, [0, 0.16 + body / 2, 0], [w, body, d]),
    box(PROPS.woodPale, [0, 0.16 + body / 2, d / 2 + 0.006], [w * 0.88, 0.02, 0.01]),
    ...[
      [-w / 2 + 0.1, -d / 2 + 0.08, 0.14],
      [w / 2 - 0.1, -d / 2 + 0.08, -0.14],
      [-w / 2 + 0.1, d / 2 - 0.08, 0.14],
      [w / 2 - 0.1, d / 2 - 0.08, -0.14],
    ].map(([x, z, tilt]) => leg(PALETTE.woodWarm, [x ?? 0, 0, z ?? 0], 0.18, 0.024, tilt ?? 0)),
  ];
}

export const sideboard = tvStand;

export function tv(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    box(PROPS.screen, [0, h / 2, 0], [w, h, d]),
    // The picture: its own named group, so it can blink and change colour.
    box(PROPS.glowCool, [0, h / 2, d / 2 + 0.008], [w - 0.07, h - 0.07, 0.01], {
      surface: 'glow',
      node: NODE.screen,
      pivot: [0, h / 2, d / 2],
    }),
    /* The plinth, raised a hair so its top is inside the set rather than
       exactly on the stand's surface: flush, the two up-facing faces shared
       a plane and the shelf flickered through the foot. */
    box(PROPS.charcoal, [0, -0.039, 0], [w * 0.28, 0.082, d + 0.14]),
    // What the screen throws on the room in front of it.
    ...lightPool(glowOf(o), [0, -(o.elevation ?? 0) + 0.013, 0.8], 1.1),
  ];
}

export function coffeeTable(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PALETTE.woodWarm, [0, h - 0.03, 0], [w, 0.06, d]),
    box(PROPS.woodPale, [0, h - 0.17, 0], [w * 0.8, 0.03, d * 0.7]),
    ...[
      [-w / 2 + 0.08, -d / 2 + 0.08],
      [w / 2 - 0.08, -d / 2 + 0.08],
      [-w / 2 + 0.08, d / 2 - 0.08],
      [w / 2 - 0.08, d / 2 - 0.08],
    ].map(([x, z]) => leg(PALETTE.woodWarm, [x ?? 0, 0, z ?? 0], h - 0.06, 0.022)),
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

/** A stool's top *is* its height, which is what the sim seats him on. */
export function stool(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    cylinder(PALETTE.woodWarm, [0, h - 0.025, 0], [w * 0.45, w * 0.45, 0.05]),
    ...[
      [-w * 0.3, -w * 0.3],
      [w * 0.3, -w * 0.3],
      [-w * 0.3, w * 0.3],
      [w * 0.3, w * 0.3],
    ].map(([x, z]) => leg(PROPS.rail, [x ?? 0, 0, z ?? 0], h - 0.05, 0.016)),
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

export function plant(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const potH = Math.min(0.3, h * 0.32);
  const canopy = h - potH;
  // Broad flat blades in a rosette, the way reference 04 and the in-game
  // board draw a house plant. Flattened cones read as a little conifer,
  // which is what the first screenshot pass showed.
  const blades = [
    { lift: 0.4, out: 0.34, bearing: 0.4, size: 1, tilt: -0.5 },
    { lift: 0.56, out: 0.3, bearing: 2.3, size: 0.88, tilt: -0.38 },
    { lift: 0.74, out: 0.22, bearing: 4.1, size: 0.74, tilt: -0.24 },
    { lift: 0.48, out: 0.32, bearing: 5.3, size: 0.92, tilt: -0.46 },
    { lift: 0.9, out: 0.12, bearing: 1.2, size: 0.6, tilt: -0.1 },
    { lift: 0.66, out: 0.28, bearing: 3.2, size: 0.8, tilt: -0.3 },
  ].map((blade, i) =>
    ball(
      i % 2 === 0 ? PROPS.leaf : PROPS.leafDeep,
      [
        Math.sin(blade.bearing) * w * blade.out,
        potH + canopy * blade.lift,
        Math.cos(blade.bearing) * w * blade.out,
      ],
      w * 0.34 * blade.size,
      {
        turn: [blade.tilt, blade.bearing, 0],
        // A leaf is a plate, not a ball: thin, and longer than it is wide.
        scale: [1, 0.17, 0.62],
        surface: 'leaf',
      },
    ),
  );
  return [
    cylinder(PROPS.pot, [0, potH / 2, 0], [w * 0.42, w * 0.3, potH]),
    cylinder(PROPS.potDark, [0, potH + 0.015, 0], [w * 0.46, w * 0.46, 0.05]),
    box(PALETTE.woodWarm, [0, potH + canopy * 0.3, 0], [0.035, canopy * 0.6, 0.035], {
      surface: 'leaf',
    }),
    ...blades,
  ];
}

export function lamp(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const shade = Math.min(0.28, h * 0.4);
  return [
    cylinder(PALETTE.woodWarm, [0, 0.02, 0], [w * 0.38, w * 0.46, 0.04]),
    cylinder(PALETTE.woodWarm, [0, h / 2, 0], [0.018, 0.018, h]),
    cylinder(PROPS.lampShade, [0, h - shade / 2, 0], [w * 0.44, w * 0.56, shade], {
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
