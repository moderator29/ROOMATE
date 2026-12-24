/**
 * What the water runs into: the toilet, the basin and the kitchen sink, each
 * a real hollow under a rolled rim with a tap that bends.
 *
 * The toilet's seat is cut for raccoons: 0.30 high, 0.35 deep (docs/DECISIONS.md,
 * "The world is cut for raccoons"). Every shape is made once and shared by the
 * house build and the interior kit's (`modern.ts`).
 */

import type { BufferGeometry } from 'three';
import { PROPS, REST, type InteriorObjectDef } from '@roomate/content';
import { bevelled, type Outline, strand, turned } from '../food/form.ts';
import { box, cylinder, type Part, type Vec3 } from '../shapes.tsx';

/** Steps round a bowl: enough that its rim reads as round from the play camera. */
const AROUND = 20;

export const made = (colour: string, geometry: BufferGeometry, at: Vec3 = [0, 0, 0]): Part => ({
  shape: { form: 'made', geometry },
  colour,
  at,
});

/** An outline of shares, 0 to 1 across, turned and stretched to an oval. */
const oval = (outline: Outline, across: number, deep: number, at: Vec3): BufferGeometry =>
  turned(outline, AROUND)
    .scale(across, 1, deep)
    .translate(...at);

/** Top of the toilet's seat, and how deep it is from the hinge to the front. */
export const TOILET_SEAT = { height: REST.seat.cut.cushionM, depth: 0.35, width: 0.36 } as const;

/**
 * The pan and the seat round it, their middle at `z`. `foot` is the pan's
 * outline up from what carries it: a floor, or nothing for one hung on a wall.
 */
export function pan(
  [porcelain, seat, water]: readonly [string, string, string],
  z: number,
  foot: Outline,
): Part[] {
  const { height, depth, width } = TOILET_SEAT;
  const [across, deep] = [width / 2, depth / 2];
  const rim = height - 0.022;
  return [
    made(
      porcelain,
      oval(
        [
          ...foot,
          [0.93, rim - 0.035],
          [0.98, rim - 0.012],
          [0.96, rim],
          [0.72, rim],
          [0.66, rim - 0.03],
          [0.42, rim - 0.1],
          [0, rim - 0.125],
        ],
        across,
        deep,
        [0, 0, z],
      ),
    ),
    made(
      water,
      oval(
        [
          [0.42, rim - 0.092],
          [0, rim - 0.092],
        ],
        across,
        deep,
        [0, 0, z],
      ),
    ),
    made(
      seat,
      oval(
        [
          [0.62, rim + 0.002],
          [1, rim + 0.002],
          [1.02, rim + 0.012],
          [0.98, height],
          [0.68, height],
          [0.62, rim + 0.012],
          [0.62, rim + 0.002],
        ],
        across,
        deep,
        [0, 0, z],
      ),
    ),
  ];
}

/** The lid, up: an oval leaning back on what is behind it, by its foot. */
export function lidUp(colour: string, foot: Vec3, lean: number): Part {
  const { depth, width } = TOILET_SEAT;
  const shape = oval(
    [
      [0, -0.006],
      [1, -0.004],
      [1, 0.004],
      [0.9, 0.012],
      [0, 0.012],
    ],
    width / 2,
    depth / 2,
    [0, 0, 0],
  )
    .rotateX(Math.PI / 2 - lean)
    .translate(
      foot[0],
      foot[1] + (depth / 2) * Math.cos(lean),
      foot[2] - (depth / 2) * Math.sin(lean),
    );
  return made(colour, shape);
}

export function toilet(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const white = PROPS.porcelain;
  const tank = 0.17;
  const back = -d / 2;
  const { height, depth } = TOILET_SEAT;
  const middle = back + tank + 0.05 + depth / 2;
  const tall = h - height - 0.06;
  return [
    ...pan([white, PROPS.applianceWhite, PROPS.water], middle, [
      [0, 0],
      [0.72, 0],
      [0.74, 0.02],
      [0.6, 0.06],
      [0.56, 0.12],
      [0.74, 0.2],
    ]),
    /* The neck between the pan and the cistern. */
    made(white, bevelled([w * 0.4, 0.27, tank + 0.12], 0.03, [0, 0.135, back + tank / 2 + 0.06])),
    made(
      white,
      bevelled([w * 0.86, tall, tank], 0.03, [0, height - 0.02 + tall / 2, back + tank / 2]),
    ),
    made(
      PROPS.applianceWhite,
      bevelled([w * 0.92, 0.036, tank + 0.026], 0.012, [
        0,
        height - 0.002 + tall,
        back + tank / 2 + 0.004,
      ]),
    ),
    lidUp(PROPS.applianceWhite, [0, height + 0.004, back + tank + 0.045], 0.12),
    ...[-1, 1].map((side) =>
      cylinder(
        PROPS.steel,
        [side * 0.07, height + 0.004, back + tank + 0.05],
        [0.012, 0.012, 0.03],
        {
          turn: [0, 0, Math.PI / 2],
        },
      ),
    ),
    cylinder(PROPS.steel, [0, height + 0.02 + tall, back + tank / 2], [0.03, 0.032, 0.014]),
  ];
}

/** A swan-necked tap standing at `foot`, its spout reaching forwards. */
export function tap(colour: string, foot: Vec3, high: number, reach: number): Part[] {
  const [x, y, z] = foot;
  return [
    cylinder(colour, [x, y + 0.012, z], [0.024, 0.03, 0.024]),
    made(
      colour,
      strand(
        [
          [x, y, z],
          [x, y + high * 0.72, z],
          [x, y + high, z + reach * 0.38],
          [x, y + high * 0.94, z + reach * 0.82],
          [x, y + high * 0.72, z + reach],
        ],
        0.012,
        10,
        7,
      ),
    ),
  ];
}

/** An oval bowl hung under its own rim, whose top is at `top`. */
export function bowl(
  [colour, plughole]: readonly [string, string],
  across: number,
  deep: number,
  tall: number,
  top: number,
  z = 0,
): Part[] {
  return [
    made(
      colour,
      oval(
        [
          [0, top - tall],
          [0.42, top - tall],
          [0.66, top - tall * 0.78],
          [0.92, top - tall * 0.3],
          [0.98, top - 0.018],
          [1, top - 0.006],
          [0.97, top],
          [0.9, top - 0.002],
          [0.84, top - 0.022],
          [0.62, top - tall * 0.62],
          [0.14, top - tall * 0.78],
          [0, top - tall * 0.79],
        ],
        across / 2,
        deep / 2,
        [0, 0, z],
      ),
    ),
    /* The plughole, and what never quite drains. */
    cylinder(plughole, [0, top - tall * 0.775, z], [0.02, 0.02, 0.006]),
  ];
}

/** A pedestal basin: two taps' worth of handles, a neck and a bar of soap. */
export function basin(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const white = PROPS.porcelain;
  const ledge = -d / 2 + 0.07;
  return [
    made(
      white,
      oval(
        [
          [0, 0],
          [1, 0],
          [0.98, 0.025],
          [0.7, 0.07],
          [0.58, h * 0.4],
          [0.72, h - 0.16],
          [0, h - 0.16],
        ],
        w * 0.24,
        d * 0.24,
        [0, 0, -d * 0.12],
      ),
    ),
    ...bowl([white, PROPS.steel], w, d * 0.92, 0.17, h, d * 0.04),
    made(white, bevelled([w * 0.86, 0.05, 0.14], 0.018, [0, h - 0.018, ledge])),
    ...tap(PROPS.steel, [0, h + 0.005, ledge], 0.16, 0.15),
    ...[-1, 1].flatMap((side) => [
      cylinder(PROPS.steel, [side * w * 0.24, h + 0.02, ledge], [0.013, 0.017, 0.032]),
      box(PROPS.steel, [side * w * 0.24, h + 0.04, ledge], [0.05, 0.01, 0.012]),
      box(PROPS.steel, [side * w * 0.24, h + 0.04, ledge], [0.012, 0.01, 0.05]),
    ]),
    made(PROPS.buntingA, bevelled([0.062, 0.022, 0.04], 0.01, [w * 0.37, h + 0.017, ledge + 0.01])),
  ];
}

/** A square bowl let into a worktop: four walls and a floor, open at the top. */
export function sunkBowl(
  [colour, floor, drain]: readonly [string, string, string],
  size: Vec3,
  at: Vec3,
): Part[] {
  const [w, deepDown, d] = size;
  const [x, top, z] = at;
  const wall = 0.012;
  const y = top - deepDown / 2;
  return [
    ...[-1, 1].flatMap((side) => [
      box(colour, [x + side * (w / 2 - wall / 2), y, z], [wall, deepDown, d]),
      box(colour, [x, y, z + side * (d / 2 - wall / 2)], [w - wall * 2, deepDown, wall]),
    ]),
    box(floor, [x, top - deepDown + 0.006, z], [w - wall * 2, 0.012, d - wall * 2]),
    cylinder(drain, [x, top - deepDown + 0.014, z], [0.026, 0.026, 0.006]),
  ];
}

/** The kitchen sink as a whole cabinet: two doors, a worktop, a steel bowl with a rolled edge. */
export function sink(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const slab = 0.045;
  const [across, deep] = [w * 0.72, d * 0.56];
  const z = d * 0.04;
  const top = h - slab / 2;
  const front = d / 2;
  const body = h - slab - 0.08;
  const deepIn = 0.15;
  return [
    box(PROPS.charcoal, [0, 0.04, -0.02], [w * 0.94, 0.08, d - 0.06]),
    /* Its body stops under the bowl; above that it is sides and a back. */
    box(
      PROPS.applianceWhite,
      [0, 0.08 + (body - deepIn) / 2, -0.012],
      [w, body - deepIn, d - 0.024],
    ),
    ...[-1, 1].map((side) =>
      box(
        PROPS.applianceWhite,
        [side * (w / 2 - 0.01), h - slab - deepIn / 2, -0.012],
        [0.02, deepIn, d - 0.024],
      ),
    ),
    box(PROPS.applianceWhite, [0, h - slab - deepIn / 2, -d / 2 + 0.01], [w - 0.04, deepIn, 0.02]),
    ...[-1, 1].flatMap((side) => [
      made(
        PROPS.applianceWhite,
        bevelled([w / 2 - 0.008, body - 0.012, 0.022], 0.007, [
          (side * w) / 4,
          0.08 + body / 2,
          front - 0.011,
        ]),
      ),
      cylinder(
        PROPS.steel,
        [side * 0.035, 0.08 + body * 0.72, front + 0.014],
        [0.006, 0.006, 0.12],
      ),
    ]),
    /* The worktop, in four pieces round the bowl. */
    box(
      PROPS.woodPale,
      [0, top, (-d / 2 + z - deep / 2) / 2 - 0.006],
      [w + 0.03, slab, z - deep / 2 + d / 2 + 0.012],
    ),
    box(
      PROPS.woodPale,
      [0, top, (d / 2 + z + deep / 2) / 2 + 0.006],
      [w + 0.03, slab, d / 2 - z - deep / 2 + 0.012],
    ),
    ...[-1, 1].map((side) =>
      box(
        PROPS.woodPale,
        [side * ((w + across) / 4 + 0.0075), top, z],
        [(w - across) / 2 + 0.015, slab, deep],
      ),
    ),
    ...sunkBowl(
      [PROPS.applianceShade, PROPS.steel, PROPS.charcoal],
      [across, 0.17, deep],
      [0, h + 0.005, z],
    ),
    ...tap(PROPS.steel, [0, h, -d / 2 + 0.07], 0.26, 0.2),
    box(PROPS.steel, [0.055, h + 0.05, -d / 2 + 0.07], [0.07, 0.012, 0.014], { turn: [0, 0, 0.3] }),
    /* The sponge, where it always is. */
    made(
      PROPS.buntingB,
      bevelled([0.075, 0.026, 0.05], 0.007, [w * 0.33, h + 0.013, -d / 2 + 0.08]),
    ),
  ];
}
