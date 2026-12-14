/**
 * The door and the bar, decided here: the rest of a night out's money path
 * after the box office (`nightTickets.ts`).
 *
 * What arrives is a venue's name, a menu line's id and a request id, never
 * a price. The door runs the sim's `admitGuest` (its rules, then the door
 * price from content through the room's wallet, once a night); the bar runs
 * `orderAtBar`, and only for a guest the door let in tonight. Nothing is
 * written until the rule said yes, and a request id answered once is
 * answered the same way again without moving anything.
 *
 * The door judges what the server knows: the clock, how full the room is,
 * the tickets this player holds, and the outfit the client reports (dress
 * can only turn a guest away, never make the night cheaper). Needs live on
 * the device, so the server does not refuse anyone as too tired.
 */

import { NIGHT_LINES, nightVenueById } from '@roomate/content';
import {
  admissionKey,
  admitGuest,
  occupancyAt,
  orderAtBar,
  venueNightAt,
  type NightTicket,
  type SimClock,
  type Wallet,
} from '@roomate/sim';
import type {
  DrinkRefusedMessage,
  DrinkServedMessage,
  VenueEnteredMessage,
  VenueRefusedMessage,
} from '@roomate/shared';

export interface DoorInput {
  readonly wallet: Wallet;
  readonly admissions: readonly string[];
  readonly tickets: readonly NightTicket[];
  readonly venueId: string;
  readonly wearing: readonly string[];
  readonly requestId: string;
  readonly clock: SimClock;
  readonly seed: number;
}

export type DoorOutcome =
  | {
      readonly ok: true;
      readonly wallet: Wallet;
      readonly admissions: readonly string[];
      readonly message: VenueEnteredMessage;
    }
  | { readonly ok: false; readonly message: VenueRefusedMessage };

export function atTheDoor(input: DoorInput): DoorOutcome {
  const { venueId, requestId } = input;
  const venue = nightVenueById(venueId);
  if (venue === undefined) {
    return {
      ok: false,
      message: { requestId, venueId, code: 'unknown', line: NIGHT_LINES.shut, shortByMinor: 0 },
    };
  }
  const night = venueNightAt(venueId, input.clock, input.seed);
  const result = admitGuest({
    venue,
    guest: {
      wearing: input.wearing,
      energy: 100,
      sanity: 100,
      groupSize: 1,
      tickets: input.tickets,
    },
    wallet: input.wallet,
    admissions: input.admissions,
    clock: input.clock,
    night,
    occupancy: occupancyAt(venue, input.clock, night?.event !== undefined),
  });
  if (!result.ok) {
    return {
      ok: false,
      message: {
        requestId,
        venueId,
        code: result.code,
        line: result.line,
        shortByMinor: result.code === 'short' ? result.shortMinor : 0,
      },
    };
  }
  return {
    ok: true,
    wallet: result.wallet,
    admissions: result.admissions,
    message: {
      requestId,
      venueId,
      line: result.line,
      paidMinor: result.paidMinor,
      leftMinor: result.wallet.balanceMinor,
    },
  };
}

export interface BarInput {
  readonly wallet: Wallet;
  readonly admissions: readonly string[];
  readonly venueId: string;
  readonly lineId: string;
  readonly requestId: string;
  readonly clock: SimClock;
  readonly seed: number;
}

export type BarOutcome =
  | { readonly ok: true; readonly wallet: Wallet; readonly message: DrinkServedMessage }
  | { readonly ok: false; readonly message: DrinkRefusedMessage };

export function atTheBar(input: BarInput): BarOutcome {
  const { venueId, lineId, requestId } = input;
  const refuse = (
    code: DrinkRefusedMessage['code'],
    reason: string,
    shortByMinor = 0,
  ): BarOutcome => ({
    ok: false,
    message: { requestId, venueId, lineId, code, reason, shortByMinor },
  });
  const venue = nightVenueById(venueId);
  if (venue === undefined) return refuse('unknown', NIGHT_LINES.notOnMenu);
  const night = venueNightAt(venueId, input.clock, input.seed);
  if (night === undefined) return refuse('bar-shut', NIGHT_LINES.barShut);
  /* The bar serves the people inside: the door has to have let you in tonight. */
  if (!input.admissions.includes(admissionKey(venueId, night.window.day))) {
    return refuse('not-in', NIGHT_LINES.notIn);
  }
  const result = orderAtBar(input.wallet, venue, lineId, input.clock);
  if (!result.ok) return refuse(result.code, result.reason, result.shortMinor);
  return {
    ok: true,
    wallet: result.wallet,
    message: {
      requestId,
      venueId,
      lineId,
      paidMinor: result.line.priceMinor,
      leftMinor: result.wallet.balanceMinor,
    },
  };
}
