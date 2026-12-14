/**
 * The hotel desk and the roof bar, decided here (`docs/design/LEISURE.md` §5).
 *
 * What arrives from a client is a hotel, a room type, a number of nights or
 * a menu item, and a request id — never a price, never a room number. The
 * pure rules (`checkIn`, `pourAtHotelBar`) price it from content, pick the room
 * from what is free across this room's guests, and debit the wallet; nothing
 * is written and nothing is announced until they said yes.
 *
 * The calendar is the room's own (`roomSimClock`), for the reason the box
 * office gives: a clock a client reports is a clock a client can wind back.
 */

import {
  checkIn,
  pourAtHotelBar,
  type HotelStay,
  type SimClock,
  type Wallet,
} from '@roomate/sim';
import type {
  BarServedMessage,
  StayCheckedInMessage,
  StayRefusedMessage,
} from '@roomate/shared';

export interface DeskInput {
  readonly wallet: Wallet;
  /** This player's stays. */
  readonly stays: readonly HotelStay[];
  /** Every stay held in this room, for which rooms are already taken. */
  readonly roomStays: readonly HotelStay[];
  readonly hotelId: string;
  readonly roomType: string;
  readonly nights: number;
  readonly requestId: string;
  readonly clock: SimClock;
}

export type DeskAnswer =
  | {
      readonly ok: true;
      readonly wallet: Wallet;
      readonly stays: readonly HotelStay[];
      readonly message: StayCheckedInMessage;
    }
  | { readonly ok: false; readonly message: StayRefusedMessage };

/** Check one guest in, or say why not. Pure: the room writes what this returns. */
export function deskCheckIn(input: DeskInput): DeskAnswer {
  const done = checkIn({
    wallet: input.wallet,
    stays: input.stays,
    hotelStays: input.roomStays.filter((stay) => stay.hotelId === input.hotelId),
    hotelId: input.hotelId,
    roomType: input.roomType,
    nights: input.nights,
    at: { day: input.clock.day, minuteOfDay: input.clock.minuteOfDay },
    requestId: input.requestId,
  });
  if (!done.ok) {
    return {
      ok: false,
      message: {
        requestId: input.requestId,
        code: done.code,
        reason: done.reason,
        shortByMinor: done.shortMinor,
      },
    };
  }
  return {
    ok: true,
    wallet: done.wallet,
    stays: done.stays,
    message: {
      requestId: input.requestId,
      hotelId: done.stay.hotelId,
      roomNumber: done.stay.roomNumber,
      fromDay: done.stay.fromDay,
      nights: done.stay.nights,
      paidMinor: done.repeat ? 0 : done.stay.paidMinor,
      leftMinor: done.wallet.balanceMinor,
    },
  };
}

export interface BarInput {
  readonly wallet: Wallet;
  readonly served: readonly string[];
  readonly hotelId: string;
  readonly itemId: string;
  readonly requestId: string;
  readonly clock: SimClock;
}

export type BarAnswer =
  | {
      readonly ok: true;
      readonly wallet: Wallet;
      readonly served: readonly string[];
      readonly message: BarServedMessage;
    }
  | { readonly ok: false; readonly message: StayRefusedMessage };

/** Serve one order, or say why not. */
export function barServe(input: BarInput): BarAnswer {
  const done = pourAtHotelBar({
    wallet: input.wallet,
    hotelId: input.hotelId,
    itemId: input.itemId,
    at: { day: input.clock.day, minuteOfDay: input.clock.minuteOfDay },
    requestId: input.requestId,
    served: input.served,
  });
  if (!done.ok) {
    return {
      ok: false,
      message: {
        requestId: input.requestId,
        code: done.code,
        reason: done.reason,
        shortByMinor: done.shortMinor,
      },
    };
  }
  return {
    ok: true,
    wallet: done.wallet,
    served: done.repeat ? input.served : [...input.served, input.requestId].slice(-64),
    message: {
      requestId: input.requestId,
      itemId: done.item.id,
      paidMinor: done.paidMinor,
      leftMinor: done.wallet.balanceMinor,
    },
  };
}
