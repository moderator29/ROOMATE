/**
 * What the rooms of this process were started with. Set once, by the
 * program that starts the server, from its environment; a room reads it
 * when it opens. Everything is off until said.
 */

export interface RoomSwitches {
  /** `ROOM_SERVER_FLATMATES=1`: a flat's room simulates its flatmates (`flatmates.ts`). */
  readonly flatmates: boolean;
  /** `ROOM_SERVER_DEVICES=1`: a flat's room keeps what each device is set to. */
  readonly devices: boolean;
  /** `PURSE_SEND_COIN=1`: a player may send Coin to the raccoon in front of them. */
  readonly sendCoin: boolean;
}

let switches: RoomSwitches = { flatmates: false, devices: false, sendCoin: false };

export function roomSwitches(): RoomSwitches {
  return switches;
}

export function setRoomSwitches(next: RoomSwitches): void {
  switches = next;
}
