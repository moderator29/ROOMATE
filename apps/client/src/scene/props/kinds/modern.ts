/**
 * The interior kit's modern furniture: the builds an object gets with a
 * `look` (`ObjectDef.look`).
 *
 * The interior references set the level: pale oak, black handleless
 * joinery, cream textiles with a deeper fold, a pale stone worktop and
 * brushed chrome. Every piece keeps its kind, so it keeps its verbs, its
 * anchors and the nodes other systems animate (the fridge door, the TV
 * screen): a modern sofa is still sat on and a modern bed still slept in.
 *
 * Everything paints in `KIT_COLOURS`, which an interior's material swap
 * recolours (`../swap.ts`).
 */

import { KIT_COLOURS, type InteriorObjectDef } from '@roomate/content';
import { box, cylinder, disc, round, type Part, type Vec3 } from '../shapes.tsx';
import { NODE } from './kitchen.ts';
import { bowl, lidUp, pan, sunkBowl, tap, TOILET_SEAT } from './plumbing.ts';

const C = KIT_COLOURS;

/** The worktop's thickness and the toe-kick under the units. The top is the object's `height`. */
const SLAB = 0.03;
const PLINTH = 0.1;
/** Kitchen doors come in this width, or as near as the run allows. */
const DOOR = 0.6;
/** The dark line between two handleless doors. */
const GAP = 0.004;

/** A slim black leg, set back from the edge so the piece floats. */
const pin = (at: Vec3, height: number): Part =>
  cylinder(C.joinery, [at[0], height / 2, at[2]], [0.014, 0.012, height]);

/** One seat's cushion and the back cushion behind it. */
function seatPair(x: number, width: number, seat: number, depth: number, back: number): Part[] {
  return [
    round(C.cream, [x, seat + 0.07, back / 2 + 0.02], [width - 0.02, 0.14, depth - back - 0.04]),
    round(C.cream, [x, seat + 0.28, -depth / 2 + back / 2 + 0.06], [width - 0.03, 0.4, back]),
  ];
}

/**
 * A low modern sofa: a plinth on slim black legs, slim square arms, a seat
 * cushion and a back cushion per seat (two seats under 1.7 m, three over),
 * and two scatter cushions in the deeper shade.
 */
function straightSofa(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const seat = 0.3;
  const arm = 0.14;
  const seats = w < 1.7 ? 2 : 3;
  const inner = w - arm * 2;
  const each = inner / seats;
  const parts: Part[] = [
    round(C.creamShade, [0, 0.07 + (seat - 0.07) / 2, 0], [w, seat - 0.07, d]),
    round(C.creamShade, [0, 0.42, -d / 2 + 0.09], [w, 0.7, 0.18]),
    ...[-1, 1].map((side) =>
      round(C.creamShade, [side * (w / 2 - arm / 2), 0.33, 0.02], [arm, 0.52, d - 0.04]),
    ),
    ...[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) => pin([sx * (w / 2 - 0.1), 0, sz * (d / 2 - 0.1)], 0.07)),
    ),
  ];
  for (let i = 0; i < seats; i += 1) {
    parts.push(...seatPair(-inner / 2 + each * (i + 0.5), each, seat, d - 0.04, 0.2));
  }
  parts.push(
    round(C.ink, [-inner / 2 + 0.2, seat + 0.36, -d / 2 + 0.32], [0.38, 0.34, 0.12], {
      turn: [-0.25, 0.25, 0],
    }),
    round(C.throw, [inner / 2 - 0.2, seat + 0.34, -d / 2 + 0.32], [0.36, 0.32, 0.12], {
      turn: [-0.25, -0.25, 0],
    }),
  );
  return parts;
}

/**
 * The corner sofa: a run along the back (minus z) the whole width, and a
 * return along the plus-x side reaching to the front. The seat depth is
 * 0.95 m; the return is that wide.
 */
function cornerSofa(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const seat = 0.3;
  const deep = Math.min(0.95, d * 0.6);
  const run = w - deep;
  const ret = d - deep;
  const parts: Part[] = [
    // The plinths of the run and the return.
    round(
      C.creamShade,
      [-deep / 2, 0.07 + (seat - 0.07) / 2, -d / 2 + deep / 2],
      [run, seat - 0.07, deep],
    ),
    round(C.creamShade, [w / 2 - deep / 2, 0.07 + (seat - 0.07) / 2, 0], [deep, seat - 0.07, d]),
    // The backs: along the run, and along the return's outer side.
    round(C.creamShade, [0, 0.42, -d / 2 + 0.09], [w, 0.7, 0.18]),
    round(C.creamShade, [w / 2 - 0.09, 0.42, 0], [0.18, 0.7, d]),
    // The one arm, at the open end of the run, and the return's foot.
    round(C.creamShade, [-w / 2 + 0.07, 0.33, -d / 2 + deep / 2], [0.14, 0.52, deep]),
    round(C.creamShade, [w / 2 - deep / 2, 0.33, d / 2 - 0.07], [deep, 0.52, 0.14]),
  ];
  const seats = Math.max(2, Math.round(run / 0.75));
  const each = (run - 0.14) / seats;
  for (let i = 0; i < seats; i += 1) {
    parts.push(
      ...seatPair(-w / 2 + 0.14 + each * (i + 0.5), each, seat, deep, 0.2).map((p) => ({
        ...p,
        at: [p.at[0], p.at[1], p.at[2] - d / 2 + deep / 2] as Vec3,
      })),
    );
  }
  // The return's long cushion and its back cushions.
  parts.push(
    round(
      C.cream,
      [w / 2 - deep / 2 - 0.08, seat + 0.07, deep / 2 - 0.05],
      [deep - 0.2, 0.14, ret - 0.18],
    ),
    round(C.cream, [w / 2 - 0.26, seat + 0.28, deep / 2 - 0.05], [0.2, 0.4, ret - 0.2]),
    round(C.ink, [w / 2 - deep + 0.25, seat + 0.36, -d / 2 + 0.3], [0.38, 0.34, 0.12], {
      turn: [-0.25, -0.5, 0],
    }),
    round(C.throw, [-w / 2 + 0.4, seat + 0.36, -d / 2 + 0.3], [0.36, 0.32, 0.12], {
      turn: [-0.25, 0.3, 0],
    }),
  );
  for (const [x, z] of [
    [-w / 2 + 0.1, -d / 2 + 0.1],
    [-w / 2 + 0.1, -d / 2 + deep - 0.1],
    [w / 2 - 0.1, -d / 2 + 0.1],
    [w / 2 - 0.1, d / 2 - 0.1],
    [w / 2 - deep + 0.1, d / 2 - 0.1],
  ] as const) {
    parts.push(pin([x, 0, z], 0.07));
  }
  return parts;
}

export function sofa(o: InteriorObjectDef): Part[] {
  return o.look === 'corner' ? cornerSofa(o) : straightSofa(o);
}

/** Handleless doors along a run, a shadow gap between each. */
function doors(width: number, front: number, colour: string, top: number): Part[] {
  const count = Math.max(1, Math.round(width / DOOR));
  const each = width / count;
  const tall = top - SLAB - PLINTH;
  const parts: Part[] = [];
  for (let i = 0; i < count; i += 1) {
    const x = -width / 2 + each * (i + 0.5);
    parts.push(box(colour, [x, PLINTH + tall / 2, front], [each - GAP * 2, tall - 0.004, 0.02]));
  }
  // The recessed grip along the top of the doors, in shadow.
  parts.push(box(C.ink, [0, top - SLAB - 0.03, front - 0.008], [width, 0.025, 0.012]));
  return parts;
}

/** A base unit: carcass, recessed plinth, doors and the stone worktop. */
function baseUnit(o: InteriorObjectDef, worktop = true, hollow = 0): Part[] {
  const { width: w, depth: d, height: top } = o;
  const front = d / 2 - 0.01;
  const body = top - SLAB - PLINTH - hollow;
  return [
    box(C.joinery, [0, PLINTH + body / 2, -0.01], [w, body, d - 0.02]),
    /* Over a hollow it is only two sides: a bowl hangs between them. */
    ...(hollow === 0
      ? []
      : [-1, 1].map((side) =>
          box(
            C.joinery,
            [side * (w / 2 - 0.01), top - SLAB - hollow / 2, -0.01],
            [0.02, hollow, d - 0.02],
          ),
        )),
    box(C.ink, [0, PLINTH / 2, -0.04], [w - 0.02, PLINTH, d - 0.08]),
    ...doors(w, front, C.joinery, top),
    ...(worktop ? [box(C.stone, [0, top - SLAB / 2, 0.01], [w + 0.02, SLAB, d + 0.02])] : []),
  ];
}

/** Oak slats standing side by side across a face `width` wide, at depth `z`. */
function slats(width: number, z: number, top: number): Part[] {
  const count = Math.max(4, Math.round(width / 0.07));
  const pitch = width / count;
  const tall = top - SLAB - 0.02;
  return Array.from({ length: count }, (_, i) =>
    box(C.oak, [-width / 2 + pitch * (i + 0.5), tall / 2 + 0.01, z], [pitch * 0.7, tall, 0.02]),
  );
}

/**
 * A kitchen island: doors on the working side (minus z), a stone top that
 * overhangs the seating side by 0.3 m, and waterfall ends to the floor.
 */
function island(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: top } = o;
  const body = d - 0.3;
  const cz = -d / 2 + body / 2;
  return [
    box(
      C.joinery,
      [0, PLINTH + (top - SLAB - PLINTH) / 2, cz],
      [w - 0.06, top - SLAB - PLINTH, body],
    ),
    box(C.ink, [0, PLINTH / 2, cz], [w - 0.1, PLINTH, body - 0.08]),
    ...doors(w - 0.06, -d / 2 + 0.01, C.joinery, top).map((p) => ({
      ...p,
      turn: [0, Math.PI, 0] as Vec3,
    })),
    // The seating side is oak slats, as in the reference kitchen.
    ...slats(w - 0.12, cz + body / 2 + 0.01, top),
    box(C.stone, [0, top - SLAB / 2, 0], [w, SLAB, d]),
    ...[-1, 1].map((side) =>
      box(C.stone, [side * (w / 2 - SLAB / 2), (top - SLAB) / 2, 0], [SLAB, top - SLAB, d]),
    ),
  ];
}

export function counter(o: InteriorObjectDef): Part[] {
  return o.look === 'island' ? island(o) : baseUnit(o);
}

/**
 * The cooker as a base unit: a black glass induction hob flush in the
 * stone, its four rings, and a built-in oven with a long steel bar.
 */
export function cooker(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: top } = o;
  const front = d / 2;
  const hob = Math.min(0.58, w - 0.04);
  return [
    box(
      C.joinery,
      [0, PLINTH + (top - SLAB - PLINTH) / 2, -0.01],
      [w, top - SLAB - PLINTH, d - 0.02],
    ),
    box(C.ink, [0, PLINTH / 2, -0.04], [w - 0.02, PLINTH, d - 0.08]),
    box(C.stone, [0, top - SLAB / 2, 0.01], [w + 0.02, SLAB, d + 0.02]),
    box(C.joinery, [0, top + 0.003, -0.02], [hob, 0.006, d * 0.8]),
    ...[
      [-hob * 0.24, -d * 0.18, 0.09],
      [hob * 0.24, -d * 0.18, 0.07],
      [-hob * 0.24, d * 0.14, 0.07],
      [hob * 0.24, d * 0.14, 0.09],
    ].map(([x, z, r]) => disc(C.ink, [x ?? 0, top + 0.0075, z ?? 0], r ?? 0.08)),
    // The oven: a black glass door, its window and the bar across the top.
    box(C.ink, [0, PLINTH + 0.33, front - 0.005], [w - 0.04, 0.58, 0.02]),
    box(C.joinery, [0, PLINTH + 0.3, front + 0.006], [w - 0.16, 0.36, 0.004]),
    cylinder(C.chrome, [0, PLINTH + 0.6, front + 0.035], [0.011, 0.011, w - 0.12], {
      turn: [0, 0, Math.PI / 2],
    }),
  ];
}

/** The sink as a base unit: an undermount bowl in the stone and a tall chrome tap. */
export function sink(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: top } = o;
  const wide = Math.min(0.5, w - 0.1);
  return [
    ...baseUnit(o, false, 0.17),
    // The worktop round the bowl, in four pieces so the bowl shows.
    box(C.stone, [0, top - SLAB / 2, -d / 2 + 0.06], [w + 0.02, SLAB, 0.14]),
    box(C.stone, [0, top - SLAB / 2, d / 2 - 0.04], [w + 0.02, SLAB, 0.1]),
    ...[-1, 1].map((side) =>
      box(
        C.stone,
        [side * ((w + wide) / 4 + 0.005), top - SLAB / 2, 0.02],
        [(w - wide) / 2 + 0.01, SLAB, d - 0.22],
      ),
    ),
    ...sunkBowl([C.chrome, C.chrome, C.ink], [wide, 0.18, d - 0.22], [0, top - 0.004, 0.02]),
    // The tap: a high arc and a lever.
    ...tap(C.chrome, [0, top, -d / 2 + 0.07], 0.32, 0.22),
    box(C.chrome, [0.04, top + 0.06, -d / 2 + 0.07], [0.06, 0.012, 0.012]),
  ];
}

/**
 * The tall fridge, built in: a full-height black door on its own hinge
 * (the `door` node the prop animator swings), a slim chrome pull, and the
 * pale inside a player sees when it opens.
 */
export function fridge(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const front = d / 2;
  const door = { node: NODE.fridgeDoor, pivot: [-w / 2, 0, front] as Vec3 };
  return [
    box(C.joinery, [0, h / 2, -0.02], [w, h, d - 0.04]),
    box(C.cream, [0, h / 2, front - 0.06], [w - 0.08, h - 0.12, 0.02]),
    box(C.joinery, [0, h / 2, front - 0.01], [w - GAP * 2, h - 0.01, 0.025], door),
    box(C.chrome, [w / 2 - 0.06, h * 0.55, front + 0.02], [0.018, h * 0.45, 0.02], door),
  ];
}

/**
 * A floating vanity: an oak drawer hung on the wall, a white stone basin on it
 * and a tap out of the stone upstand behind. It belongs against a wall
 * (`wallHung.test.ts` holds every home to that); the upstand is its own, so
 * the tap is never in the air.
 */
export function basin(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const top = 0.86;
  return [
    box(C.oak, [0, top - 0.2, 0], [w, 0.34, d]),
    box(C.ink, [0, top - 0.2, d / 2 + 0.002], [w - 0.04, 0.008, 0.004]),
    ...bowl([C.appliance, C.chrome], w * 0.7, d * 0.8, 0.15, top + 0.12, 0.02),
    box(C.stone, [0, top + 0.15, -d / 2 + 0.01], [w, 0.36, 0.02]),
    cylinder(C.chrome, [0, top + 0.24, -d / 2 + 0.024], [0.026, 0.026, 0.008], {
      turn: [Math.PI / 2, 0, 0],
    }),
    cylinder(C.chrome, [0, top + 0.24, -d / 2 + 0.1], [0.012, 0.012, 0.16], {
      turn: [Math.PI / 2, 0, 0],
    }),
  ];
}

/** A wall-hung WC on a concealed cistern, its flush plate in chrome. */
export function toilet(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const middle = -d / 2 + 0.2 + TOILET_SEAT.depth / 2;
  return [
    box(C.stone, [0, 0.55, -d / 2 + 0.08], [w, 1.1, 0.16]),
    box(C.chrome, [0, 0.95, -d / 2 + 0.165], [0.2, 0.14, 0.008]),
    ...pan([C.appliance, C.appliance, C.water], middle, [
      [0, 0.09],
      [0.4, 0.09],
      [0.72, 0.13],
      [0.88, 0.2],
    ]),
    /* Where it is hung from, and the lid against the panel. */
    box(C.appliance, [0, 0.18, -d / 2 + 0.2], [w * 0.5, 0.17, 0.12]),
    lidUp(C.appliance, [0, TOILET_SEAT.height + 0.004, -d / 2 + 0.2], 0.08),
  ];
}

/** A walk-in shower: a stone tray, one fixed glass screen, a rain head and a mixer. */
function walkIn(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    box(C.stone, [0, 0.02, 0], [w, 0.04, d]),
    box(C.ink, [0, 0.042, 0], [w * 0.5, 0.003, 0.05]),
    box(C.glass, [w / 2 - 0.01, h / 2, d * 0.2], [0.012, h - 0.1, d * 0.6], {
      surface: 'soft',
      opacity: 0.3,
    }),
    box(C.joinery, [w / 2 - 0.01, h - 0.05, d * 0.2], [0.02, 0.02, d * 0.6]),
    cylinder(C.chrome, [0, h - 0.18, -d / 2 + 0.25], [0.14, 0.14, 0.015]),
    cylinder(C.chrome, [0, h - 0.17, -d / 2 + 0.12], [0.01, 0.01, 0.26], {
      turn: [Math.PI / 2, 0, 0],
    }),
    box(C.chrome, [0, 1.05, -d / 2 + 0.01], [0.16, 0.16, 0.02]),
  ];
}

/** A built-in bath, panelled in stone, a deck-mounted mixer at one end. */
function bath(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const top = 0.56;
  return [
    box(C.stone, [0, top / 2, 0], [w, top, d]),
    round(C.appliance, [0, top - 0.04, 0], [w - 0.16, 0.08, d - 0.16]),
    box(C.water, [0, top - 0.02, 0], [w - 0.3, 0.005, d - 0.3], { surface: 'soft', opacity: 0.6 }),
    cylinder(C.chrome, [-w / 2 + 0.06, top + 0.1, 0], [0.012, 0.012, 0.2]),
    cylinder(C.chrome, [-w / 2 + 0.12, top + 0.19, 0], [0.01, 0.01, 0.12], {
      turn: [0, 0, Math.PI / 2],
    }),
  ];
}

export function shower(o: InteriorObjectDef): Part[] {
  return o.look === 'bath' ? bath(o) : walkIn(o);
}

/** A heated towel rail: two chrome uprights and five bars, a towel over one. */
export function towelRail(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const bars = 5;
  const parts: Part[] = [-1, 1].map((side) =>
    cylinder(C.chrome, [side * (w / 2 - 0.015), h / 2, 0], [0.013, 0.013, h]),
  );
  for (let i = 0; i < bars; i += 1) {
    parts.push(
      cylinder(C.chrome, [0, h * 0.12 + (i * h * 0.8) / (bars - 1), 0], [0.009, 0.009, w], {
        turn: [0, 0, Math.PI / 2],
      }),
    );
  }
  parts.push(
    round(C.towel, [0, h * 0.62, 0.03], [w * 0.8, h * 0.4, 0.02]),
    round(C.towel, [0, h * 0.7, -0.03], [w * 0.8, h * 0.24, 0.02]),
  );
  return parts;
}

/**
 * A modern bed: a low oak base, a tall upholstered headboard, the mattress,
 * a duvet turned down at the top with its sheet showing, two pairs of
 * pillows and a throw across the foot. The duvet's top sits where the house
 * bed's quilt does, so a `restAt` written for one fits the other.
 */
export function bed(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const base = h * 0.4;
  const mattress = h * 0.55 + 0.15;
  const duvet = mattress + 0.08;
  return [
    box(C.oak, [0, base / 2 + 0.04, 0.03], [w + 0.06, base, d - 0.04]),
    box(C.joinery, [0, 0.02, 0.03], [w - 0.1, 0.04, d - 0.2]),
    round(C.creamShade, [0, 0.55, -d / 2 + 0.05], [w + 0.2, 1.1, 0.1]),
    round(
      C.cream,
      [0, base + (mattress - base) / 2 + 0.04, 0.04],
      [w - 0.04, mattress - base, d - 0.12],
    ),
    // The duvet over the lower two thirds, and its turned-down fold.
    round(C.cream, [0, duvet - 0.04, d * 0.1], [w + 0.02, 0.08, d * 0.78]),
    round(C.towel, [0, duvet - 0.01, -d * 0.27], [w + 0.02, 0.05, 0.16]),
    // Pillows: a pair against the headboard and a smaller pair before them.
    ...[-1, 1].flatMap((side) => [
      round(C.towel, [side * w * 0.23, mattress + 0.14, -d / 2 + 0.2], [w * 0.42, 0.24, 0.12], {
        turn: [-0.35, 0, 0],
      }),
      round(C.creamShade, [side * w * 0.2, mattress + 0.1, -d / 2 + 0.33], [w * 0.36, 0.17, 0.1], {
        turn: [-0.3, 0, 0],
      }),
    ]),
    // The throw across the foot, falling over the end.
    round(C.throw, [0, duvet + 0.005, d / 2 - 0.28], [w + 0.04, 0.025, 0.42]),
    round(C.throw, [0, duvet - 0.13, d / 2 - 0.05], [w + 0.04, 0.26, 0.025]),
  ];
}
