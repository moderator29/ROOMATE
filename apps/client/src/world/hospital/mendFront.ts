/**
 * The Mend's street front: the canopy, the doors and the heart.
 *
 * What the art is matching, as CLAUDE.md §5 asks:
 * - **Apartment reference 04** for the material language: flat matte colour,
 *   chunky masses with real thickness. The front is the district's own kit
 *   shapes, so it sits in the same light as every shop on the Row.
 * - **The concept boards** for the sign: one bold shape in a warm colour
 *   says what a building is from the pavement. A coral heart on a pale
 *   plate, never a cross, never a word and never a country's mark —
 *   `docs/refs/sheets/00-SHEET-REVIEW.md` forbids all three.
 *
 * **Built to the height the camera can see.** Everything here sits under
 * three metres on purpose; `MEND_FRONT` in `packages/content` says why, and
 * every number is there rather than here.
 *
 * No mesh of its own: a canopy is an `awning`, its legs are `post`s, the
 * sign plates are `sign`s, the heart's lobes are `dome`s and its point is a
 * `wedge` turned over. All of them are shapes the district already draws, so
 * the front costs matrix entries and not one draw call.
 */

import { MEND_COLOURS, MEND_FRONT } from '@roomate/content';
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
  tiltX = 0,
  turn = 0,
): KitInstance {
  const angle = rotationOf(building.facing) + turn;
  const wallSin = Math.sin(angle - turn);
  const wallCos = Math.cos(angle - turn);
  return {
    part,
    x: building.x + at.u * wallCos + at.v * wallSin,
    y: at.y,
    z: building.z - at.u * wallSin + at.v * wallCos,
    rotationY: angle,
    tiltX,
    ...size,
    colour,
  };
}

/** The dressed front of the hospital, or nothing in a district without one. */
export function mendFrontInstances(layout: DistrictLayout): readonly KitInstance[] {
  const mend = layout.buildings.find((building) => building.landmarkId === 'the-mend');
  if (mend === undefined) return [];
  const f = MEND_FRONT;
  const wall = mend.depth / 2;
  const width = Math.min(f.canopyWidth, mend.width - 1);

  const canopy = piece(
    'awning',
    mend,
    { u: 0, y: f.canopyAt + f.canopyThick / 2, v: wall + f.canopyReach / 2 },
    { sx: width, sy: f.canopyThick, sz: f.canopyReach },
    MEND_COLOURS.scrubs,
    f.canopyTilt,
  );

  /*
   * The valance under the canopy's front edge: the band that turns a slab
   * into a shopfront, and the one piece of the Mend at the height the
   * street camera's middle band actually falls on.
   */
  const valance = piece(
    'awning',
    mend,
    {
      u: 0,
      y: f.canopyAt - f.valanceDrop / 2,
      v: wall + f.canopyReach + f.valanceProud,
    },
    { sx: width, sy: f.valanceDrop, sz: 0.1 },
    MEND_COLOURS.scrubsDeep,
  );

  const posts = [-1, 1].map((side) =>
    piece(
      'post',
      mend,
      {
        u: side * (width / 2 - f.postInset),
        y: f.canopyAt / 2,
        v: wall + f.canopyReach - f.postInset,
      },
      { sx: f.postThick, sy: f.canopyAt, sz: f.postThick },
      MEND_COLOURS.scrubsDeep,
    ),
  );

  /* The sliding front: a deep teal frame with the mint glass proud of it. */
  const doors = [
    piece(
      'door',
      mend,
      { u: 0, y: 0.95, v: wall + 0.06 },
      { sx: 2.2, sy: 1.9, sz: 0.16 },
      MEND_COLOURS.scrubsDeep,
    ),
    piece(
      'window',
      mend,
      { u: 0, y: 0.93, v: wall + 0.16 },
      { sx: 1.9, sy: 1.65, sz: 0.04 },
      MEND_COLOURS.curtain,
    ),
  ];

  /*
   * The heart, wherever it is wanted: two round lobes over a triangle
   * turned point-down. The lobes sit on the triangle's wide edge, so the
   * three read as one shape from the pavement, and it is built once because
   * the fascia and the blade carry the same mark.
   *
   * `turn` is the face it is drawn on: nought for a mark facing the road,
   * a quarter turn for the blade, which faces along the pavement. The lobes
   * are laid out across whichever of the two that is.
   */
  const heartOn = (
    at: Local,
    size: number,
    turn: number,
    thick: number,
  ): readonly KitInstance[] => {
    const lobe = (side: number): Local =>
      turn === 0
        ? { u: at.u + side * size * 0.21, y: at.y + size * 0.1, v: at.v }
        : { u: at.u, y: at.y + size * 0.1, v: at.v + side * size * 0.21 };
    return [
      piece(
        'wedge',
        mend,
        { u: at.u, y: at.y - size * 0.16, v: at.v },
        { sx: size * 0.86, sy: size * 0.66, sz: thick },
        MEND_COLOURS.heart,
        Math.PI,
        turn,
      ),
      ...[-1, 1].map((side) =>
        piece(
          'dome',
          mend,
          lobe(side),
          { sx: size * 0.54, sy: size * 0.54, sz: thick * 1.2 },
          MEND_COLOURS.heart,
          0,
          turn,
        ),
      ),
    ];
  };

  /*
   * The roundel: a pale plate on the canopy's fascia over the door, with
   * the heart proud of it. On the fascia rather than the wall because that
   * is the band of the front a phone held sideways actually sees.
   */
  const fascia = wall + f.canopyReach + f.valanceProud;
  const markAt = f.canopyAt - f.valanceDrop / 2;
  const mark = [
    piece(
      'sign',
      mend,
      { u: 0, y: markAt, v: fascia + 0.04 },
      { sx: f.roundel, sy: f.roundel, sz: 0.08 },
      MEND_COLOURS.mint,
    ),
    ...heartOn({ u: 0, y: markAt, v: fascia + 0.12 }, f.heart, 0, 0.06),
  ];

  /*
   * The blade, past the canopy's end at the kerb: a plate turned across the
   * pavement with a heart on each face, so it is read coming either way
   * along the Row.
   */
  const bladeU = width / 2 + f.bladePast;
  const bladeV = wall + f.bladeOut;
  const across = Math.PI / 2;
  const blade = [
    piece(
      'post',
      mend,
      { u: bladeU, y: f.bladePost / 2, v: bladeV },
      { sx: 0.24, sy: f.bladePost, sz: 0.24 },
      MEND_COLOURS.scrubsDeep,
    ),
    piece(
      'sign',
      mend,
      { u: bladeU, y: f.bladeAt, v: bladeV },
      { sx: f.blade, sy: f.blade, sz: 0.14 },
      MEND_COLOURS.mint,
      0,
      across,
    ),
    ...[-1, 1].flatMap((face) =>
      heartOn(
        { u: bladeU + face * 0.09, y: f.bladeAt, v: bladeV },
        f.bladeHeart,
        across,
        0.06,
      ),
    ),
  ];

  return [canopy, valance, ...posts, ...doors, ...mark, ...blade];
}

/**
 * Where a raccoon arriving at the Mend's front is put down, and which way
 * he looks: on the paving under the canopy's near corner, with the door,
 * the heart and the blade in front of him.
 *
 * Measured in the same wall-local frame the front is built in, so it cannot
 * drift from the building the way a typed-in coordinate does.
 */
export function mendFrontStand(
  layout: DistrictLayout,
): { readonly x: number; readonly z: number; readonly facing: number } | null {
  const mend = layout.buildings.find((building) => building.landmarkId === 'the-mend');
  if (mend === undefined) return null;
  const angle = rotationOf(mend.facing);
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  const u = MEND_FRONT.standAlong;
  const v = mend.depth / 2 + MEND_FRONT.standOut;
  return {
    x: mend.x + u * cos + v * sin,
    z: mend.z - u * sin + v * cos,
    /* Back at the wall he has just been put down in front of. */
    facing: angle + Math.PI,
  };
}
