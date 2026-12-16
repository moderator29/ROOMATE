/**
 * The fifteen garments on `docs/refs/props/sheet-11-wearables.png`, built.
 *
 * What is matched, in two lines, as `CLAUDE.md` §5 asks:
 *
 * 1. **Form from the sheet.** Chunky, soft, matte, a little wider than it is
 *    deep; a collar, a cuff, a turn-up, a pocket, a button — and no detail
 *    finer than that, because the game camera is three-quarters across a
 *    room and would not show it.
 * 2. **Colour from our palette.** Every hex comes out of
 *    `packages/content/src/palette.ts` through `garments.ts`, so a tee hangs
 *    beside the approved raccoons rather than beside the sheet's own
 *    lighting.
 *
 * **No print on any garment.** Not a word, not a logo, not a graphic. A
 * knitted band, a reflective stripe and a side stripe are shapes.
 *
 * ## Why every garment is one or two meshes
 *
 * A worn thing is drawn once per raccoon per frame, so a tee made of a body,
 * two sleeves, two cuffs, a collar and a hem would be seven draw calls on
 * its own — and ROOMATE's whole street budget is forty. So each cut is built
 * as geometry, merged by colour, and cached: a garment is **one mesh for its
 * main colour and one for its trim**, and a garment whose trim is its own
 * colour is a single mesh. Two garments of the same cut and colour share
 * both, because the cache is keyed on the pair.
 *
 * Geometry is built once per cut, at module scope, and never per raccoon.
 */

import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  Quaternion,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';
import { GARMENT_FIT, type GarmentCut } from '@roomate/content';
import { fuseGeometry } from './mergeParts.ts';
import { vestShell, type ShellSpec } from './vestShell.ts';

type Vec3 = [number, number, number];

/** Segment counts. Low-poly in the flat's own language, and no higher. */
const SEG = { round: 12, dome: 6, ring: 14, tube: 8 } as const;

/** Put a primitive where it belongs, in the garment's own space. */
function at(geometry: BufferGeometry, place: Vec3, turn?: Vec3): BufferGeometry {
  if (turn !== undefined) {
    geometry.rotateX(turn[0]);
    geometry.rotateY(turn[1]);
    geometry.rotateZ(turn[2]);
  }
  geometry.translate(place[0], place[1], place[2]);
  return geometry;
}

/**
 * A curved panel round the trunk: an open slice of an elliptical cylinder,
 * centred on the front (`facing` 0) or the back (`facing` pi). This is what
 * makes a vest read as a vest: it wraps the belly instead of hanging in
 * front of it like a sign.
 */
function wrap(
  halfWidth: number,
  halfDepth: number,
  top: number,
  bottom: number,
  facing: number,
  span: number,
  flare = 1,
): BufferGeometry {
  const shell = new CylinderGeometry(
    1,
    flare,
    top - bottom,
    SEG.ring + 4,
    1,
    true,
    facing - span / 2,
    span,
  );
  shell.scale(halfWidth * K.clearance, 1, halfDepth * K.clearance);
  shell.translate(0, (top + bottom) / 2, 0);
  return shell;
}

/** A chunky slab: the body of almost everything on the sheet. */
function slab(width: number, height: number, depth: number, place: Vec3, turn?: Vec3) {
  return at(new BoxGeometry(width, height, depth), place, turn);
}

/** A sleeve, a leg, a tie, a drawstring: anything round in section. */
function tube(radius: number, length: number, place: Vec3, turn?: Vec3, taper = 1) {
  return at(
    new CylinderGeometry(radius * taper, radius, length, SEG.tube, 1),
    place,
    turn ?? [0, 0, 0],
  );
}

/** Half a ball: a hood, the crown of a hat, a bobble. */
function dome(radius: number, place: Vec3, full = false) {
  return at(
    new SphereGeometry(
      radius,
      SEG.round,
      SEG.dome,
      0,
      Math.PI * 2,
      0,
      full ? Math.PI : Math.PI / 2,
    ),
    place,
  );
}

/** A ring: the scarf round the neck, the rolled brim of a hat. */
function ring(radius: number, thickness: number, place: Vec3, turn?: Vec3) {
  return at(new TorusGeometry(radius, thickness, 6, SEG.ring), place, turn ?? [Math.PI / 2, 0, 0]);
}

/**
 * One garment, as two piles of geometry.
 *
 * `trim` is null when the whole garment is one colour, and the caller then
 * draws one mesh instead of two.
 */
interface CutParts {
  readonly main: readonly BufferGeometry[];
  readonly trim: readonly BufferGeometry[];
}

const B = GARMENT_FIT.body;
const S = GARMENT_FIT.sleeve;
const L = GARMENT_FIT.leg;
const H = GARMENT_FIT.hat;
const SC = GARMENT_FIT.scarf;
const BG = GARMENT_FIT.bag;
const G = GARMENT_FIT.glasses;
const TRIM = GARMENT_FIT.trimDepth;
const K = GARMENT_FIT.kit;

/**
 * The shell every body garment starts from.
 *
 * Round in plan and slightly oval, with the shoulders domed off: a raccoon
 * is a soft barrel, and a square shell left his chest poking out of the
 * front of it while the corners hung in the air. Tapered a little towards
 * the shoulders, which is the line the sheet's own jumpers and coats have.
 */
function torso(halfHeight: number, grow = 0): BufferGeometry[] {
  const rx = B.halfWidth + grow;
  const rz = B.halfDepth + grow;
  const barrel = new CylinderGeometry(rx * 0.9, rx, halfHeight * 2, 12, 1);
  barrel.scale(1, 1, rz / rx);
  const shoulder = new SphereGeometry(rx * 0.9, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  shoulder.scale(1, 0.62, rz / rx);
  shoulder.translate(0, halfHeight, 0);
  return [barrel, shoulder];
}

/**
 * A sleeve either side, hanging from the shoulder.
 *
 * The sheet lays its garments flat with the sleeves straight out, which is
 * how a garment is photographed and not how one is worn. A raccoon's arms
 * hang at its sides, so a sleeve here drops from the shoulder with a little
 * flare — the same silhouette as the sheet's own coats seen from the front.
 */
const LEAN = 0.13;

/** Where a sleeve starts: the top of the shell, not its middle. */
const SHOULDER = B.halfHeight * 0.74;

function sleeveAt(
  side: number,
  shoulderY: number,
  radius: number,
  thickness: number,
  fromTop: number,
): BufferGeometry {
  const reach = B.halfWidth * 0.8 + Math.sin(LEAN) * fromTop;
  return tube(
    radius,
    thickness,
    [side * reach, shoulderY - Math.cos(LEAN) * fromTop, 0],
    [0, 0, side * LEAN],
  );
}

function sleeves(length: number, shoulderY: number, radius: number = S.radius): BufferGeometry[] {
  return [
    sleeveAt(-1, shoulderY, radius, length, length / 2),
    sleeveAt(1, shoulderY, radius, length, length / 2),
  ];
}

/** The turned-back cuff at the end of each sleeve. */
function cuffs(length: number, shoulderY: number, radius: number = S.radius): BufferGeometry[] {
  const drop = length - TRIM / 2;
  return [
    sleeveAt(-1, shoulderY, radius * 1.06, TRIM, drop),
    sleeveAt(1, shoulderY, radius * 1.06, TRIM, drop),
  ];
}

/** A band right round the hem, the way every knit on the sheet finishes. */
function hem(halfHeight: number, grow = 0): BufferGeometry {
  const rx = B.halfWidth + grow + 0.004;
  const rz = B.halfDepth + grow + 0.004;
  const band = new CylinderGeometry(rx, rx, TRIM, 12, 1);
  band.scale(1, 1, rz / rx);
  band.translate(0, -halfHeight + TRIM / 2, 0);
  return band;
}

/**
 * A band right round the body: a knit stripe, a reflective strip, a waist.
 *
 * Sized to the shell's own taper at that height, so it sits a few
 * millimetres proud of the garment instead of poking out of its waist like
 * a shelf.
 */
function band(
  halfHeight: number,
  shellHalfHeight: number,
  grow: number,
  y: number,
): BufferGeometry {
  const taper = 0.95 - (0.05 * y) / shellHalfHeight;
  const rx = (B.halfWidth + grow) * taper;
  const rz = (B.halfDepth + grow) * taper;
  const hoop = new CylinderGeometry(rx, rx, halfHeight * 2, 12, 1);
  hoop.scale(1, 1, rz / rx);
  hoop.translate(0, y, 0);
  return hoop;
}

/**
 * A strap over each shoulder.
 *
 * Half a ring, flattened: it leaves the top of the pack, goes over the
 * shoulder and down the front, and the half of the arc that would be buried
 * in the fur is simply never drawn. A full ring stood up off the shoulders
 * like a pair of ears — see the grid shot from behind.
 */
function straps(): BufferGeometry[] {
  const reach = B.halfDepth * 0.82;
  return [-1, 1].map((side) => {
    const arc = new TorusGeometry(reach, BG.strap * 0.46, 5, 10, Math.PI);
    /* Flattened, so it follows the shoulder instead of hooping over it. */
    arc.scale(1, 0.46, 1);
    arc.rotateY(Math.PI / 2);
    arc.translate(side * BG.halfWidth * 0.66, BG.halfHeight * 0.62, reach * 0.86);
    return arc;
  });
}

/** The rounded top or bottom of a pack: half a ball, squashed to the box. */
function lid(y: number, up = 1): BufferGeometry {
  const cap = new SphereGeometry(BG.halfWidth, SEG.round, SEG.dome, 0, Math.PI * 2, 0, Math.PI / 2);
  cap.scale(1, 0.55 * up, BG.depth / (BG.halfWidth * 2));
  cap.translate(0, y, -BG.depth / 2);
  return cap;
}

/** The band of a crossbody bag, from one shoulder to the opposite hip. */
function sash(): BufferGeometry {
  return ring(
    B.halfWidth * 1.02,
    BG.strap * 0.42,
    [0, BG.halfHeight * 0.2, B.halfDepth],
    [Math.PI / 2, 0, 0.62],
  );
}

/**
 * One handle of a tote: an arc up off the bag, not a hoop.
 *
 * A full ring drew two green circles standing a hand above the shoulder —
 * see the grid shot from behind. Half an arc, leaning towards the raccoon,
 * is what a carried handle looks like.
 */
function handle(x: number): BufferGeometry {
  const arc = new TorusGeometry(BG.halfHeight * 0.58, BG.strap * 0.26, 5, 8, Math.PI);
  arc.scale(1, 0.72, 1);
  arc.rotateY(Math.PI / 2);
  arc.rotateZ(0.12);
  /* The ends meet the top of the bag; higher up they floated off it. */
  arc.translate(x, -BG.halfHeight * 0.02, -BG.depth * 0.25);
  return arc;
}

/** Two rims and the bridge between them: every pair of frames on the sheet. */
function frame(lensRadius: number, thickness: number): BufferGeometry[] {
  return [
    ring(lensRadius, thickness, [-G.halfWidth * 0.52, 0, G.stand], [0, 0, 0]),
    ring(lensRadius, thickness, [G.halfWidth * 0.52, 0, G.stand], [0, 0, 0]),
    slab(G.halfWidth * 0.34, thickness, thickness, [0, 0, G.stand]),
  ];
}

/** An arm down each side of the head, back towards the ear. */
function arms(): BufferGeometry[] {
  return [-1, 1].map((side) =>
    slab(G.rim, G.rim, G.arm, [side * G.halfWidth, 0, G.stand - G.arm * 0.5], [0, side * 0.12, 0]),
  );
}

/** The glass itself, a disc inside the rim. */
function lens(side: number, radius: number): BufferGeometry {
  return tube(
    radius * 0.94,
    G.rim * 0.5,
    [side * G.halfWidth * 0.52, 0, G.stand],
    [Math.PI / 2, 0, 0],
  );
}

/** A leg either side, from the waist down. */
function legs(length: number, radius: number = L.halfWidth): BufferGeometry[] {
  return [
    tube(radius, length, [-L.spread, -length / 2, 0], [0, 0, 0], 0.88),
    tube(radius, length, [L.spread, -length / 2, 0], [0, 0, 0], 0.88),
  ];
}

/** The block of a waistband, which every pair of legs hangs off. */
function waist(): BufferGeometry {
  return slab(L.spread * 2 + L.halfWidth * 2, 0.11, L.halfWidth * 2.1, [0, -0.02, 0]);
}

/** The turn-up at the bottom of each leg. */
function turnUps(length: number, radius: number = L.halfWidth): BufferGeometry[] {
  return [
    tube(radius * 1.1, TRIM * 1.3, [-L.spread, -length + TRIM, 0]),
    tube(radius * 1.1, TRIM * 1.3, [L.spread, -length + TRIM, 0]),
  ];
}

/** A cord from one point to another: a lanyard, a strap seen edge on. */
function cord(from: Vec3, to: Vec3, radius: number): BufferGeometry {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const length = a.distanceTo(b);
  const piece = new CylinderGeometry(radius, radius, length, 6, 1);
  const turn = new Quaternion().setFromUnitVectors(
    new Vector3(0, 1, 0),
    b.clone().sub(a).normalize(),
  );
  piece.applyQuaternion(turn);
  piece.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return piece;
}

/*
 * Work kit is drawn round the trunk in `B` and stretched by the scene to the
 * trunk each raccoon measures: the origin is the middle of the trunk, `+z`
 * is the front of the belly and `-z` the back. The top of a panel is where
 * the trunk stops and the neck begins; the bottom drops past the hips.
 */
const KIT_TOP = B.halfHeight + K.rise;
const KIT_BOTTOM = -B.halfHeight - K.drop;

/** A strap over each shoulder, from the front panel to the back one. */
function shoulders(width: number, reach: number): BufferGeometry[] {
  return [-1, 1].map((side) =>
    slab(width, K.panel, (B.halfDepth + K.panel) * 2 * K.clearance, [side * reach, KIT_TOP, 0]),
  );
}

/** One foot of a pair, sole at the origin, toe towards +z. */
const F = K.foot;

/**
 * How each cut is put together.
 *
 * Read down the sheet: row one is the tee, the hooded top, the jumper, the
 * denim jacket and the raincoat; row two the puffer, the overalls, the
 * apron, the hi-vis vest and the shorts; row three the jeans, the tracksuit
 * bottoms, the cap, the woolly hat and the scarf.
 */
const CUTS: Readonly<Record<GarmentCut, () => CutParts>> = {
  /* Plain, short-sleeved, a soft collar and a straight hem. */
  tee: () => ({
    main: [...torso(B.halfHeight), ...sleeves(S.short, SHOULDER)],
    trim: [
      ring(B.halfWidth * 0.46, TRIM * 0.9, [0, B.halfHeight - 0.004, 0.012]),
      ...cuffs(S.short, SHOULDER),
      hem(B.halfHeight),
    ],
  }),
  /* Hood down at the back, a kangaroo pocket, two drawstrings. */
  hooded: () => ({
    main: [
      ...torso(B.halfHeight + 0.015),
      ...sleeves(S.long, SHOULDER),
      dome(B.halfWidth * 0.78, [0, B.halfHeight - 0.02, -B.halfDepth * 0.5], true),
      slab(B.halfWidth * 1.05, 0.085, 0.022, [0, -B.halfHeight * 0.5, B.halfDepth * 0.93]),
    ],
    trim: [
      tube(0.009, 0.1, [-0.045, B.halfHeight - 0.05, B.halfDepth * 0.78]),
      tube(0.009, 0.1, [0.045, B.halfHeight - 0.05, B.halfDepth * 0.78]),
      ...cuffs(S.long, SHOULDER),
      hem(B.halfHeight + 0.015),
    ],
  }),
  /* A heavy knit: roll neck, long sleeves, a band across the chest. */
  jumper: () => ({
    main: [...torso(B.halfHeight + 0.01, 0.012), ...sleeves(S.long, SHOULDER, S.radius * 1.15)],
    trim: [
      ring(B.halfWidth * 0.5, TRIM * 1.5, [0, B.halfHeight + 0.022, 0.008]),
      band(0.03, B.halfHeight + 0.01, 0.018, 0.055),
      ...cuffs(S.long, SHOULDER, S.radius * 1.15),
      hem(B.halfHeight + 0.01, 0.012),
    ],
  }),
  /* Open at the front, a flat collar, turned-back cuffs, two chest pockets. */
  jacket: () => ({
    main: [
      ...torso(B.halfHeight + 0.008, 0.016),
      ...sleeves(S.long, SHOULDER, S.radius * 1.1),
      slab(0.07, 0.055, 0.02, [-0.085, 0.03, B.halfDepth + 0.022]),
      slab(0.07, 0.055, 0.02, [0.085, 0.03, B.halfDepth + 0.022]),
    ],
    trim: [
      slab(
        B.halfWidth * 1.5,
        0.04,
        0.055,
        [0, B.halfHeight + 0.012, B.halfDepth * 0.34],
        [0.3, 0, 0],
      ),
      slab(0.022, (B.halfHeight + 0.008) * 2, 0.02, [0, 0, B.halfDepth + 0.018]),
      ...cuffs(S.long, SHOULDER, S.radius * 1.1),
    ],
  }),
  /* Long, hooded, big buttons down the front, two patch pockets. */
  raincoat: () => ({
    main: [
      ...torso(B.halfHeight + 0.055, 0.02),
      ...sleeves(S.long, SHOULDER, S.radius * 1.1),
      dome(B.halfWidth * 0.82, [0, B.halfHeight + 0.03, -B.halfDepth * 0.35], true),
      slab(0.075, 0.06, 0.022, [-0.09, -0.085, B.halfDepth + 0.026]),
      slab(0.075, 0.06, 0.022, [0.09, -0.085, B.halfDepth + 0.026]),
    ],
    trim: [
      tube(0.016, 0.014, [0, 0.07, B.halfDepth + 0.026], [Math.PI / 2, 0, 0]),
      tube(0.016, 0.014, [0, 0.005, B.halfDepth + 0.026], [Math.PI / 2, 0, 0]),
      tube(0.016, 0.014, [0, -0.06, B.halfDepth + 0.026], [Math.PI / 2, 0, 0]),
    ],
  }),
  /* Quilted: a fat shell with three rolls wrapped round it, and a sleeve
     either side made of two more. */
  puffer: () => {
    const grow = 0.022;
    const rx = B.halfWidth + grow;
    const quilt = (y: number): BufferGeometry => {
      const roll = new TorusGeometry(rx * 0.94, 0.052, 6, 14);
      roll.rotateX(Math.PI / 2);
      roll.scale(1, 1, (B.halfDepth + grow) / rx);
      roll.translate(0, y, 0);
      return roll;
    };
    return {
      main: [
        ...torso(B.halfHeight, grow),
        quilt(B.halfHeight * 0.66),
        quilt(0),
        quilt(-B.halfHeight * 0.66),
        ...sleeves(S.long * 0.62, SHOULDER, 0.086),
        ...sleeves(S.long * 0.62, SHOULDER - S.long * 0.56, 0.08),
      ],
      trim: [band(0.03, B.halfHeight, grow + 0.004, B.halfHeight * 0.98)],
    };
  },
  /* A bib across the chest, two straps over the shoulders, a button on each. */
  overalls: () => ({
    main: [
      ...torso(B.halfHeight, 0.012),
      slab(B.halfWidth * 1.15, 0.13, 0.03, [0, 0.055, B.halfDepth + 0.018]),
      slab(0.052, 0.2, 0.032, [-0.105, B.halfHeight * 0.9, B.halfDepth * 0.42], [0.2, 0, 0.08]),
      slab(0.052, 0.2, 0.032, [0.105, B.halfHeight * 0.9, B.halfDepth * 0.42], [0.2, 0, -0.08]),
    ],
    trim: [
      tube(0.018, 0.016, [-0.105, 0.1, B.halfDepth + 0.03], [Math.PI / 2, 0, 0]),
      tube(0.018, 0.016, [0.105, 0.1, B.halfDepth + 0.03], [Math.PI / 2, 0, 0]),
    ],
  }),
  /* A panel down the front, a loop over the neck, a pocket. The waist ties
     are behind the raccoon, where they are on a worn apron. */
  apron: () => {
    const front = (B.halfDepth + K.panel) * K.clearance;
    const waistY = -B.halfHeight * 0.2;
    return {
      main: [
        /* The bib and the skirt follow the belly's curve: a flat board
           held in front of a round raccoon reads as a sign, not an apron. */
        wrap(
          B.halfWidth + K.panel,
          B.halfDepth + K.panel,
          KIT_TOP - 0.02,
          waistY,
          0,
          Math.PI * 0.42,
        ),
        wrap(
          B.halfWidth + K.panel,
          B.halfDepth + K.panel,
          waistY,
          KIT_BOTTOM - 0.06,
          0,
          Math.PI * 0.7,
        ),
        cord([-0.1, KIT_TOP - 0.03, front], [-0.06, KIT_TOP + 0.06, B.halfDepth * 0.4], 0.011),
        cord([0.1, KIT_TOP - 0.03, front], [0.06, KIT_TOP + 0.06, B.halfDepth * 0.4], 0.011),
      ],
      trim: [
        ...[-1, 1].map((side) =>
          slab(0.016, 0.03, B.halfDepth * 2, [side * B.halfWidth * 0.8, waistY, -0.01]),
        ),
        slab(B.halfWidth * 0.85, 0.07, 0.014, [0, waistY - 0.1, front + K.panel / 2 + 0.006]),
      ],
    };
  },
  /* Sleeveless, high-collared, two reflective bands right round it. */
  vest: () => ({
    main: [...torso(B.halfHeight * 0.92, 0.018)],
    trim: [
      band(0.016, B.halfHeight * 0.92, 0.024, 0.045),
      band(0.016, B.halfHeight * 0.92, 0.024, -0.055),
      ring(B.halfWidth * 0.46, 0.022, [0, B.halfHeight * 0.92 + 0.012, 0.008]),
    ],
  }),
  /* Short, with a turn-up. One colour on the sheet, so one mesh. */
  shorts: () => ({
    main: [waist(), ...legs(L.short), ...turnUps(L.short)],
    trim: [],
  }),
  /* Full length, turn-ups at the ankle, a waistband and a button. */
  trousers: () => ({
    main: [waist(), ...legs(L.long)],
    trim: [
      slab(L.spread * 2 + L.halfWidth * 2 + 0.008, TRIM, L.halfWidth * 2.1 + 0.008, [0, 0.03, 0]),
      ...turnUps(L.long),
    ],
  }),
  /* Tapered, gathered at the ankle, a stripe down each side. */
  joggers: () => ({
    main: [
      waist(),
      ...legs(L.long * 0.96, L.halfWidth * 1.05),
      tube(L.halfWidth * 0.95, 0.045, [-L.spread, -L.long * 0.96 + 0.02, 0]),
      tube(L.halfWidth * 0.95, 0.045, [L.spread, -L.long * 0.96 + 0.02, 0]),
    ],
    trim: [
      slab(0.016, L.long * 0.8, 0.012, [-L.spread - L.halfWidth * 0.95, -L.long * 0.5, 0]),
      slab(0.016, L.long * 0.8, 0.012, [L.spread + L.halfWidth * 0.95, -L.long * 0.5, 0]),
    ],
  }),
  /* A six-panel crown and a stiff peak over the brow. */
  peakedCap: () => ({
    main: [dome(H.radius, [0, -H.sink, 0])],
    trim: [
      slab(
        H.radius * 1.5,
        0.024,
        H.peak,
        [0, -H.sink + 0.016, H.radius * 0.66 + H.peak * 0.42],
        [-0.14, 0, 0],
      ),
      dome(H.radius * 0.2, [0, -H.sink + H.radius * 0.94, 0]),
    ],
  }),
  /* Ribbed turn-up, round crown, a bobble on top. One colour, one mesh. */
  bobbleHat: () => ({
    main: [
      dome(H.radius * 0.97, [0, -H.sink, 0]),
      tube(H.radius * 1.04, 0.07, [0, -H.sink + 0.028, 0]),
      dome(H.radius * 0.26, [0, -H.sink + H.radius * 0.9, 0], true),
    ],
    trim: [],
  }),
  /*
   * A soft brim right round: the bucket hat, the straw hat, the sun hat.
   * A crown slightly flattened, a brim that dips a little at the front the
   * way the sheet's own do, and a band where the two meet.
   */
  brimHat: () => ({
    main: [
      dome(H.radius * 0.92, [0, -H.sink, 0]),
      at(
        new CylinderGeometry(H.radius * 1.45, H.radius * 1.5, 0.022, SEG.round, 1),
        [0, -H.sink + 0.012, 0.01],
        [-0.1, 0, 0],
      ),
    ],
    /* The band sits where the crown meets the brim; higher up it read as a
       handle over the top of the hat. */
    trim: [ring(H.radius * 0.9, 0.02, [0, -H.sink + 0.016, 0])],
  }),
  /* A cloth wrapped round the head and knotted at the back. No bobble. */
  softHat: () => ({
    main: [
      at(new SphereGeometry(H.radius * 0.94, SEG.round, SEG.dome, 0, Math.PI * 2, 0, Math.PI / 2), [
        0,
        -H.sink - 0.012,
        0,
      ]).scale(1, 0.82, 1),
    ],
    trim: [
      dome(H.radius * 0.3, [0, -H.sink + 0.01, -H.radius * 0.88], true),
      ring(H.radius * 0.92, 0.024, [0, -H.sink + 0.012, 0]),
    ],
  }),
  /* All brim, no top: a band round the head and a peak over the brow. */
  visor: () => ({
    main: [ring(H.radius * 0.9, 0.028, [0, -H.sink + 0.04, 0])],
    trim: [
      slab(
        H.radius * 1.45,
        0.022,
        H.peak,
        [0, -H.sink + 0.042, H.radius * 0.62 + H.peak * 0.42],
        [-0.16, 0, 0],
      ),
    ],
  }),
  /* A hard shell with a strap under the chin and two vents along the top. */
  helmet: () => ({
    main: [
      dome(H.radius * 1.03, [0, -H.sink - 0.01, 0]),
      ring(H.radius * 0.92, 0.014, [0, -H.sink - 0.02, 0], [0, 0, 0]),
    ],
    trim: [
      slab(0.03, 0.02, H.radius * 1.3, [-H.radius * 0.3, -H.sink + H.radius * 0.9, 0]),
      slab(0.03, 0.02, H.radius * 1.3, [H.radius * 0.3, -H.sink + H.radius * 0.9, 0]),
    ],
  }),
  /* A paper crown: a band and five points. One colour, so one mesh. */
  crown: () => {
    const band = H.radius * 0.92;
    const points = [0, 1, 2, 3, 4].map((i) => {
      const turn = (i / 5) * Math.PI * 2;
      return at(new ConeGeometry(0.03, 0.08, 4), [
        Math.sin(turn) * band,
        -H.sink + 0.1,
        Math.cos(turn) * band,
      ]);
    });
    return {
      main: [
        at(new CylinderGeometry(band, band, 0.07, SEG.round, 1, true), [0, -H.sink + 0.03, 0]),
        ...points,
      ],
      trim: [],
    };
  },
  /*
   * The bags, built where the back socket puts them: the origin is the
   * raccoon's own back, so a pack grows backwards out of z = 0 and never
   * starts inside the fur.
   */
  backpack: () => ({
    main: [
      /* The body of the pack: a soft box with its top and bottom rounded. */
      slab(BG.halfWidth * 2, BG.halfHeight * 1.7, BG.depth, [0, 0, -BG.depth / 2]),
      lid(BG.halfHeight * 0.85),
      lid(-BG.halfHeight * 0.85, -1),
      /* The front pocket, proud of the outside, with a border all round. */
      slab(BG.halfWidth * 2 * BG.pocket, BG.halfHeight * 0.72, BG.hardware * 2.2, [
        0,
        -BG.halfHeight * 0.42,
        -BG.depth - BG.hardware,
      ]),
      /* A strap over each shoulder, and the grab loop on top. */
      ...straps(),
      ring(
        BG.hardware * 2.4,
        BG.hardware * 0.7,
        [0, BG.halfHeight * 1.08, -BG.depth * 0.45],
        [0, Math.PI / 2, 0],
      ),
    ],
    trim: [
      /* The zip across the lid, the pocket's own, and two buckles. */
      slab(BG.halfWidth * 1.8, BG.hardware * 0.8, BG.hardware * 1.2, [
        0,
        BG.halfHeight * 0.52,
        -BG.depth - BG.hardware * 0.4,
      ]),
      slab(BG.halfWidth * 2 * BG.pocket, BG.hardware * 0.7, BG.hardware, [
        0,
        -BG.halfHeight * 0.1,
        -BG.depth - BG.hardware * 2,
      ]),
      slab(BG.hardware * 1.5, BG.hardware * 1.5, BG.hardware, [
        -BG.halfWidth * 0.52,
        -BG.halfHeight * 0.62,
        -BG.depth - BG.hardware * 2,
      ]),
      slab(BG.hardware * 1.5, BG.hardware * 1.5, BG.hardware, [
        BG.halfWidth * 0.52,
        -BG.halfHeight * 0.62,
        -BG.depth - BG.hardware * 2,
      ]),
    ],
  }),
  /* A flap bag at the hip and a band across the chest to hold it there. */
  crossbody: () => ({
    main: [
      slab(BG.halfWidth * 1.3, BG.halfHeight * 1.1, BG.depth * 0.72, [
        -B.halfWidth * 0.86,
        -BG.halfHeight * 0.9,
        -BG.depth * 0.3,
      ]),
      /* The flap over the top of it. */
      slab(BG.halfWidth * 1.36, BG.halfHeight * 0.42, BG.depth * 0.78, [
        -B.halfWidth * 0.86,
        -BG.halfHeight * 0.32,
        -BG.depth * 0.3,
      ]),
      sash(),
    ],
    trim: [
      /* The buckle that closes the flap. The flap itself is the bag's own
         leather: drawn in the trim colour it read as a gold lid. */
      slab(BG.hardware * 1.8, BG.hardware * 1.8, BG.hardware, [
        -B.halfWidth * 0.86,
        -BG.halfHeight * 0.62,
        -BG.depth * 0.3 - BG.depth * 0.38 - BG.hardware,
      ]),
    ],
  }),
  /* A square canvas bag at the side, hung off two long handles. */
  tote: () => ({
    main: [
      slab(BG.halfWidth * 1.7, BG.halfHeight * 1.7, BG.depth * 0.5, [
        -B.halfWidth * 0.92,
        -BG.halfHeight * 0.86,
        -BG.depth * 0.25,
      ]),
    ],
    trim: [
      handle(-B.halfWidth * 0.92 - BG.halfWidth * 0.62),
      handle(-B.halfWidth * 0.92 + BG.halfWidth * 0.62),
    ],
  }),
  /*
   * Frames. The origin is the front of the face at eye level, which is what
   * the head measurement hands back, so the lenses stand a few millimetres
   * off the fur rather than inside the snout.
   */
  glasses: () => ({
    main: [...frame(G.lens, G.rim), ...arms()],
    trim: [lens(-1, G.lens), lens(1, G.lens)],
  }),
  /* The same frame, heavier, with a bar across the brow. */
  shades: () => ({
    main: [
      ...frame(G.lens * 1.08, G.rim * 1.4),
      slab(G.halfWidth * 2, G.rim * 1.8, G.rim, [0, G.lens * 0.95, G.stand]),
      ...arms(),
    ],
    trim: [lens(-1, G.lens * 1.08), lens(1, G.lens * 1.08)],
  }),
  /* One wide lens and a strap right round the head. */
  goggles: () => ({
    main: [
      slab(G.halfWidth * 2, G.lens * 2.1, G.rim * 1.6, [0, 0, G.stand]),
      ring(H.radius * 0.94, G.rim * 1.2, [0, 0, G.stand - H.radius * 0.96]),
    ],
    trim: [slab(G.halfWidth * 1.8, G.lens * 1.5, G.rim, [0, 0, G.stand + G.rim])],
  }),
  /* A loop round the throat and two tails down the front, banded in the
     second colour the way the sheet stripes its own. */
  scarf: () => {
    const front = SC.radius * 1.3;
    const tailY = -SC.thickness - SC.tail * 0.46;
    return {
      main: [
        ring(SC.radius, SC.thickness, [0, 0, 0]),
        slab(0.068, SC.tail, 0.034, [-0.055, tailY, front], [0.12, 0, 0.05]),
        slab(0.068, SC.tail, 0.034, [0.062, tailY, front * 0.93], [0.12, 0, -0.05]),
      ],
      trim: [
        /* Two bands across the loop, at the front quarters. */
        slab(0.05, SC.thickness * 2.2, 0.05, [-SC.radius * 0.72, 0, SC.radius * 0.72]),
        slab(0.05, SC.thickness * 2.2, 0.05, [SC.radius * 0.72, 0, SC.radius * 0.72]),
        /* A band near the end of each tail. */
        slab(0.072, 0.03, 0.038, [-0.055, tailY - SC.tail * 0.32, front], [0.12, 0, 0.05]),
        slab(0.072, 0.03, 0.038, [0.062, tailY - SC.tail * 0.32, front * 0.93], [0.12, 0, -0.05]),
      ],
    };
  },
  /* A hard hat: a high shell, a short brim right round, a ridge over the
     crown, and the dark headband just showing under the brim. */
  hardHat: () => ({
    main: [
      dome(H.radius * 1.06, [0, -H.sink, 0]),
      at(new CylinderGeometry(H.radius * 1.24, H.radius * 1.28, 0.02, SEG.round, 1), [
        0,
        -H.sink + 0.006,
        0.012,
      ]),
      /* The ridge follows the shell front to back, a raised seam rather
         than a fin standing off it. */
      at(
        new TorusGeometry(H.radius * 1.05, 0.014, 4, SEG.ring, Math.PI),
        [0, -H.sink, 0],
        [0, Math.PI / 2, 0],
      ),
    ],
    trim: [ring(H.radius * 1.0, 0.012, [0, -H.sink - 0.006, 0])],
  }),
  /* A vest, as `vestShell.ts` cuts it: a little drape at the hem, narrow
     at the shoulders, a V at the front, cut away under the arms, thin, and
     two reflective bands that follow the same curve. Straps arch over each
     shoulder from the front to the back. */
  tabard: () => {
    const spec: ShellSpec = {
      rx: (B.halfWidth + K.panel) * K.clearance,
      rz: (B.halfDepth + K.panel) * K.clearance,
      top: KIT_TOP,
      bottom: KIT_BOTTOM,
      hemFlare: 1.05,
      shoulderTaper: 0.8,
      gapHem: 0.06,
      gapNeck: 0.42,
      armholeFrom: 0.55,
      armholeHalf: 0.34,
    };
    const band = (at: number): BufferGeometry => vestShell(spec, at, at + 0.09, 0.005);
    const strapZ = spec.rz * spec.shoulderTaper;
    return {
      main: [
        vestShell(spec, 0, 1, 0, 0.008),
        ...[-1, 1].map((side) => {
          /* A flat band over the shoulder: an arc front to back, low. */
          const strap = new TorusGeometry(strapZ, 0.022, 4, 10, Math.PI);
          strap.rotateY(Math.PI / 2);
          strap.scale(1.6, 0.06 / strapZ, 1);
          strap.translate(side * spec.rx * 0.5, KIT_TOP - 0.01, 0);
          return strap;
        }),
      ],
      trim: [band(0.18), band(0.42)],
    };
  },
  /* A coat worn open: a back that wraps round the sides, two fronts with a
     gap between them, lapels and two patch pockets, all on the curve of the
     trunk. Sleeveless by design: a rigid sleeve cannot follow an arm, and
     the raccoon's own sleeves show through. */
  whiteCoat: () => {
    const bottom = KIT_BOTTOM - K.coatSkirt;
    const rx = B.halfWidth + K.panel;
    const rz = B.halfDepth + K.panel;
    /* Where a point on the front of the curve is, x across from the middle. */
    const frontZ = (x: number): number =>
      rz * K.clearance * Math.sqrt(Math.max(0, 1 - (x / (rx * K.clearance)) ** 2)) + 0.006;
    const pocketX = rx * 0.5;
    return {
      main: [
        wrap(rx, rz, KIT_TOP, bottom, Math.PI, Math.PI * 1.15),
        ...[-1, 1].map((side) =>
          wrap(rx + 0.003, rz + 0.003, KIT_TOP, bottom, side * Math.PI * 0.32, Math.PI * 0.5),
        ),
        ...shoulders(B.halfWidth * 0.38, B.halfWidth * 0.56),
      ],
      trim: [
        ...[-1, 1].map((side) =>
          slab(
            0.05,
            0.13,
            0.012,
            [side * 0.06, KIT_TOP - 0.065, frontZ(0.06)],
            [0, side * 0.2, side * -0.32],
          ),
        ),
        ...[-1, 1].map((side) =>
          slab(
            0.08,
            0.07,
            0.012,
            [side * pocketX, bottom + 0.09, frontZ(pocketX)],
            [0, side * 0.5, 0],
          ),
        ),
      ],
    };
  },
  /* A court gown: closed but for a narrow opening at the front, falling to
     the knee, with a plain white band at the collar where the trim colour
     says so. No wig and no crest: both belong to one country's courts. */
  gown: () => {
    const bottom = KIT_BOTTOM - K.gownSkirt;
    const rx = B.halfWidth + K.panel;
    const rz = B.halfDepth + K.panel;
    const collarZ = rz * K.clearance + 0.008;
    /* The band is the one thing on a judge's gown that is not black: make it read. */
    return {
      main: [
        /* A-line: a gown widens to the hem, which is what tells it from a
           tube at street distance. */
        wrap(rx, rz, KIT_TOP, bottom, Math.PI, Math.PI * 1.9, K.gownFlare),
        ...shoulders(B.halfWidth * 0.5, B.halfWidth * 0.5),
      ],
      trim: [
        ...[-1, 1].map((side) =>
          slab(0.05, 0.14, 0.014, [side * 0.03, KIT_TOP - 0.07, collarZ], [0, 0, side * 0.12]),
        ),
      ],
    };
  },
  /* A staff card on a cord: two strands down from the neck to a plain card. */
  lanyard: () => {
    const front = B.halfDepth + K.panel * 2;
    const cardY = KIT_TOP - K.card.drop;
    return {
      main: [
        cord(
          [-0.07, KIT_TOP + 0.05, B.halfDepth * 0.45],
          [0, cardY + K.card.height / 2, front],
          0.008,
        ),
        cord(
          [0.07, KIT_TOP + 0.05, B.halfDepth * 0.45],
          [0, cardY + K.card.height / 2, front],
          0.008,
        ),
      ],
      trim: [slab(K.card.width, K.card.height, 0.01, [0, cardY, front + 0.004])],
    };
  },
  /* ROOMATE's wings: an indigo bar on the left of the chest, gold wings out of it and a crown on top. */
  wingPin: () => {
    const front = B.halfDepth + K.panel * 2.4;
    const y = KIT_TOP - 0.07;
    const x = B.halfWidth * 0.36;
    return {
      main: [slab(0.034, 0.014, 0.006, [x, y, front])],
      trim: [
        ...[-1, 1].map((side) =>
          slab(
            0.036,
            0.011,
            0.004,
            [x + side * 0.03, y + 0.003, front + 0.001],
            [0, 0, side * 0.2],
          ),
        ),
        ...[-1, 1].map((side) =>
          slab(
            0.024,
            0.007,
            0.004,
            [x + side * 0.03, y - 0.007, front + 0.001],
            [0, 0, side * 0.3],
          ),
        ),
        slab(0.02, 0.005, 0.005, [x, y + 0.011, front + 0.001]),
        ...[-1, 0, 1].map((k) =>
          slab(0.004, k === 0 ? 0.011 : 0.008, 0.005, [x + k * 0.008, y + 0.017, front + 0.001]),
        ),
      ],
    };
  },
  /* A leather belt right round, two pouches at the front, a hammer on one
     hip and a buckle in the middle. */
  toolBelt: () => {
    /* Worn over the vest's hem, not under it: the clearance the coats use. */
    const rx = (K.waist.width / 2 + 0.012) * K.clearance;
    const rz = (K.waist.depth / 2 + 0.012) * K.clearance;
    const belt = new CylinderGeometry(1, 1, K.waist.height, 16, 1, true);
    belt.scale(rx, 1, rz);
    return {
      main: [
        belt,
        /* Two pouches on the front quarters, sitting on the belt's own
           curve: out at the sides they read as boxes stuck to the hips. */
        ...[-1, 1].map((side) =>
          slab(0.065, 0.075, 0.035, [side * rx * 0.5, -0.045, rz * 0.9], [0, side * 0.5, 0]),
        ),
        tube(0.012, 0.16, [-rx - 0.012, -0.07, 0.02]),
      ],
      trim: [
        slab(0.055, K.waist.height + 0.01, 0.014, [0, 0, rz + 0.004]),
        slab(0.075, 0.026, 0.026, [-rx - 0.012, 0.012, 0.02]),
      ],
    };
  },
  /* A work boot shaped like a foot in a boot: a rounded upper over the
     foot, a short padded collar round the ankle, and an oval sole flat on
     the ground with a lip, never a brick. */
  boots: () => {
    const upper = new SphereGeometry(1, SEG.round, SEG.dome + 2, 0, Math.PI * 2, 0, Math.PI / 2);
    upper.scale(F.width / 2 + 0.02, F.height * 0.78, F.length / 2 + 0.01);
    upper.translate(0, F.sole, 0.006);
    const collar = new CylinderGeometry(F.width * 0.44, F.width * 0.52, F.height * 0.5, SEG.round);
    collar.translate(0, F.sole + F.height * 0.62, -F.length * 0.16);
    const sole = new CylinderGeometry(1, 1, F.sole, SEG.round + 4);
    sole.scale(F.width / 2 + 0.016, 1, F.length / 2 + 0.014);
    sole.translate(0, F.sole / 2, 0.006);
    const cuff = new TorusGeometry(F.width * 0.42, 0.012, 4, SEG.round);
    cuff.rotateX(Math.PI / 2);
    cuff.translate(0, F.sole + F.height * 0.84, -F.length * 0.16);
    return { main: [upper, collar], trim: [sole, cuff] };
  },
  /* A clog: a thick pale sole and a rounded closed toe, open at the heel. */
  clogs: () => {
    const toe = new SphereGeometry(1, SEG.round, SEG.dome, 0, Math.PI * 2, 0, Math.PI / 2);
    toe.scale((F.width + 0.03) / 2, F.height * 0.9, F.length * 0.42);
    toe.translate(0, F.sole * 1.4, F.length * 0.12);
    return {
      main: [
        toe,
        slab(F.width + 0.02, 0.02, 0.02, [0, F.sole * 1.4 + F.height * 0.4, -F.length * 0.3]),
      ],
      trim: [slab(F.width + 0.04, F.sole * 1.4, F.length + 0.03, [0, F.sole * 0.7, 0.005])],
    };
  },
};

/** What the scene draws for one cut: one buffer per colour. */
export interface GarmentGeometry {
  readonly main: BufferGeometry;
  /** Null when the garment is one colour all through. */
  readonly trim: BufferGeometry | null;
}

const BUILT = new Map<GarmentCut, GarmentGeometry>();

/**
 * The geometry for a cut, built once and shared by every raccoon wearing it.
 *
 * Shared geometry **and** a shared material is what lets two flatmates in the
 * same jumper cost one batch rather than two.
 */
export function garmentGeometry(cut: GarmentCut): GarmentGeometry {
  const found = BUILT.get(cut);
  if (found !== undefined) return found;
  const parts = CUTS[cut]();
  const made: GarmentGeometry = {
    main: fuseGeometry(parts.main),
    trim: parts.trim.length === 0 ? null : fuseGeometry(parts.trim),
  };
  BUILT.set(cut, made);
  return made;
}

/** Every cut that has a shape, for the test that says all fifteen do. */
export const DRAWN_CUTS: readonly GarmentCut[] = Object.keys(CUTS) as GarmentCut[];
