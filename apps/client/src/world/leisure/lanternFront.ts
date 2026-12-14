/**
 * The Lantern's street front: a bronze canopy with a lit lantern-gold
 * underside, glass doors in a brass frame, a planter and a bench either
 * side, and the lantern blade at the kerb.
 *
 * Built in the street's own kit parts, in the wall-local frame the Mend's
 * front uses (`hospital/mendFront.ts`), so it costs no draw call the street
 * does not already pay. Everything stays under three metres, where the
 * street camera looks (`LANTERN_FRONT`).
 *
 * Matching `ref-tower-lobby-rooftop-pool.jpg` for the materials (cream
 * stone, bronze, brass, warm light from inside) and the ROOMATE
 * architecture (`ref-modern-duplex-street.jpg`): black-framed glass, a
 * flat canopy with a thin dark edge.
 */

import { LANTERN_COLOURS as C, LANTERN_FRONT as F, PROPS } from '@roomate/content';
import {
  rotationOf,
  type BuildingRecord,
  type DistrictLayout,
  type KitInstance,
  type KitPart,
} from '@roomate/world';

/** A point on the front: `u` along the wall, `v` out from it, `y` up. */
interface Local {
  readonly u: number;
  readonly y: number;
  readonly v: number;
}

function piece(
  part: KitPart,
  building: BuildingRecord,
  at: Local,
  size: { readonly sx: number; readonly sy: number; readonly sz: number },
  colour: string,
  turn = 0,
): KitInstance {
  const angle = rotationOf(building.facing);
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  return {
    part,
    x: building.x + at.u * cos + at.v * sin,
    y: at.y,
    z: building.z - at.u * sin + at.v * cos,
    rotationY: angle + turn,
    tiltX: 0,
    ...size,
    colour,
  };
}

function lantern(layout: DistrictLayout): BuildingRecord | undefined {
  return layout.buildings.find((building) => building.landmarkId === 'the-lantern');
}

/** The dressed front of the hotel, or nothing in a district without one. */
export function lanternFrontInstances(layout: DistrictLayout): readonly KitInstance[] {
  const hotel = lantern(layout);
  if (hotel === undefined) return [];
  const wall = hotel.depth / 2;
  const width = Math.min(F.canopyWidth, hotel.width - 1);
  const v = (out: number): number => wall + out;

  const canopy = [
    piece(
      'awning',
      hotel,
      { u: 0, y: F.canopyAt + F.canopyThick / 2, v: v(F.canopyReach / 2) },
      { sx: width, sy: F.canopyThick, sz: F.canopyReach },
      C.bronze,
    ),
    /* The lit underside: a warm band the whole width, the hotel's lantern. */
    piece(
      'glow',
      hotel,
      { u: 0, y: F.canopyAt - 0.01, v: v(F.canopyReach / 2) },
      { sx: width - 0.4, sy: 0.02, sz: F.canopyReach - 0.4 },
      C.lantern,
    ),
    /* A brass fascia under the front edge. */
    piece(
      'band',
      hotel,
      { u: 0, y: F.canopyAt - F.valanceDrop / 2 + 0.1, v: v(F.canopyReach + 0.02) },
      { sx: width, sy: F.valanceDrop / 2, sz: 0.06 },
      C.brass,
    ),
    ...[-1, 1].map((side) =>
      piece(
        'post',
        hotel,
        { u: side * (width / 2 - F.postInset), y: F.canopyAt / 2, v: v(F.canopyReach - F.postInset) },
        { sx: F.postThick, sy: F.canopyAt, sz: F.postThick },
        C.bronze,
      ),
    ),
  ];

  /* The doors: a bronze frame, three glass leaves, warm light behind them. */
  const doors = [
    piece('door', hotel, { u: 0, y: 1.1, v: v(0.05) }, { sx: 3.4, sy: 2.2, sz: 0.14 }, C.bronze),
    ...[-1, 0, 1].map((k) =>
      piece('window', hotel, { u: k * 1.07, y: 1.05, v: v(0.14) }, { sx: 1.0, sy: 1.95, sz: 0.03 }, PROPS.glowWarm),
    ),
    piece('band', hotel, { u: 0, y: 2.25, v: v(0.12) }, { sx: 3.6, sy: 0.08, sz: 0.06 }, C.brass),
  ];

  /* Stone planters with clipped shrubs either side, and a bench on each. */
  const planters = [-1, 1].flatMap((side) => [
    piece(
      'planter',
      hotel,
      { u: side * F.planterAlong, y: F.planter / 4, v: v(F.planterOut) },
      { sx: F.planter, sy: F.planter / 2, sz: F.planter },
      C.stone,
    ),
    piece(
      'crown',
      hotel,
      { u: side * F.planterAlong, y: F.planter * 0.85, v: v(F.planterOut) },
      { sx: F.planter * 0.85, sy: F.planter * 0.8, sz: F.planter * 0.85 },
      PROPS.leafDeep,
    ),
  ]);

  /* The blade at the kerb end: a bronze post, a lantern-gold plate, lit both sides. */
  const bladeU = width / 2 + 0.6;
  const blade = [
    piece(
      'post',
      hotel,
      { u: bladeU, y: F.bladePost / 2, v: v(F.bladeOut) },
      { sx: 0.18, sy: F.bladePost, sz: 0.18 },
      C.bronze,
    ),
    piece(
      'sign',
      hotel,
      { u: bladeU, y: F.bladeAt, v: v(F.bladeOut) },
      { sx: F.blade * 0.7, sy: F.blade, sz: 0.12 },
      C.lantern,
      Math.PI / 2,
    ),
    piece(
      'glow',
      hotel,
      { u: bladeU, y: F.bladeAt, v: v(F.bladeOut) },
      { sx: 0.16, sy: F.blade * 0.45, sz: 0.16 },
      PROPS.glowWarm,
    ),
  ];

  return [...canopy, ...doors, ...planters, ...blade];
}

/**
 * Where a raccoon arriving at the Lantern's front is put down, and which
 * way he looks: on the forecourt off the canopy's corner, facing the doors.
 */
export function lanternFrontStand(
  layout: DistrictLayout,
): { readonly x: number; readonly z: number; readonly facing: number } | null {
  const hotel = lantern(layout);
  if (hotel === undefined) return null;
  const angle = rotationOf(hotel.facing);
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  const u = F.standAlong;
  const v = hotel.depth / 2 + F.standOut;
  return {
    x: hotel.x + u * cos + v * sin,
    z: hotel.z - u * sin + v * cos,
    facing: angle + Math.PI,
  };
}
