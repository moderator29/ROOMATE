/**
 * The flight's camera: which framing is up at each moment, and where it
 * stands (`FLIGHT_RIDE_LENS`). Pure, so a still at any second is the same
 * still every time.
 */

import {
  AIRLINER_CABIN as C,
  CABIN_ENTRY,
  FLIGHT_RIDE_LENS as L,
  cabinClassOf,
  cabinRowZ,
  cabinSeatX,
  flightSeatPlaces,
  type FlightRideShotId,
} from '@roomate/content';
import { flightRideBeats, type FlightRideFrame } from '@roomate/sim';
import { wallX } from '../cabinKit.ts';

type Vec = readonly [number, number, number];

export interface FlightLens {
  readonly eye: readonly [number, number, number];
  readonly at: readonly [number, number, number];
  readonly fov: number;
}

/** A phone held upright, wide over high: what a framing is cut for unless it is told. */
const UPRIGHT = 390 / 844;

type Place = 'window' | 'middle' | 'aisle';

function placeOf(seat: number): Place {
  if (isAisleSeat(seat)) return 'aisle';
  return seat === 1 || seat === 4 ? 'middle' : 'window';
}

/** Where the window of his row is looked out of, or null where only the wall would be seen. */
function windowView(
  row: number,
  seat: number,
  aspect: number,
): { x: number; y: number; ahead: number; towardsHim: number; fov: number } | null {
  const down = C.blindPattern[(row * 3 + (seat < 3 ? 0 : 5)) % C.blindPattern.length] ?? 0;
  if (down > L.window.mostBlind || (C.exitRows as readonly number[]).includes(row)) return null;
  return (aspect > 1 ? L.window.wide : L.window.upright)[placeOf(seat)];
}

/** The framing for this moment of the ride. */
export function flightShot(
  frame: FlightRideFrame,
  seconds: number,
  row: number,
  seat: number,
  aspect: number = UPRIGHT,
): FlightRideShotId {
  const b = flightRideBeats(row, seat);
  const t = seconds;
  const out: FlightRideShotId = windowView(row, seat, aspect) === null ? 'face' : 'window';
  switch (frame.phase) {
    case 'boarding':
      return t < b.inAisle ? 'bridge' : 'aisle';
    case 'sitting':
      return 'seat';
    case 'belting':
    case 'unbelting':
      return 'belt';
    case 'taxi':
      return 'seat';
    case 'takeoff':
      return 'face';
    case 'climb':
      return t < b.liftOff + L.windowSeconds ? out : 'seat';
    case 'cruise': {
      const into = t - b.service;
      if (into < 0) return 'seat';
      if (into < L.cabinSeconds) return aspect > 1 ? 'face' : 'cabin';
      return Math.floor((into - L.cabinSeconds) / L.cruiseHold) % 2 === 0 ? 'face' : 'seat';
    }
    case 'descent':
      return t < b.flare ? 'seat' : 'face';
    case 'landing':
      return t < b.touchdown + L.landingSeconds ? out : 'face';
    case 'taxi-in':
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

/** Whether a wall stands where the seat ahead would: the bulkhead, or a class's first row. */
function behindWall(row: number): boolean {
  return row === 0 || cabinClassOf(row) !== cabinClassOf(row - 1);
}

/**
 * Down at his face over the seat ahead (`FLIGHT_RIDE_LENS.over`), opened as
 * far as the screen needs: a narrow one more, so his cheeks are both in it.
 */
function overLens(shot: 'seat' | 'face', row: number, seat: number, aspect: number): FlightLens {
  const O = L.over;
  const by = placeOf(seat);
  const side = seat < 3 ? 1 : -1;
  const x = cabinSeatX(seat);
  const z = cabinRowZ(row) + C.sitForward;
  const near = aspect > 1 && by === 'window' && shot === 'seat';
  const across = near ? O.wideByWindow : O.across[shot][by];
  const eye: Vec = [x - side * across, O.y, z + (behindWall(row) ? O.shortOf : O.ahead)];
  const at: Vec = [x, O.aimY, z + O.aimAhead];
  const far = Math.hypot(eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]);
  const open = (O.frameM / 2 / far) * Math.max(1.15, 1 / Math.max(aspect, 0.6));
  return { eye, at, fov: Math.min(O.maxFov, (2 * Math.atan(open) * 180) / Math.PI) };
}

/** Where a framing stands for this moment, in the cabin's frame. */
export function flightLens(
  shot: FlightRideShotId,
  frame: FlightRideFrame,
  row: number,
  seat: number,
  aspect: number = UPRIGHT,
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
    case 'face':
      return overLens(shot, row, seat, aspect);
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
      const fov = (2 * Math.atan((aspect > 1 ? L.belt.wideFrameM : L.belt.frameM) / 2 / far) * 180) / Math.PI;
      return { eye, at, fov: Math.min(L.belt.fov, Math.max(L.belt.minFov, fov)) };
    }
    case 'window': {
      const view = windowView(row, seat, aspect);
      if (view === null) return overLens('face', row, seat, aspect);
      const pane: Vec = [side * wallX(C.windowY), C.windowY, cabinRowZ(row) + 0.3];
      const him: Vec = [x, L.over.aimY, z];
      const between = (k: 0 | 1 | 2): number => pane[k] + (him[k] - pane[k]) * view.towardsHim;
      return {
        eye: [side * view.x, view.y, cabinRowZ(row) + view.ahead],
        at: [between(0), between(1), between(2)],
        fov: view.fov,
      };
    }
    case 'cabin': {
      const trolleyZ = cabinRowZ(C.trolleyRow);
      return {
        eye: [-0.12, L.cabin.y, trolleyZ - L.cabin.behind],
        at: [0, L.cabin.aimY, trolleyZ + L.cabin.ahead],
        fov: L.cabin.fov,
      };
    }
  }
}

/** Where he looks: up at the sign as it changes, out of the window, or towards the aisle. */
export function flightLook(
  shot: FlightRideShotId,
  seconds: number,
  row: number,
  seat: number,
): { readonly x: number; readonly y: number; readonly z: number } | null {
  if (shot !== 'seat' && shot !== 'face' && shot !== 'window') return null;
  const b = flightRideBeats(row, seat);
  const side = seat < 3 ? 1 : -1;
  const x = cabinSeatX(seat);
  const z = cabinRowZ(row) + C.sitForward;
  const changed = [b.signOn, b.signOff, b.descent, b.gate];
  if (changed.some((at) => seconds >= at && seconds < at + L.signGlance))
    return { x: x - side * L.look.up[0], y: L.look.up[1], z: z + L.look.up[2] };
  if (shot === 'window') return { x: side * wallX(C.windowY), y: C.windowY, z: z + 0.2 };
  const across = shot === 'seat' ? L.look.aisle[0] : -L.look.aisle[0] * L.look.otherShare;
  return { x: x - side * across, y: L.look.aisle[1], z: z + L.look.aisle[2] };
}
