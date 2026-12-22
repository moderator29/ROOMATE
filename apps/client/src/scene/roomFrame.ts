/**
 * Indoors, the frame is the room.
 *
 * The house camera looks in from one corner over walls cut to a lip. Aimed
 * straight at a raccoon by the outside wall — in bed against it, at a
 * window — half the frame went past the room: down the building's own
 * storeys to the pavement, the facade and its windows filling the left
 * third. The founder's direction is that a bedroom shot frames the bedroom.
 *
 * So the aim is slid back towards the room, along the screen's own axes,
 * until the floor the lens sees at the sides and the near edge is the
 * room's floor. In a room wider than the frame it is held to a share of
 * the half-frame, so the raccoon never leaves the screen to make room for
 * the room; a room narrower than the frame is centred, which keeps him in
 * it because he is in the room. The far side is never pulled: the far
 * walls stand full height and close the view by themselves.
 */

import { ROOM_FRAME } from '@roomate/content';

export interface RoomBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface RoomFrameLens {
  readonly distance: number;
  readonly pitchDegrees: number;
  readonly yawDegrees: number;
  readonly fovDegrees: number;
  readonly aspect: number;
}

const DEG = Math.PI / 180;

/** A room's plan, as interiors write it: x and z spans in metres. */
export interface RoomSpan {
  readonly x: readonly [number, number];
  readonly z: readonly [number, number];
  /**
   * The room's own ceiling, in metres off its floor, when it is not the
   * kit's: a double-height hall, an attic. The camera keeps its lens under
   * whatever the room says, so a taller room gives it more room and a lower
   * one is never looked at through its own ceiling.
   */
  readonly ceiling?: number;
}

/** The ceiling over a point: the room's own if it names one, the place's usual otherwise. */
export function ceilingAt(
  rooms: readonly RoomSpan[] | undefined,
  x: number,
  z: number,
  usual: number,
): number {
  const room = rooms?.find((r) => x >= r.x[0] && x <= r.x[1] && z >= r.z[0] && z <= r.z[1]);
  return room?.ceiling ?? usual;
}

/**
 * The room the raccoon is standing in, as bounds. The frame is that room,
 * not the whole flat: a bedroom shot is the bedroom.
 */
export function roomBoundsAt(
  rooms: readonly RoomSpan[],
  x: number,
  z: number,
): RoomBounds | undefined {
  const room = rooms.find((r) => x >= r.x[0] && x <= r.x[1] && z >= r.z[0] && z <= r.z[1]);
  return room === undefined
    ? undefined
    : { minX: room.x[0], maxX: room.x[1], minZ: room.z[0], maxZ: room.z[1] };
}

/**
 * A room narrower than the frame is centred outright: he is in the room and
 * the room is in the frame, so he is too. A wider one slides only so far.
 */
function slide(at: number, lo: number, hi: number, limit: number): number {
  if (lo > hi) return (lo + hi) / 2;
  const wanted = Math.min(Math.max(at, lo), hi);
  return at + Math.max(-limit, Math.min(limit, wanted - at));
}

/** The aim, moved so the frame shows the room rather than past it. */
export function keepRoomInFrame(
  look: { readonly x: number; readonly z: number },
  room: RoomBounds,
  lens: RoomFrameLens,
): { x: number; z: number } {
  const yaw = lens.yawDegrees * DEG;
  const pitch = lens.pitchDegrees * DEG;
  const halfV = (lens.fovDegrees * DEG) / 2;
  /* The camera sits at +offset from the aim, so it looks along -offset. */
  const towardCamera = { x: Math.sin(yaw), z: Math.cos(yaw) };
  const right = { x: towardCamera.z, z: -towardCamera.x };
  const corners = [
    [room.minX, room.minZ],
    [room.maxX, room.minZ],
    [room.minX, room.maxZ],
    [room.maxX, room.maxZ],
  ] as const;
  const across = corners.map(([x, z]) => x * right.x + z * right.z);
  const near = Math.max(...corners.map(([x, z]) => x * towardCamera.x + z * towardCamera.z));

  /* The floor the lens sees either side of the aim, and in front of it. */
  const half = lens.distance * Math.tan(halfV) * lens.aspect;
  const height = lens.distance * Math.sin(pitch);
  const bottomRay = pitch + halfV;
  const back =
    bottomRay >= Math.PI / 2
      ? 0
      : Math.max(0, lens.distance * Math.cos(pitch) - height / Math.tan(bottomRay));

  const r = look.x * right.x + look.z * right.z;
  const n = look.x * towardCamera.x + look.z * towardCamera.z;
  const r2 = slide(
    r,
    Math.min(...across) + half,
    Math.max(...across) - half,
    half * ROOM_FRAME.hold,
  );
  const n2 = n - Math.max(0, Math.min(n + back - near, back * ROOM_FRAME.nearHold));
  return {
    x: r2 * right.x + n2 * towardCamera.x,
    z: r2 * right.z + n2 * towardCamera.z,
  };
}

/**
 * Indoors, how far in the camera comes so a small room fills the frame
 * rather than sitting in the middle of the building's outside: a share of
 * the stop's distance, never under `ROOM_FRAME.fitMin`, never over 1.
 */
export function roomFitScale(room: RoomBounds, lens: RoomFrameLens): number {
  const yaw = lens.yawDegrees * DEG;
  const right = { x: Math.cos(yaw), z: -Math.sin(yaw) };
  const across = [
    room.minX * right.x + room.minZ * right.z,
    room.maxX * right.x + room.minZ * right.z,
    room.minX * right.x + room.maxZ * right.z,
    room.maxX * right.x + room.maxZ * right.z,
  ];
  const roomHalf = (Math.max(...across) - Math.min(...across)) / 2 + ROOM_FRAME.fitSpare;
  const half = lens.distance * Math.tan((lens.fovDegrees * DEG) / 2) * lens.aspect;
  return Math.min(1, Math.max(ROOM_FRAME.fitMin, roomHalf / half));
}
