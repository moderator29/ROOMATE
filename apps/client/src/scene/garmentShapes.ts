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
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
} from 'three';
import { GARMENT_FIT, type GarmentCut } from '@roomate/content';
import { fuseGeometry } from './mergeParts.ts';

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
    new SphereGeometry(radius, SEG.round, SEG.dome, 0, Math.PI * 2, 0, full ? Math.PI : Math.PI / 2),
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
const TRIM = GARMENT_FIT.trimDepth;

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
function band(halfHeight: number, shellHalfHeight: number, grow: number, y: number): BufferGeometry {
  const taper = 0.95 - (0.05 * y) / shellHalfHeight;
  const rx = (B.halfWidth + grow) * taper;
  const rz = (B.halfDepth + grow) * taper;
  const hoop = new CylinderGeometry(rx, rx, halfHeight * 2, 12, 1);
  hoop.scale(1, 1, rz / rx);
  hoop.translate(0, y, 0);
  return hoop;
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
      slab(B.halfWidth * 1.5, 0.04, 0.055, [0, B.halfHeight + 0.012, B.halfDepth * 0.34], [0.3, 0, 0]),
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
  apron: () => ({
    main: [
      slab(B.halfWidth * 1.15, 0.12, 0.028, [0, 0.07, B.halfDepth * 0.94]),
      slab(B.halfWidth * 1.6, 0.19, 0.03, [0, -0.07, B.halfDepth * 0.94]),
      ring(0.082, 0.014, [0, B.halfHeight + 0.045, B.halfDepth * 0.42], [0, 0, 0]),
    ],
    trim: [
      band(0.018, B.halfHeight, 0.004, -0.012),
      slab(B.halfWidth * 0.85, 0.07, 0.016, [0, -0.085, B.halfDepth * 0.94 + 0.016]),
    ],
  }),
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
