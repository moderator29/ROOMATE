/**
 * The props the upright camera stands beside, built properly.
 *
 * On a phone held upright the camera sits close behind the raccoon, so a
 * stool, a coat stand or a basin fills a third of the screen. Each of these
 * was two or three recoloured primitives. Here they are built the way the
 * thing is made: turned on a lathe where it is turned, bent where it is
 * bent, eased on its edges where it is moulded. They stay merged into the
 * room's painted meshes, so they cost triangles and no draw call
 * (`builtCost.test.ts` holds the flat to a ceiling).
 *
 * The object's box in the content is still the truth: every piece fits its
 * width, depth and height, and anything sat on keeps its top where it was.
 */

import { KIT_COLOURS, PALETTE, PROPS, REST, type InteriorObjectDef } from '@roomate/content';
import { ball, box, cylinder, disc, lathe, soft, tube, type Part, type Vec3 } from '../shapes.tsx';

/** Polished: porcelain and chrome hold a highlight. */
const GLOSS = { surface: 'gloss' } as const;
const CHROME = KIT_COLOURS.chrome;

/** Four points round a square of half-side `r` at height `y`, corners on the diagonals. */
function corners(r: number, y: number): Vec3[] {
  return [
    [r, y, r],
    [-r, y, r],
    [-r, y, -r],
    [r, y, -r],
  ];
}

/** Four straight legs, splayed from `top` in under the seat out to `foot` on the floor. */
function splayedLegs(
  colour: string,
  top: number,
  foot: number,
  height: number,
  radius: number,
): Part[] {
  return corners(1, 0).map(([sx, , sz]) =>
    tube(
      colour,
      [0, 0, 0],
      [
        [sx * top, height, sz * top],
        [sx * foot, radius * 0.6, sz * foot],
      ],
      radius,
      { sides: 6 },
    ),
  );
}

/** Four straight rails tying the legs at height `y`, corner to corner at half-side `r`. */
function rails(colour: string, r: number, y: number, radius: number): Part[] {
  const at = corners(r, y);
  return at.map((from, i) =>
    tube(colour, [0, 0, 0], [from, at[(i + 1) % at.length] ?? from], radius, { sides: 5 }),
  );
}

/**
 * A hall coat stand: a weighted foot, a turned post with a collar, four
 * bentwood hooks and four pegs under them, a pleated coat with its collar and sleeves, a scarf and a
 * canvas tote, because a stand with nothing on it is a post.
 */
export function coatStand(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const wood = PALETTE.woodWarm;
  const reach = w * 0.4;
  const parts: Part[] = [
    lathe(
      PROPS.charcoal,
      [0, 0, 0],
      [
        [w * 0.4, 0],
        [w * 0.42, 0.01],
        [w * 0.42, 0.02],
        [w * 0.36, 0.034],
        [0.06, 0.046],
        [0.036, 0.075],
        [0, 0.075],
      ],
    ),
    lathe(
      wood,
      [0, 0, 0],
      [
        [0.03, 0.07],
        [0.023, 0.14],
        [0.021, h * 0.4],
        [0.031, h * 0.41],
        [0.031, h * 0.43],
        [0.02, h * 0.44],
        [0.018, h - 0.23],
        [0.028, h - 0.22],
        [0.028, h - 0.18],
        [0.017, h - 0.17],
        [0.015, h - 0.06],
        [0.03, h - 0.04],
        [0.035, h - 0.018],
        [0.026, h - 0.002],
        [0, h],
      ],
      { sides: 9 },
    ),
  ];
  for (let i = 0; i < 4; i += 1) {
    const bearing = (i * Math.PI) / 2 + Math.PI / 4;
    const sx = Math.sin(bearing);
    const sz = Math.cos(bearing);
    parts.push(
      tube(
        wood,
        [0, 0, 0],
        [
          [sx * 0.012, h - 0.22, sz * 0.012],
          [sx * reach * 0.55, h - 0.2, sz * reach * 0.55],
          [sx * reach * 0.92, h - 0.13, sz * reach * 0.92],
          [sx * reach, h - 0.045, sz * reach],
        ],
        0.012,
        { sides: 5 },
      ),
      ball(wood, [sx * reach, h - 0.04, sz * reach], 0.02),
    );
    /* The pegs sit between the hooks, lower, for a bag or a scarf. */
    const low = bearing + Math.PI / 4;
    parts.push(
      tube(
        wood,
        [0, 0, 0],
        [
          [Math.sin(low) * 0.012, h * 0.42, Math.cos(low) * 0.012],
          [Math.sin(low) * 0.1, h * 0.43, Math.cos(low) * 0.1],
          [Math.sin(low) * 0.13, h * 0.46, Math.cos(low) * 0.13],
        ],
        0.009,
        { sides: 6 },
      ),
    );
  }
  /* A coat on the front-left hook: a pleated body that falls from the
     shoulders, a turned-down collar, a sleeve at each side. */
  const coatBearing = Math.PI / 4 + Math.PI / 2;
  const cx = Math.sin(coatBearing) * reach * 0.9;
  const cz = Math.cos(coatBearing) * reach * 0.9;
  const drop = h * 0.5;
  const coatY = h - 0.1 - drop;
  const ax = Math.cos(coatBearing);
  const az = -Math.sin(coatBearing);
  parts.push(
    lathe(
      PROPS.linenDeep,
      [cx, coatY, cz],
      [
        [0.2, 0],
        [0.185, drop * 0.3],
        [0.165, drop * 0.62],
        [0.17, drop * 0.84],
        [0.15, drop * 0.9],
        [0.055, drop * 0.96],
        [0.045, drop],
      ],
      { sides: 18, folds: [9, 0.1], scale: [1, 1, 0.34], turn: [0, coatBearing, 0] },
    ),
    lathe(
      PROPS.linenBlue,
      [cx, coatY + drop * 0.92, cz],
      [
        [0.06, 0],
        [0.1, 0.01],
        [0.08, 0.055],
        [0.045, 0.07],
      ],
      { sides: 9, scale: [1, 1, 0.42], turn: [0, coatBearing, 0] },
    ),
    ...[-1, 1].map((side) =>
      lathe(
        PROPS.linenDeep,
        [cx + ax * side * 0.175, coatY + drop * 0.24, cz + az * side * 0.175],
        [
          [0.042, 0],
          [0.05, drop * 0.3],
          [0.058, drop * 0.58],
          [0.03, drop * 0.64],
        ],
        { sides: 8, folds: [4, 0.1], turn: [0, 0, side * 0.07] },
      ),
    ),
    /* A scarf looped over the next hook, its two ends hanging uneven. */
    ...[0, 1].map((end) =>
      soft(
        PROPS.cushion,
        [
          Math.sin(coatBearing + Math.PI / 2) * reach * (0.8 + end * 0.14),
          h - 0.1 - (0.22 + end * 0.09),
          Math.cos(coatBearing + Math.PI / 2) * reach * (0.8 + end * 0.14),
        ],
        [0.1, 0.44 + end * 0.18, 0.022],
        0.01,
        { turn: [0, coatBearing + Math.PI / 2 + end * 0.3, 0.04 - end * 0.1] },
      ),
    ),
  );
  /* The tote on the opposite hook: a canvas bag on two looped handles. */
  const bagBearing = coatBearing + Math.PI;
  const bx = Math.sin(bagBearing) * reach * 0.95;
  const bz = Math.cos(bagBearing) * reach * 0.95;
  const bagTop = h - 0.42;
  parts.push(
    soft(PROPS.linen, [bx, bagTop - 0.15, bz], [0.26, 0.3, 0.07], 0.025, {
      turn: [0, bagBearing, 0],
    }),
    ...[-1, 1].map((side) =>
      tube(
        PROPS.woodPale,
        [bx, 0, bz],
        [
          [Math.cos(bagBearing) * 0.07, bagTop - 0.01, -Math.sin(bagBearing) * 0.07 + side * 0.02],
          [Math.cos(bagBearing) * 0.04, bagTop + 0.2, -Math.sin(bagBearing) * 0.04],
          [0, h - 0.4 + 0.3, 0],
          [-Math.cos(bagBearing) * 0.04, bagTop + 0.2, Math.sin(bagBearing) * 0.04],
          [-Math.cos(bagBearing) * 0.07, bagTop - 0.01, Math.sin(bagBearing) * 0.07 + side * 0.02],
        ],
        0.008,
        { sides: 5 },
      ),
    ),
  );
  return parts;
}

/**
 * A turned oak stool: a dished round seat with an eased edge, four splayed
 * legs let into it and a stretcher ring to tie them. The seat's top is the
 * object's height, as it always was.
 */
export function stool(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const r = w / 2;
  const under = h - 0.045;
  return [
    lathe(
      PROPS.woodPale,
      [0, 0, 0],
      [
        [r * 0.86, under],
        [r * 0.96, under + 0.01],
        [r, under + 0.026],
        [r * 0.97, under + 0.04],
        [r * 0.86, h],
        [r * 0.5, h - 0.004],
        [0, h - 0.006],
      ],
      { sides: 18 },
    ),
    ...splayedLegs(PALETTE.woodWarm, r * 0.5, r * 0.82, under, 0.016),
    ...rails(PALETTE.woodWarm, r * 0.7, h * 0.34, 0.008),
  ];
}

/**
 * A kitchen bar stool: an upholstered round pad on an oak frame, with the
 * footrest rails a raccoon's feet find. The pad's top is the object's height.
 */
export function barStool(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const r = w / 2;
  const pad = h - 0.075;
  return [
    lathe(
      PROPS.cushion,
      [0, 0, 0],
      [
        [r * 0.84, pad],
        [r * 0.95, pad + 0.012],
        [r * 0.97, pad + 0.04],
        [r * 0.9, pad + 0.066],
        [r * 0.6, h - 0.002],
        [0, h],
      ],
      { sides: 18 },
    ),
    /* The piping round the pad, and the timber ring it sits on. */
    lathe(
      PROPS.cushionShade,
      [0, 0, 0],
      [
        [r * 0.94, pad + 0.004],
        [r * 0.985, pad + 0.014],
        [r * 0.94, pad + 0.024],
      ],
    ),
    lathe(
      PALETTE.woodWarm,
      [0, 0, 0],
      [
        [r * 0.8, pad - 0.03],
        [r * 0.86, pad - 0.015],
        [r * 0.82, pad],
      ],
    ),
    ...splayedLegs(PALETTE.woodWarm, r * 0.48, r * 0.74, pad - 0.02, 0.016),
    /* The footrest: four slim dark rails between the legs, where the feet find them. */
    ...rails(PROPS.charcoal, r * 0.65, h * 0.3, 0.007),
  ];
}

/**
 * A pouf: a stitched drum that bulges under its own filling, with piping at
 * the top and bottom seams and a button in the middle of the top.
 */
export function pouf(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const r = w / 2;
  const blue = o.id.includes('blue');
  const body = blue ? PROPS.linenBlue : PROPS.leaf;
  const trim = blue ? PROPS.linen : PROPS.leafDeep;
  return [
    lathe(
      body,
      [0, 0, 0],
      [
        [r * 0.78, 0],
        [r * 0.93, h * 0.06],
        [r, h * 0.3],
        [r, h * 0.62],
        [r * 0.94, h * 0.86],
        [r * 0.8, h * 0.96],
        [r * 0.45, h * 0.995],
        [0, h],
      ],
      { sides: 18 },
    ),
    ...[h * 0.1, h * 0.88].map((y, i) =>
      lathe(
        trim,
        [0, 0, 0],
        [
          [r * (i === 0 ? 0.95 : 0.915), y - 0.008],
          [r * (i === 0 ? 0.975 : 0.94), y],
          [r * (i === 0 ? 0.95 : 0.915), y + 0.008],
        ],
      ),
    ),
    lathe(
      trim,
      [0, h - 0.004, 0],
      [
        [0.028, 0],
        [0.03, 0.006],
        [0.018, 0.012],
        [0, 0.013],
      ],
    ),
  ];
}

/**
 * A close-coupled WC: a pedestal that swells to an oval rim, a seat ring on
 * it, the lid stood up against a cistern with a chrome button. The seat is
 * where the old slab's top was.
 */
export function toilet(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const seat = h * 0.53;
  const rim = Math.min(w * 0.38, 0.19);
  const long = Math.min(1.34, (d * 0.36) / rim);
  const oval: Vec3 = [1, 1, long];
  const centre = d / 2 - rim * long - 0.012;
  const back = -d / 2;
  return [
    lathe(
      PROPS.porcelain,
      [0, 0, centre],
      [
        [rim * 0.78, 0],
        [rim * 0.8, 0.03],
        [rim * 0.64, seat * 0.22],
        [rim * 0.62, seat * 0.5],
        [rim * 0.8, seat * 0.78],
        [rim * 0.98, seat * 0.92],
        [rim, seat - 0.028],
        [rim * 0.9, seat - 0.022],
        [rim * 0.66, seat - 0.05],
        [rim * 0.5, seat * 0.62],
        [0, seat * 0.56],
      ],
      { scale: oval, ...GLOSS },
    ),
    disc(PROPS.water, [0, seat * 0.7, centre], rim * 0.5, { scale: oval }),
    /* The seat: a ring with a soft top, a hair proud of the rim. */
    lathe(
      PROPS.applianceWhite,
      [0, seat - 0.026, centre],
      [
        [rim * 0.62, 0],
        [rim * 1.02, 0],
        [rim * 1.05, 0.012],
        [rim * 1.01, 0.026],
        [rim * 0.66, 0.026],
        [rim * 0.6, 0.012],
        [rim * 0.62, 0],
      ],
      { scale: oval },
    ),
    /* The lid, up, leaning on the cistern. */
    lathe(
      PROPS.applianceWhite,
      [0, seat + rim * long * 0.98, back + 0.215],
      [
        [rim * 1.0, 0],
        [rim * 1.04, 0.009],
        [rim * 0.98, 0.02],
        [0, 0.022],
      ],
      { scale: oval, turn: [-Math.PI / 2 + 0.14, 0, 0] },
    ),
    /* The cistern and its lid, the button on top. */
    soft(
      PROPS.porcelain,
      [0, seat + (h - seat) * 0.5 - 0.02, back + 0.1],
      [w * 0.8, h - seat, 0.18],
      0.03,
      GLOSS,
    ),
    soft(PROPS.porcelain, [0, h - 0.004, back + 0.102], [w * 0.84, 0.036, 0.2], 0.014, GLOSS),
    cylinder(CHROME, [0, h + 0.017, back + 0.1], [0.026, 0.028, 0.012], GLOSS),
    /* The hinge blocks, and the feed pipe down to the wall valve. */
    ...[-1, 1].map((side) =>
      cylinder(
        CHROME,
        [side * rim * 0.5, seat + 0.006, centre - rim * long + 0.03],
        [0.012, 0.012, 0.02],
        {
          turn: [0, 0, Math.PI / 2],
          ...GLOSS,
        },
      ),
    ),
    tube(
      CHROME,
      [0, 0, 0],
      [
        [w * 0.3, seat + 0.02, back + 0.1],
        [w * 0.33, seat * 0.6, back + 0.08],
        [w * 0.33, seat * 0.36, back + 0.03],
        [w * 0.33, seat * 0.34, back + 0.004],
      ],
      0.007,
      GLOSS,
    ),
  ];
}

/**
 * A pedestal basin: a real hollow bowl on a turned pedestal, a deck at the
 * back with a swan-neck tap and its lever, water in the bowl and a bar of
 * soap on the rim.
 */
export function basin(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const r = w / 2;
  const oval: Vec3 = [1, 1, (d * 0.92) / w];
  const tapZ = -d * 0.34;
  return [
    lathe(
      PROPS.porcelain,
      [0, 0, -d * 0.04],
      [
        [r * 0.42, 0],
        [r * 0.44, 0.02],
        [r * 0.33, 0.07],
        [r * 0.27, h * 0.45],
        [r * 0.31, h - 0.2],
        [r * 0.5, h - 0.15],
        [0, h - 0.15],
      ],
      { scale: [1, 1, 0.82], ...GLOSS },
    ),
    lathe(
      PROPS.porcelain,
      [0, 0, 0],
      [
        [0, h - 0.17],
        [r * 0.5, h - 0.168],
        [r * 0.84, h - 0.11],
        [r * 0.98, h - 0.035],
        [r, h - 0.008],
        [r * 0.97, h],
        [r * 0.9, h - 0.004],
        [r * 0.82, h - 0.04],
        [r * 0.62, h - 0.1],
        [r * 0.2, h - 0.118],
        [0, h - 0.12],
      ],
      { scale: oval, ...GLOSS },
    ),
    disc(PROPS.water, [0, h - 0.085, 0.01], r * 0.56, { scale: oval }),
    cylinder(CHROME, [0, h - 0.116, 0.01], [0.022, 0.022, 0.006], GLOSS),
    /* The tap: a foot, a swan neck, a lever. */
    cylinder(CHROME, [0, h + 0.012, tapZ], [0.022, 0.026, 0.028], GLOSS),
    tube(
      CHROME,
      [0, 0, 0],
      [
        [0, h + 0.02, tapZ],
        [0, h + 0.15, tapZ],
        [0, h + 0.2, tapZ + 0.045],
        [0, h + 0.19, tapZ + 0.11],
        [0, h + 0.15, tapZ + 0.135],
      ],
      0.011,
      { sides: 6, ...GLOSS },
    ),
    tube(
      CHROME,
      [0, 0, 0],
      [
        [0.02, h + 0.035, tapZ],
        [0.06, h + 0.05, tapZ + 0.01],
        [0.085, h + 0.075, tapZ + 0.012],
      ],
      0.007,
      GLOSS,
    ),
    soft(PROPS.linenBlue, [-r * 0.62, h + 0.012, -d * 0.2], [0.075, 0.024, 0.05], 0.01, {
      turn: [0, 0.5, 0],
    }),
  ];
}

/**
 * A writing desk: an oak top with an eased edge on a drawer pedestal one
 * side and two tapered legs the other, a rail across the back and chrome
 * pulls on the drawers.
 */
export function desk(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const top = 0.036;
  const under = h - top;
  const ped = Math.min(0.36, w * 0.32);
  const pedX = -w / 2 + ped / 2 + 0.03;
  const lift = 0.09;
  const carcass = under - lift - 0.012;
  const drawer = (carcass - 0.02) / 3;
  return [
    soft(PROPS.woodPale, [0, h - top / 2, 0], [w, top, d], 0.01),
    /* The apron under the top, set back so the top reads as laid on a frame. */
    box(
      PALETTE.woodWarm,
      [ped / 2 + 0.015, under - 0.035, -d / 2 + 0.05],
      [w - ped - 0.1, 0.07, 0.02],
    ),
    box(PALETTE.woodWarm, [w / 2 - 0.06, under - 0.03, 0], [0.02, 0.06, d - 0.14]),
    soft(PALETTE.woodWarm, [pedX, lift + carcass / 2, 0], [ped, carcass, d - 0.07], 0.008),
    ...[0, 1, 2].flatMap((i) => {
      const y = lift + 0.012 + drawer * (i + 0.5);
      return [
        soft(PROPS.woodPale, [pedX, y, d / 2 - 0.03], [ped - 0.03, drawer - 0.012, 0.018], 0.005),
        tube(
          CHROME,
          [pedX, y + drawer * 0.16, d / 2 - 0.02],
          [
            [-0.045, 0, 0],
            [-0.04, 0, 0.018],
            [0.04, 0, 0.018],
            [0.045, 0, 0],
          ],
          0.004,
          { sides: 5, ...GLOSS },
        ),
      ];
    }),
    ...[-1, 1].map((side) =>
      cylinder(
        PALETTE.woodWarm,
        [pedX + side * (ped / 2 - 0.035), lift / 2, 0],
        [0.018, 0.013, lift],
      ),
    ),
    ...[-1, 1].map((side) =>
      cylinder(
        PALETTE.woodWarm,
        [w / 2 - 0.06, under / 2, side * (d / 2 - 0.06)],
        [0.024, 0.015, under],
      ),
    ),
  ];
}

/** A mug with a wall, a hollow, coffee in it and a handle to hold it by. */
export function mug(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const r = w * 0.4;
  return [
    lathe(
      PROPS.applianceWhite,
      [0, 0, 0],
      [
        [r * 0.8, 0],
        [r * 0.92, h * 0.08],
        [r, h * 0.5],
        [r, h],
        [r * 0.9, h],
        [r * 0.88, h * 0.5],
        [r * 0.78, h * 0.16],
        [0, h * 0.14],
      ],
      { sides: 10 },
    ),
    disc(PALETTE.woodWarm, [0, h * 0.82, 0], r * 0.89),
    tube(
      PROPS.applianceWhite,
      [0, 0, 0],
      [
        [r * 0.96, h * 0.8, 0],
        [r * 1.45, h * 0.76, 0],
        [r * 1.58, h * 0.5, 0],
        [r * 1.4, h * 0.26, 0],
        [r * 0.94, h * 0.22, 0],
      ],
      Math.max(0.006, w * 0.07),
      { sides: 6 },
    ),
  ];
}

/** A bottle: a body, a shoulder, a neck, a paper label and a cap. */
export function bottle(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const r = w * 0.36;
  return [
    lathe(
      PROPS.leafDeep,
      [0, 0, 0],
      [
        [r * 0.9, 0],
        [r, h * 0.03],
        [r, h * 0.56],
        [r * 0.86, h * 0.66],
        [r * 0.42, h * 0.76],
        [r * 0.36, h * 0.9],
        [r * 0.42, h * 0.91],
        [r * 0.42, h * 0.93],
        [0, h * 0.93],
      ],
      { sides: 9 },
    ),
    lathe(
      PROPS.paper,
      [0, 0, 0],
      [
        [r * 1.015, h * 0.2],
        [r * 1.02, h * 0.21],
        [r * 1.02, h * 0.47],
        [r * 1.015, h * 0.48],
      ],
      { sides: 9 },
    ),
    lathe(
      PROPS.charcoal,
      [0, 0, 0],
      [
        [r * 0.46, h * 0.9],
        [r * 0.46, h * 0.985],
        [r * 0.4, h],
        [0, h],
      ],
      { sides: 9 },
    ),
  ];
}

/**
 * The names of a bed's made duvet, so whoever puts a sleeper under a cover
 * can turn the made one back first (`scene/duvet.ts` draws the sleeper's).
 * A single bed has one; a double has a half each side of its centre line,
 * so one sleeper's half can go while the other stays made.
 */
export const BED_NODE = {
  duvet: 'duvet',
  duvetLeft: 'duvet-left',
  duvetRight: 'duvet-right',
} as const;

/** Wider than this, a bed sleeps two and its duvet is in two halves. */
const DOUBLE_FROM = 1.25;
/** How far the made duvet reaches up the bed from its foot, as a share of the mattress. */
const DUVET_REACH = 0.66;
const DUVET_THICK = 0.11;
const PILLOW = { width: 0.62, depth: 0.38, height: 0.12 } as const;

/** A cushion's crown: half an ellipse, turned, to be stretched over a pillow's case. */
const CROWN: readonly (readonly [number, number])[] = [
  [0.5, 0],
  [0.46, 0.2],
  [0.36, 0.36],
  [0.2, 0.46],
  [0, 0.5],
];

/**
 * A pillow lying at `at` (the middle of its underside), `high` at its crown:
 * a case with eased edges and a flange, plumped by a soft crown. Turned, it
 * stands against a headboard.
 */
function pillow(colour: string, at: Vec3, width: number, high: number, turn?: Vec3): Part[] {
  const lean = turn === undefined ? {} : { turn };
  const [x, y, z] = at;
  return [
    soft(colour, [x, y + high * 0.3, z], [width, high * 0.6, PILLOW.depth], high * 0.3, {
      ...lean,
      smooth: true,
    }),
    lathe(colour, [x, y + high * 0.42, z], CROWN, {
      sides: 14,
      scale: [width * 0.94, high * 1.16, PILLOW.depth * 0.94],
      ...lean,
    }),
  ];
}

/** The duvet names a bed of this width carries. */
export function bedDuvetNodes(width: number): readonly string[] {
  return width > DOUBLE_FROM ? [BED_NODE.duvetLeft, BED_NODE.duvetRight] : [BED_NODE.duvet];
}

/**
 * A bed: an oak platform on tapered legs, an upholstered headboard, a
 * mattress with a fitted sheet, plump pillows at the head, and a made duvet
 * turned back at the chest with a throw across its foot.
 *
 * The contract's numbers are read, never restated: the mattress top is the
 * rest anchor's `surfaceY` and each pillow is centred on a rest anchor. The
 * duvet is a node of its own (`BED_NODE`), in the palette's linen and white,
 * a shade off the sleeper's cover (`REST.cover`), so the made bed and the
 * slept-in one read as the same bedding.
 */
export function bed(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const top = o.restAt?.[0]?.surfaceY ?? h * 0.93;
  const mattress = 0.2;
  const deck = top - mattress;
  const head = -d / 2;
  const length = d - 0.12;
  /* The house palette, or the interior kit's on a kit bed: one bedding, two finishes. */
  const kit = o.look === 'modern';
  const wood = kit ? KIT_COLOURS.oak : PROPS.woodPale;
  const legWood = kit ? KIT_COLOURS.timber : PALETTE.woodWarm;
  const shadowLine = kit ? KIT_COLOURS.joinery : PROPS.charcoal;
  const upholstery = kit ? KIT_COLOURS.sill : PROPS.rugStripe;
  const cloth = kit ? KIT_COLOURS.cream : PROPS.linen;
  const white = kit ? KIT_COLOURS.appliance : PROPS.applianceWhite;
  const stitch = kit ? KIT_COLOURS.sill : PROPS.applianceShade;
  const throwCloth = kit ? KIT_COLOURS.timber : PROPS.linenBlue;
  /* Where each head lies, in the bed's own frame: the rest anchors, turned back by the bed's rotation. */
  const turn = (o.rotation * Math.PI) / 180;
  const heads = (o.restAt ?? []).map((rest): readonly [number, number, number] => {
    const dx = rest.x - o.x;
    const dz = rest.z - o.z;
    return [
      dx * Math.cos(turn) - dz * Math.sin(turn),
      dx * Math.sin(turn) + dz * Math.cos(turn),
      rest.pillowM ?? PILLOW.height,
    ];
  });
  /* One pillow under each head, as high as the contract says it stands (`RestAnchor.pillowM`). */
  const pillows = heads.length > 0 ? heads : [[0, head + 0.36, PILLOW.height] as const];
  const pillowWidth = Math.min(PILLOW.width, w / pillows.length - 0.16);
  const duvetLength = length * DUVET_REACH;
  const duvetZ = d / 2 - 0.04 - duvetLength / 2;
  const halves = bedDuvetNodes(w);

  /* The headboard: a padded board of panels, each a cushion standing proud of its backing. */
  const boardHeight = 0.86;
  const boardBase = deck - 0.02;
  const columns = Math.max(2, Math.round(w / 0.42));
  const rows = 2;
  const panelW = (w - 0.04) / columns;
  const panelH = (boardHeight - 0.04) / rows;
  const headboard: Part[] = [
    soft(upholstery, [0, boardBase + boardHeight / 2, head + 0.035], [w, boardHeight, 0.07], 0.02),
  ];
  for (let column = 0; column < columns; column += 1) {
    for (let row = 0; row < rows; row += 1) {
      headboard.push(
        soft(
          upholstery,
          [
            -w / 2 + 0.02 + panelW * (column + 0.5),
            boardBase + 0.02 + panelH * (row + 0.5),
            head + 0.075,
          ],
          [panelW - 0.012, panelH - 0.012, 0.045],
          0.02,
        ),
      );
    }
  }

  const parts: Part[] = [
    /* The frame: an oak rail round the mattress on a dark recessed plinth, on splayed tapered legs. */
    soft(wood, [0, deck - 0.05, 0.02], [w + 0.03, 0.13, d - 0.02], 0.014),
    box(shadowLine, [0, deck - 0.15, 0.02], [w - 0.1, 0.08, d - 0.16]),
    ...corners(1, 0).map(([sx, , sz]) =>
      tube(
        legWood,
        [0, 0, 0],
        [
          [sx * (w / 2 - 0.1), deck - 0.12, sz * (d / 2 - 0.14)],
          [sx * (w / 2 - 0.05), 0.012, sz * (d / 2 - 0.08)],
        ],
        0.021,
        { sides: 6 },
      ),
    ),
    ...headboard,
    /* The mattress, and the fitted sheet a hair proud of it at the head end. */
    soft(stitch, [0, top - mattress / 2, 0.03], [w - 0.06, mattress, length], 0.045),
    soft(
      white,
      [0, top - 0.018, head + 0.08 + (length * (1 - DUVET_REACH)) / 2],
      [w - 0.07, 0.04, length * (1 - DUVET_REACH) + 0.1],
      0.018,
    ),
    /* A plump pillow under each head, and a second stood against the headboard behind it. */
    ...pillows.flatMap(([x, z, high]) => [
      ...pillow(white, [x, top, Math.max(z, head + 0.16 + PILLOW.depth / 2)], pillowWidth, high),
      ...pillow(stitch, [x, top + 0.2, head + 0.17], pillowWidth * 0.94, 0.13, [
        Math.PI / 2 - 0.24,
        0,
        0,
      ]),
    ]),
  ];
  /* The made duvet: one piece on a single, a half each side of the centre line on a double. */
  halves.forEach((node, i) => {
    const half = halves.length === 1 ? w + 0.06 : w / 2 + 0.03;
    const x = halves.length === 1 ? 0 : (i === 0 ? -1 : 1) * (half / 2);
    const named = { node, pivot: [x, top, duvetZ] as Vec3 };
    const surface = top + DUVET_THICK - 0.01;
    parts.push(
      /* The body of it, thick, falling a little over the sides and the foot. */
      soft(
        cloth,
        [x, top + DUVET_THICK / 2 - 0.01, duvetZ + 0.02],
        [half, DUVET_THICK, duvetLength + 0.08],
        0.04,
        named,
      ),
      /* Quilting: soft channels down its length, a shade deeper, standing a hair proud. */
      ...[-1, 0, 1].map((line) =>
        soft(
          stitch,
          [x + line * half * 0.25, surface + 0.004, duvetZ - 0.08],
          [half * 0.2, 0.016, duvetLength - 0.34],
          0.008,
          named,
        ),
      ),
      /* The sheet turned back over its top edge: a fat roll, then the flat of the turn-down. */
      soft(
        white,
        [x, surface + 0.012, duvetZ - duvetLength / 2 + 0.03],
        [half - 0.004, 0.06, 0.09],
        0.028,
        { ...named, smooth: true },
      ),
      soft(
        white,
        [x, surface + 0.004, duvetZ - duvetLength / 2 + 0.07 + REST.cover.fold.depth],
        [half - 0.006, 0.02, REST.cover.fold.depth * 2],
        0.009,
        named,
      ),
      /* A folded throw across the foot, in the flat's blue: it goes with the duvet. */
      soft(throwCloth, [x, surface + 0.018, d / 2 - 0.3], [half + 0.012, 0.045, 0.36], 0.02, named),
    );
  });
  return parts;
}
