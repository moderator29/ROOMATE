/**
 * The flight's camera: which framing is up at each moment, and where it
 * stands (`FLIGHT_RIDE_LENS`). Pure, so a still at any second is the same
 * still every time.
 */

import {
  AIRLINER_CABIN as C,
  CABIN_ENTRY,
  CABIN_FORWARD_Z,
  FLIGHT_RIDE_LENS as L,
  cabinRowZ,
  cabinSeatX,
  flightSeatPlaces,
  type FlightRideShotId,
} from '@roomate/content';
import { flightRideBeats, type FlightRideFrame } from '@roomate/sim';
import { wallX } from '../cabinKit.ts';

export interface FlightLens {
  readonly eye: readonly [number, number, number];
  readonly at: readonly [number, number, number];
  readonly fov: number;
}

/** The framing for this moment of the ride. */
export function flightShot(
  frame: FlightRideFrame,
  seconds: number,
  row: number,
  seat: number,
): FlightRideShotId {
  const b = flightRideBeats(row, seat);
  const t = seconds;
  switch (frame.phase) {
    case 'boarding':
      return t < b.inAisle ? 'bridge' : 'aisle';
    case 'sitting':
      return 'seat';
    case 'belting':
      return 'belt';
    case 'taxi':
      return t < b.signOn + 2.2 ? 'sign' : 'seat';
    case 'takeoff':
      return 'seat';
    case 'climb':
      return t < b.signOff - 1.6 ? 'window' : 'sign';
    case 'cruise': {
      const into = t - b.signOff;
      if (into < 1.6) return 'sign';
      const turn = Math.floor((into - 1.6) / L.cruiseHold) % 3;
      return turn === 0 ? 'cabin' : turn === 1 ? 'seat' : 'window';
    }
    case 'descent':
      return t < b.descent + 2.2 ? 'sign' : 'seat';
    case 'landing':
      return t < b.touchdown + 1.6 ? 'window' : 'seat';
    case 'taxi-in':
      return t >= b.gate - 0.2 ? 'sign' : 'seat';
    case 'unbelting':
      return 'belt';
    case 'rising':
      return 'seat';
    case 'leaving':
    case 'done':
      return t < b.out ? 'leave' : 'bridge';
  }
}

/** Seats 2 and 3 are on the aisle (`cabinSeatX`). */
export function isAisleSeat(seat: number): boolean {
  return seat === 2 || seat === 3;
}

/** Where a framing stands for this moment, in the cabin's frame. */
export function flightLens(
  shot: FlightRideShotId,
  frame: FlightRideFrame,
  row: number,
  seat: number,
): FlightLens {
  const p = frame.player;
  const x = cabinSeatX(seat);
  const z = cabinRowZ(row) + C.sitForward;
  const side = seat < 3 ? 1 : -1;
  const places = flightSeatPlaces(row, seat);
  const frontZ = places.bulkhead[1];
  switch (shot) {
    case 'bridge':
      return {
        eye: [L.bridge.x, L.bridge.y, CABIN_ENTRY.doorZ + L.bridge.dz],
        at: [Math.max(p.x, 0.4), L.bridge.aimY, p.z],
        fov: L.bridge.fov,
      };
    case 'aisle': {
      /* Behind him down the aisle, turned to his face as he comes. */
      const along = Math.min(p.z, frontZ);
      return {
        eye: [0, L.aisle.y, Math.max(along - L.aisle.back, cabinRowZ(C.rows - 1))],
        at: [p.x * 0.5, L.aisle.aimY, along],
        fov: L.aisle.fov,
      };
    }
    case 'leave': {
      /* Ahead of him up the aisle, turned back to his face. */
      const along = Math.min(p.z, frontZ);
      return {
        eye: [0, L.aisle.y, Math.min(along + L.aisle.back, frontZ + 0.2)],
        at: [p.x * 0.5, L.aisle.aimY, along],
        fov: L.aisle.fov,
      };
    }
    case 'seat':
      if (isAisleSeat(seat)) {
        return {
          eye: [
            -side * (C.aisle / 2) * L.seatAisle.across,
            L.seatAisle.y,
            Math.min(z + L.seatAisle.ahead, frontZ),
          ],
          at: [x, L.seatAisle.aimY, z],
          fov: L.seatAisle.fov,
        };
      }
      return {
        eye: [x * L.seat.towardSeat, L.seat.y, Math.min(z + L.seat.ahead, frontZ)],
        at: [x, L.seat.aimY, z],
        fov: L.seat.fov,
      };
    case 'belt': {
      /*
       * In the aisle: on his side of it for a seat further in, further ahead
       * if still too close, so the lens is never in his head; across it for
       * the seat beside it, in his legroom behind the seat ahead's shell.
       */
      const beside = isAisleSeat(seat);
      const eyeX = beside ? -side * (C.aisle / 2) * L.belt.across : side * L.belt.aisleX;
      const eye: readonly [number, number, number] = [
        eyeX,
        beside ? L.belt.acrossY : L.belt.y,
        beside
          ? z + L.belt.acrossAhead
          : z + L.belt.ahead + Math.max(0, L.belt.clearM - Math.abs(x - eyeX)),
      ];
      const at: readonly [number, number, number] = [
        x,
        beside ? L.belt.acrossAimY : L.belt.aimY,
        z + L.belt.aimAhead,
      ];
      const far = Math.hypot(eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]);
      const fov = (2 * Math.atan(L.belt.frameM / 2 / far) * 180) / Math.PI;
      return { eye, at, fov: Math.min(L.belt.fov, Math.max(L.belt.minFov, fov)) };
    }
    case 'sign': {
      /* From his seat, up at the sign over the row ahead. */
      const at: readonly [number, number, number] =
        row === 0 ? [0, 2.04, CABIN_FORWARD_Z] : [side * 1.28, 1.6, cabinRowZ(row - 1) + 0.3];
      return { eye: [x * 0.8, L.sign.y, z + L.sign.ahead], at, fov: L.sign.fov };
    }
    case 'window': {
      const wx = side * (wallX(C.windowY) - 0.05);
      return {
        eye: [x - side * L.window.inward, L.window.y, z + L.window.ahead],
        at: [wx, C.windowY, cabinRowZ(row) + 0.3],
        fov: L.window.fov,
      };
    }
    case 'cabin': {
      const trolleyZ = cabinRowZ(C.trolleyRow);
      return {
        eye: [-0.12, L.cabin.y, trolleyZ - L.cabin.rowsBehind],
        at: [0, L.cabin.aimY, trolleyZ + 2],
        fov: L.cabin.fov,
      };
    }
  }
}
