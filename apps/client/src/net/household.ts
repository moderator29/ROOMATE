/**
 * What a flat's room pays this player for: a clean day, and the chores it
 * watches. One side pays for each, and this is how the device knows which.
 *
 * With no room, or in a room that only keeps notes, the room pays nothing
 * and the device pays for its own day, as it does in a build with no server.
 */

import { HOLD_MESSAGE, HOUSEHOLD_MESSAGE, choreDoneSchema, dayDoneSchema } from '@roomate/shared';

/** What the server has to do with one day's pay. */
export interface ServerPay {
  /** The room in hand pays the day's bonus, so this device must not. */
  readonly paysDay: boolean;
  /** Bonuses it has already put in the player's purse. */
  readonly bonusMinor: number;
  /** The room in hand pays for chores, so this device must not. */
  readonly paysChores: boolean;
  /** Chores a paying room has already judged, paid for or turned down. */
  readonly choresSettled: number;
  /** Wages it has already put in the player's purse. */
  readonly wagesMinor: number;
}

/** The little of a Colyseus room this file uses, so a test can stand in for one. */
export interface HouseholdRoom {
  readonly state: unknown;
  onMessage(type: string, callback: (payload: unknown) => void): unknown;
}

interface RawState {
  readonly household?: { readonly live?: boolean };
  readonly choresLive?: boolean;
}

export class HouseholdClient {
  #room: HouseholdRoom | null = null;
  #bonusMinor = 0;
  #choresSettled = 0;
  #wagesMinor = 0;

  /** Follow this room, or none. The connection calls it on join and on leave. */
  bind(room: HouseholdRoom | null): void {
    this.#room = room;
    room?.onMessage(HOLD_MESSAGE.choreDone, (payload) => {
      if (this.#room !== room || this.#state()?.choresLive !== true) return;
      const done = choreDoneSchema.safeParse(payload);
      if (!done.success) return;
      this.#choresSettled += 1;
      this.#wagesMinor += done.data.amountMinor;
    });
    room?.onMessage(HOUSEHOLD_MESSAGE.dayDone, (payload) => {
      if (this.#room !== room) return;
      const done = dayDoneSchema.safeParse(payload);
      if (done.success) this.#bonusMinor += done.data.amountMinor;
    });
  }

  /**
   * The server's part in the day that has just ended. What it has paid is
   * handed over once, whichever room paid it and whether or not the player
   * is still there: the next day starts from nothing.
   */
  takeDay(): ServerPay {
    const state = this.#state();
    const day: ServerPay = {
      paysDay: state?.household?.live === true,
      bonusMinor: this.#bonusMinor,
      paysChores: state?.choresLive === true,
      choresSettled: this.#choresSettled,
      wagesMinor: this.#wagesMinor,
    };
    this.#bonusMinor = 0;
    this.#choresSettled = 0;
    this.#wagesMinor = 0;
    return day;
  }

  #state(): RawState | null | undefined {
    return this.#room?.state as RawState | null | undefined;
  }
}

/** The game's one household client. `HouseConnection` binds it to the room it is in. */
export const roomHousehold = new HouseholdClient();
