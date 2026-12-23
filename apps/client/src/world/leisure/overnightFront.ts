/**
 * The Overnight's street front, as the brand bible describes it: a plum
 * canopy to the kerb with a lit cream underside, glass doors in a brass
 * frame, a planter either side, and the brand's blade at the kerb.
 *
 * Built in the street's own kit parts, in the wall-local frame the Mend's
 * front uses (`hospital/mendFront.ts`), so it costs no draw call the street
 * does not already pay. Everything stays under three metres, where the
 * street camera looks (`OVERNIGHT_FRONT`).
 *
 * Matching `ref-tower-lobby-rooftop-pool.jpg` for the materials (cream
 * stone, bronze, brass, warm light from inside) and the ROOMATE
 * architecture (`ref-modern-duplex-street.jpg`): black-framed glass, a
 * flat canopy with a thin dark edge.
 */

import { OVERNIGHT_COLOURS as C, OVERNIGHT_FRONT as F, PROPS } from '@roomate/content';
import {
  grow,
  rotationOf,
  type BuildingRecord,
  type DistrictLayout,
  type KitInstance,
  type KitPart,
  type PlantRecord,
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

function overnight(layout: DistrictLayout): BuildingRecord | undefined {
  return layout.buildings.find((building) => building.landmarkId === 'the-overnight');
}

/** The clipped ball in each of the hotel's two planters, on the tub's soil. */
export function overnightShrubs(layout: DistrictLayout): readonly PlantRecord[] {
  const hotel = overnight(layout);
  if (hotel === undefined) return [];
  return [-1, 1].map((side) => {
    const at = { u: side * F.planterAlong, y: 0, v: hotel.depth / 2 + F.planterOut };
    const { x, z } = piece('planter', hotel, at, { sx: 1, sy: 1, sz: 1 }, C.stone);
    const id = `overnight-planter-${side < 0 ? 'west' : 'east'}`;
    return grow(id, 'round-box', { x, z }, { soil: F.planter / 2 });
  });
}

/** The dressed front of the hotel, or nothing in a district without one. */
export function overnightFrontInstances(layout: DistrictLayout): readonly KitInstance[] {
  const hotel = overnight(layout);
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
      C.plum,
    ),
    /* The lit underside: a warm cream band the whole width. */
    piece(
      'glow',
      hotel,
      { u: 0, y: F.canopyAt - 0.01, v: v(F.canopyReach / 2) },
      { sx: width - 0.4, sy: 0.02, sz: F.canopyReach - 0.4 },
      C.glow,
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
        {
          u: side * (width / 2 - F.postInset),
          y: F.canopyAt / 2,
          v: v(F.canopyReach - F.postInset),
        },
        { sx: F.postThick, sy: F.canopyAt, sz: F.postThick },
        C.bronze,
      ),
    ),
  ];

  /* The doors: a bronze frame, three glass leaves, warm light behind them. */
  const doors = [
    piece('door', hotel, { u: 0, y: 1.1, v: v(0.05) }, { sx: 3.4, sy: 2.2, sz: 0.14 }, C.bronze),
    ...[-1, 0, 1].map((k) =>
      piece(
        'window',
        hotel,
        { u: k * 1.07, y: 1.05, v: v(0.14) },
        { sx: 1.0, sy: 1.95, sz: 0.03 },
        PROPS.glowWarm,
      ),
    ),
    piece('band', hotel, { u: 0, y: 2.25, v: v(0.12) }, { sx: 3.6, sy: 0.08, sz: 0.06 }, C.brass),
  ];

  /* A stone planter either side; the planting library grows what is in them (`overnightShrubs`). */
  const planters = [-1, 1].map((side) =>
    piece(
      'planter',
      hotel,
      { u: side * F.planterAlong, y: F.planter / 4, v: v(F.planterOut) },
      { sx: F.planter, sy: F.planter / 2, sz: F.planter },
      C.stone,
    ),
  );

  /* The blade at the kerb end: a bronze post, a plum plate, a lit cream heart to it. */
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
      C.plum,
      Math.PI / 2,
    ),
    piece(
      'glow',
      hotel,
      { u: bladeU, y: F.bladeAt, v: v(F.bladeOut) },
      { sx: 0.16, sy: F.blade * 0.45, sz: 0.16 },
      C.glow,
    ),
  ];

  return [...canopy, ...doors, ...planters, ...blade];
}

/**
 * Where a raccoon arriving at the Overnight's front is put down, and which
 * way he looks: on the forecourt off the canopy's corner, facing the doors.
 */
export function overnightFrontStand(
  layout: DistrictLayout,
): { readonly x: number; readonly z: number; readonly facing: number } | null {
  const hotel = overnight(layout);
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

/**
 * Across the road from the Overnight, looking back at it: the spot the
 * whole tower, the canopy and the planters can be framed from.
 */
export function overnightAcrossStand(
  layout: DistrictLayout,
): { readonly x: number; readonly z: number; readonly facing: number } | null {
  const hotel = overnight(layout);
  if (hotel === undefined) return null;
  const angle = rotationOf(hotel.facing);
  const v = hotel.depth / 2 + F.acrossOut;
  return {
    x: hotel.x + v * Math.sin(angle),
    z: hotel.z + v * Math.cos(angle),
    facing: angle + Math.PI,
  };
}
