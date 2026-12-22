/**
 * The client's side of the household a flat's room keeps: whether the room is
 * the one that pays for a day, and what it has paid this player.
 *
 * With no room, or in a room that only keeps notes, `live` is false and the
 * device pays for its own day exactly as it does in a build with no server.
 */

import { HOUSEHOLD_MESSAGE, dayDoneSchema } from '@roomate/shared';

/** The little of a Colyseus room this file uses, so a test can stand in for one. */
export interface HouseholdRoom {
  readonly state: unknown;
  onMessage(type: string, callback: (payload: unknown) => void): unknown;
}

interface RawState {
  readonly household?: { readonly live?: boolean };
}

export class HouseholdClient {
  #room: HouseholdRoom | null = null;
  #bonusPaidMinor = 0;

  /** Follow this room, or none. The connection calls it on join and on leave. */
  bind(room: HouseholdRoom | null): void {
    this.#room = room;
    room?.onMessage(HOUSEHOLD_MESSAGE.dayDone, (payload) => {
      if (this.#room !== room) return;
      const done = dayDoneSchema.safeParse(payload);
      if (done.success && done.data.paid) this.#bonusPaidMinor += done.data.amountMinor;
    });
  }

  /** True when the room in hand pays the day's bonus, so this device must not. */
  get live(): boolean {
    return (this.#room?.state as RawState | null | undefined)?.household?.live === true;
  }

  /**
   * The day bonuses rooms have put in this player's purse that no day's
   * report has counted yet, whichever room it was. Taking them counts them:
   * a bonus is reported once, even if the player left the flat in between.
   */
  takeBonusPaidMinor(): number {
    const paid = this.#bonusPaidMinor;
    this.#bonusPaidMinor = 0;
    return paid;
  }
}

/** The game's one household client. `HouseConnection` binds it to the room it is in. */
export const roomHousehold = new HouseholdClient();
