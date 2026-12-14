/**
 * A venue front's own frame: where its door is and which way it faces.
 *
 * Every kit piece is placed in front coordinates, `along` the face (to the
 * right when standing in the street looking at the door), `up` from the
 * pavement and `out` into the street, so a sign written once fits any face
 * of any building. Lane 10's kit or Lane 2's placement can move a building
 * and every sign follows.
 */

import { QUARTER_BUILDINGS, type Face, type VenueFront } from '@roomate/content';

export interface FrontFrame {
  /** The door's centre on the wall, at pavement level. */
  readonly x: number;
  readonly z: number;
  /** Turn about Y that makes a plane face out into the street. */
  readonly rotationY: number;
  /** Unit vector out of the wall. */
  readonly nx: number;
  readonly nz: number;
  /** Unit vector along the wall, to the right as seen from the street. */
  readonly tx: number;
  readonly tz: number;
  /** Width of the venue's front along the wall. */
  readonly width: number;
}

const FACING: Readonly<Record<Face, { rotationY: number; nx: number; nz: number }>> = {
  south: { rotationY: 0, nx: 0, nz: 1 },
  north: { rotationY: Math.PI, nx: 0, nz: -1 },
  east: { rotationY: Math.PI / 2, nx: 1, nz: 0 },
  west: { rotationY: -Math.PI / 2, nx: -1, nz: 0 },
};

export function frontFrame(front: VenueFront): FrontFrame | undefined {
  const building = QUARTER_BUILDINGS.find((b) => b.id === front.buildingId);
  if (building === undefined) return undefined;
  const facing = FACING[front.face];
  const wall: Record<Face, number> = {
    south: building.z[1],
    north: building.z[0],
    east: building.x[1],
    west: building.x[0],
  };
  const alongX = front.face === 'south' || front.face === 'north';
  return {
    x: alongX ? front.door : wall[front.face],
    z: alongX ? wall[front.face] : front.door,
    rotationY: facing.rotationY,
    nx: facing.nx,
    nz: facing.nz,
    /* Right-hand as seen from the street, which is a plane's own +x after the turn. */
    tx: facing.nz,
    tz: -facing.nx,
    width: front.width,
  };
}

/** A point in front coordinates, as world `[x, y, z]`. */
export function atFront(
  frame: FrontFrame,
  along: number,
  up: number,
  out: number,
): [number, number, number] {
  return [
    frame.x + frame.tx * along + frame.nx * out,
    up,
    frame.z + frame.tz * along + frame.nz * out,
  ];
}
