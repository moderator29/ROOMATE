/**
 * The interior kit's home pieces: the textiles, the small things on a
 * surface and the architecture a duplex, a villa or a penthouse needs that a
 * flat does not.
 *
 * Every piece paints in `KIT_COLOURS`, which is the palette an interior's
 * material swap recolours (`../swap.ts`): the same curtain is linen in one
 * home and velvet in the next without a second builder.
 */

import { KIT_COLOURS, type InteriorObjectDef } from '@roomate/content';
import { box, cylinder, disc, lightPool, round, type Part } from '../shapes.tsx';

const C = KIT_COLOURS;

/** How far apart a curtain's folds hang. */
const FOLD = 0.11;
/** How much of a window each drawn-back curtain covers. */
const STACK = 0.24;

/**
 * Window curtains on a ceiling track, drawn back to either side. `width` is
 * the track's length, `height` the drop from the track to just off the
 * floor, `depth` how far the track stands off the wall.
 */
export function curtains(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const stack = Math.min(STACK * w + 0.12, w / 2);
  const folds = Math.max(3, Math.round(stack / FOLD));
  const parts: Part[] = [
    box(C.metal, [0, h + 0.015, 0], [w + 0.08, 0.03, Math.max(0.04, d * 0.4)]),
  ];
  for (const side of [-1, 1]) {
    const inner = side * (w / 2 - stack);
    for (let i = 0; i < folds; i += 1) {
      const x = inner + side * (i + 0.5) * (stack / folds);
      // Alternate folds stand forward and back, which is what a gathered
      // curtain looks like from the room.
      const z = i % 2 === 0 ? 0.015 : -0.015;
      parts.push(cylinder(C.curtain, [x, h / 2, z], [FOLD * 0.42, FOLD * 0.5, h]));
    }
  }
  return parts;
}

/**
 * A cable lying where it was left: three short runs with two kinks and a
 * plug at the end. `width` is how far it reaches end to end.
 */
export function cable(o: InteriorObjectDef): Part[] {
  const w = o.width;
  const t = 0.008;
  const third = w / 3;
  return [
    box(C.cable, [-third, t / 2, 0], [third, t, t]),
    box(C.cable, [0, t / 2, 0.03], [third * 1.03, t, t], { turn: [0, 0.32, 0] }),
    box(C.cable, [third, t / 2, 0.01], [third, t, t], { turn: [0, -0.2, 0] }),
    box(C.cable, [w / 2, 0.012, 0.01], [0.04, 0.024, 0.022]),
  ];
}

/** A phone charger: the plug's body, its lead coiled once, the phone on it. */
export function charger(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  return [
    round(C.appliance, [-w * 0.32, 0.018, -d * 0.25], [0.045, 0.036, 0.045]),
    cylinder(C.cable, [0, 0.003, 0], [w * 0.22, w * 0.22, 0.006]),
    cylinder(C.appliance, [0, 0.0035, 0], [w * 0.2, w * 0.2, 0.007]),
    round(C.cable, [w * 0.22, 0.006, d * 0.1], [0.075, 0.009, 0.15]),
  ];
}

/**
 * A towel. Up off the floor it hangs over a rail, both halves showing;
 * on a surface it is folded in a stack of `height`.
 */
export function towel(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  if ((o.elevation ?? 0) > 0.4) {
    return [
      round(C.towel, [0, -h / 2, d * 0.22], [w, h, 0.02]),
      round(C.towel, [0, -h * 0.38, -d * 0.22], [w * 0.98, h * 0.76, 0.02]),
      box(C.towel, [0, 0, 0], [w, 0.03, d * 0.5]),
    ];
  }
  const layers = Math.max(1, Math.round(h / 0.05));
  const layer = h / layers;
  return Array.from({ length: layers }, (_, i) =>
    round(C.towel, [0, layer * (i + 0.5), 0], [w * (1 - i * 0.03), layer * 0.92, d]),
  );
}

/**
 * A throw over the arm or the end of something: a fold across the top and
 * a fall down the front, with a darker band at the hem. `height` is how far
 * it falls.
 */
export function throwBlanket(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(C.throw, [0, h, 0], [w, 0.03, d]),
    round(C.throw, [0, h / 2, d / 2], [w * 0.98, h, 0.025]),
    box(C.cable, [0, 0.05, d / 2 + 0.013], [w * 0.96, 0.02, 0.004], {
      opacity: 0.35,
      surface: 'soft',
    }),
  ];
}

/**
 * A modern floor lamp: a heavy black disc, a slim stem and a linen drum
 * shade lit from inside, with its pool on the floor.
 */
export function floorLamp(o: InteriorObjectDef): Part[] {
  const h = o.height;
  const r = Math.min(o.width, o.depth) / 2;
  const shade = Math.min(0.34, h * 0.22);
  return [
    cylinder(C.metal, [0, 0.012, 0], [r * 0.7, r * 0.75, 0.024]),
    cylinder(C.metal, [0, (h - shade) / 2, 0], [0.012, 0.012, h - shade]),
    cylinder(C.curtain, [0, h - shade / 2, 0], [r, r, shade], { surface: 'glow', opacity: 0.92 }),
    disc(C.bulb, [0, h - shade + 0.004, 0], r * 0.85, { surface: 'glow', turn: [Math.PI, 0, 0] }),
    ...lightPool(C.bulb, [0, 0.013, 0], 1.3),
  ];
}

/** A tread's rise and how deep one is. */
const RISE = 0.18;

/**
 * A floating stair: oak treads cantilevered from the wall on the object's
 * minus-x side, a black stringer up that wall, and a glass balustrade on
 * the open side. It climbs towards plus z: `depth` is the going, `height`
 * the rise to the floor above.
 */
export function floatingStair(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const treads = Math.max(2, Math.round(h / RISE));
  const rise = h / treads;
  const going = d / treads;
  const parts: Part[] = [];
  for (let i = 0; i < treads; i += 1) {
    parts.push(
      box(
        C.timber,
        [0, rise * (i + 1) - 0.025, -d / 2 + going * (i + 0.5)],
        [w, 0.05, going * 0.96],
      ),
    );
  }
  // The stringer along the wall, climbing with the flight.
  const slope = Math.atan2(h, d);
  const length = Math.hypot(h, d);
  parts.push(
    box(C.frame, [-w / 2 + 0.02, h / 2, 0], [0.04, 0.22, length], { turn: [-slope, 0, 0] }),
    // Glass on the open side, as tall as a rail, on its black shoe.
    box(C.glass, [w / 2 - 0.01, h / 2 + 0.5, 0], [0.012, 1, length], {
      turn: [-slope, 0, 0],
      surface: 'soft',
      opacity: 0.3,
    }),
    box(C.frame, [w / 2 - 0.01, h / 2 + 1.0, 0], [0.03, 0.03, length], { turn: [-slope, 0, 0] }),
  );
  return parts;
}

/**
 * A pool set into the floor: the water's surface, the tiled band under the
 * waterline and the stone coping round the edge. `width` and `depth` are
 * the water's own size.
 */
export function poolEdge(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const cope = 0.3;
  const t = 0.04;
  return [
    box(C.water, [0, -0.06, 0], [w, 0.01, d], { surface: 'soft', opacity: 0.85 }),
    box(C.water, [0, -0.6, 0], [w, 0.01, d]),
    box(C.coping, [0, t / 2, -(d + cope) / 2], [w + cope * 2, t, cope]),
    box(C.coping, [0, t / 2, (d + cope) / 2], [w + cope * 2, t, cope]),
    box(C.coping, [-(w + cope) / 2, t / 2, 0], [cope, t, d]),
    box(C.coping, [(w + cope) / 2, t / 2, 0], [cope, t, d]),
    // The walls of the pool, seen through the water.
    box(C.applianceShade, [0, -0.3, -d / 2], [w, 0.6, 0.02]),
    box(C.applianceShade, [0, -0.3, d / 2], [w, 0.6, 0.02]),
    box(C.applianceShade, [-w / 2, -0.3, 0], [0.02, 0.6, d]),
    box(C.applianceShade, [w / 2, -0.3, 0], [0.02, 0.6, d]),
  ];
}

/**
 * A frameless glass balustrade: one sheet in a black shoe at the floor,
 * a slim black cap along the top. `width` runs along the edge.
 */
export function glassBalustrade(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    box(C.frame, [0, 0.04, 0], [w, 0.08, 0.07]),
    box(C.glass, [0, h / 2, 0], [w, h - 0.06, 0.015], { surface: 'soft', opacity: 0.3 }),
    box(C.frame, [0, h - 0.015, 0], [w, 0.03, 0.04]),
  ];
}
