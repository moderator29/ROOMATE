/**
 * What the rooms of this process were started with. Set once, by the
 * program that starts the server, from its environment; a room reads it
 * when it opens. Everything is off until said.
 */

export interface RoomSwitches {
  /** `ROOM_SERVER_FLATMATES=1`: a flat's room simulates its flatmates (`flatmates.ts`). */
  readonly flatmates: boolean;
}

let switches: RoomSwitches = { flatmates: false };

export function roomSwitches(): RoomSwitches {
  return switches;
}

export function setRoomSwitches(next: RoomSwitches): void {
  switches = next;
}
