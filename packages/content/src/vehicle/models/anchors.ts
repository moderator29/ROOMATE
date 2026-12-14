/**
 * The anchors a designed vehicle offers the game (Lane 19 to Lane 12).
 *
 * Lane 12's driving lifecycle needs to know where a raccoon stands to open
 * a door, where the hinge is, where to sit, where each wheel turns and
 * where each lamp is. These are read from the design, never from the mesh,
 * so the sim can use them without a renderer. Axes as in `types.ts`: +Z is
 * the nose, +X the car's left, y = 0 the road, the origin under the middle
 * of the body. `docs/world/VEHICLE-MAKERS.md` §5 is the contract.
 */

import { profile } from './profile.js';
import type { VehicleDesign } from './types.js';

export type Vec3 = readonly [number, number, number];
export type Side = 'left' | 'right';

export interface WheelAnchor {
  readonly id: 'front-left' | 'front-right' | 'rear-left' | 'rear-right';
  /** The hub's centre. */
  readonly at: Vec3;
  readonly radiusM: number;
  readonly widthM: number;
  readonly steers: boolean;
}

export interface SeatAnchor {
  readonly role: 'driver' | 'passenger';
  /** 0 is the front row. */
  readonly row: number;
  /** The hip point: where a sitting raccoon's pelvis goes. */
  readonly hip: Vec3;
}

export interface DoorAnchor {
  readonly side: Side;
  readonly row: number;
  /** The hinge line's foot (front edge of a swing door), on the skin. */
  readonly hinge: Vec3;
  /** The handle, on the skin. */
  readonly handle: Vec3;
  /** Where a raccoon stands to open it: half a metre out from the handle. */
  readonly stand: Vec3;
  readonly opening: VehicleDesign['doors']['opening'];
}

export type LampKind = 'head' | 'tail' | 'brake' | 'indicator-front' | 'indicator-rear' | 'reverse';

export interface LampAnchor {
  readonly kind: LampKind;
  readonly side: Side;
  readonly at: Vec3;
}

export interface VehicleAnchors {
  readonly lengthM: number;
  readonly widthM: number;
  readonly heightM: number;
  /** Where the rear axle is: the pivot a bicycle-model steer turns about. */
  readonly rearAxleZ: number;
  readonly frontAxleZ: number;
  readonly wheels: readonly WheelAnchor[];
  readonly seats: readonly SeatAnchor[];
  readonly doors: readonly DoorAnchor[];
  readonly lamps: readonly LampAnchor[];
}

/** How high a seated hip rides above the cabin floor. */
const HIP_ABOVE_FLOOR_M = 0.26;
/** How far out from the skin a raccoon stands to open a door. */
const STAND_OUT_M = 0.5;
/** A handle sits this far below the waistline and this far ahead of the door's back edge. */
const HANDLE_DROP_M = 0.09;
const HANDLE_IN_M = 0.16;

export function vehicleAnchors(design: VehicleDesign): VehicleAnchors {
  const { dims, cabin, lamps } = design;
  const shoulder = profile(design.body.shoulder);
  const plan = profile(design.body.plan);
  const floor = profile(design.body.floor);
  const rearAxleZ = dims.frontAxleZ - dims.wheelbaseM;
  const halfTrack = dims.trackM / 2;
  const sign = (side: Side): number => (side === 'left' ? 1 : -1);
  const sides: readonly Side[] = ['left', 'right'];

  const wheel = (id: WheelAnchor['id'], x: number, z: number, steers: boolean): WheelAnchor => ({
    id,
    at: [x, dims.wheelRadiusM, z],
    radiusM: dims.wheelRadiusM,
    widthM: dims.tyreWidthM,
    steers,
  });
  const wheels: WheelAnchor[] = [
    wheel('front-left', halfTrack, dims.frontAxleZ, true),
    wheel('front-right', -halfTrack, dims.frontAxleZ, true),
    wheel('rear-left', halfTrack, rearAxleZ, false),
    wheel('rear-right', -halfTrack, rearAxleZ, false),
  ];

  const seats: SeatAnchor[] = [];
  design.seats.forEach((row, index) => {
    const y = cabin.floorY + HIP_ABOVE_FLOOR_M;
    const across = plan.at(row.z) * 0.42;
    const xs = row.kind === 'pair' ? [across, -across] : [across, 0, -across];
    for (const x of xs) {
      const driver = index === 0 && x === across * sign(design.driverSide);
      seats.push({ role: driver ? 'driver' : 'passenger', row: index, hip: [x, y, row.z] });
    }
  });

  const doors: DoorAnchor[] = [];
  const seams = design.doors.seams;
  for (let row = 0; row < seams.length - 1; row += 1) {
    const front = seams[row] ?? 0;
    const back = seams[row + 1] ?? 0;
    for (const side of sides) {
      const s = sign(side);
      const handleZ = back + HANDLE_IN_M;
      const handleY = shoulder.at(handleZ) - HANDLE_DROP_M;
      const skin = plan.at(handleZ);
      doors.push({
        side,
        row,
        hinge: [s * plan.at(front), floor.at(front) + 0.05, front],
        handle: [s * skin, handleY, handleZ],
        stand: [s * (skin + STAND_OUT_M), 0, handleZ],
        opening: design.doors.opening,
      });
    }
  }

  const nose = dims.lengthM / 2;
  const lampsOut: LampAnchor[] = [];
  for (const side of sides) {
    const s = sign(side);
    const head = lamps.head;
    const tail = lamps.tail;
    const headX = s * (head.x - head.widthM / 2);
    const tailX = s * (tail.x - tail.widthM / 2);
    lampsOut.push(
      { kind: 'head', side, at: [headX, head.y, nose] },
      { kind: 'indicator-front', side, at: [s * (head.x - 0.04), head.y, nose] },
      { kind: 'tail', side, at: [tailX, tail.y, -nose] },
      { kind: 'brake', side, at: [tailX, tail.y, -nose] },
      { kind: 'indicator-rear', side, at: [s * (tail.x - 0.04), tail.y, -nose] },
      { kind: 'reverse', side, at: [s * (tail.x - tail.widthM * 0.8), tail.y, -nose] },
    );
  }

  return {
    lengthM: dims.lengthM,
    widthM: dims.widthM,
    heightM: dims.heightM,
    rearAxleZ,
    frontAxleZ: dims.frontAxleZ,
    wheels,
    seats,
    doors,
    lamps: lampsOut,
  };
}
