/**
 * A hotel stay: the quote, the check-in, and the key card on the door.
 *
 * `docs/design/HOTELS.md` §6 and §11, `docs/design/LEISURE.md` §5. Pure:
 * prices and rules are read from `packages/content/src/leisure/stay.ts`, the
 * wallet is handed in and handed back, and nothing here reads a clock of its
 * own. The charge is made first and the stay exists only once it succeeded,
 * so no key card is ever cut for a room nobody paid for.
 *
 * A request id makes a double tap check in once: the same id again returns
 * the stay it already made and moves no money.
 */

import {
  OVERNIGHT_COPY,
  STAY,
  hotelById,
  type HotelId,
  type RoomTypeId,
  type StayRefusal,
} from '@roomate/content';
import { debit, type Wallet, type WalletClock } from '../economy/wallet.js';

export interface HotelStay {
  /** The desk's reference: the hotel, the request, unique per guest. */
  readonly ref: string;
  readonly requestId: string;
  readonly hotelId: HotelId;
  readonly roomType: RoomTypeId;
  readonly roomNumber: string;
  /** The sim day the first night begins. */
  readonly fromDay: number;
  readonly nights: number;
  readonly paidMinor: number;
}

export interface RoomQuote {
  readonly nightMinor: number;
  readonly nights: number;
  readonly roomsMinor: number;
  readonly earlyMinor: number;
  readonly totalMinor: number;
}

export type RoomQuoteResult =
  | { readonly ok: true; readonly quote: RoomQuote }
  | { readonly ok: false; readonly code: StayRefusal };

/** Whether a check-in at this minute of the day comes before the hotel's hour. */
export function isEarlyCheckIn(minuteOfDay: number): boolean {
  const hour = Math.floor((((minuteOfDay % 1440) + 1440) % 1440) / 60);
  return hour >= STAY.checkOutHour && hour < STAY.checkInHour;
}

/**
 * What a stay will cost, line by line, before anything is paid.
 *
 * Refused for a room type the hotel does not have, a type with no room
 * built to hand out, or a number of nights outside one to `STAY.maxNights`.
 */
export function quoteRoom(
  hotelId: string,
  roomType: string,
  nights: number,
  at: WalletClock,
): RoomQuoteResult {
  const hotel = hotelById(hotelId);
  const type = hotel?.rooms.find((candidate) => candidate.id === roomType);
  if (type === undefined) return { ok: false, code: 'unknown' };
  if (type.rooms.length === 0) return { ok: false, code: 'no-rooms' };
  if (!Number.isInteger(nights) || nights < 1 || nights > STAY.maxNights) {
    return { ok: false, code: 'nights' };
  }
  const roomsMinor = type.nightMinor * nights;
  const earlyMinor = isEarlyCheckIn(at.minuteOfDay) ? STAY.earlyCheckInMinor : 0;
  return {
    ok: true,
    quote: {
      nightMinor: type.nightMinor,
      nights,
      roomsMinor,
      earlyMinor,
      totalMinor: roomsMinor + earlyMinor,
    },
  };
}

/** The minute of the sim week the key card stops working: the last morning, at checkout. */
export function stayEndsAt(stay: HotelStay): number {
  return (stay.fromDay + stay.nights) * 1440 + STAY.checkOutHour * 60;
}

/** Sim minutes since day nought, from a wallet clock. */
function minuteOf(at: WalletClock): number {
  return at.day * 1440 + at.minuteOfDay;
}

/** Whether the stay is live at this moment: checked in and not yet past checkout. */
export function stayIsLive(stay: HotelStay, at: WalletClock): boolean {
  const now = minuteOf(at);
  return now >= stay.fromDay * 1440 && now < stayEndsAt(stay);
}

/**
 * Whether a key card opens this room's door now.
 *
 * Only its own room, only while the stay is live. A card from a stay that
 * ended opens nothing, and nor does one for another number.
 */
export function keyOpens(
  stays: readonly HotelStay[],
  hotelId: string,
  roomNumber: string,
  at: WalletClock,
): boolean {
  return stays.some(
    (stay) => stay.hotelId === hotelId && stay.roomNumber === roomNumber && stayIsLive(stay, at),
  );
}

/** The live stay at a hotel, if this guest has one. */
export function liveStayAt(
  stays: readonly HotelStay[],
  hotelId: string,
  at: WalletClock,
): HotelStay | null {
  return stays.find((stay) => stay.hotelId === hotelId && stayIsLive(stay, at)) ?? null;
}

export interface CheckInInput {
  readonly wallet: Wallet;
  /** This guest's stays, any hotel. */
  readonly stays: readonly HotelStay[];
  /** Every live stay at this hotel, anybody's, for which rooms are taken. */
  readonly hotelStays: readonly HotelStay[];
  readonly hotelId: string;
  readonly roomType: string;
  readonly nights: number;
  readonly at: WalletClock;
  readonly requestId: string;
}

export type CheckInResult =
  | {
      readonly ok: true;
      readonly wallet: Wallet;
      readonly stays: readonly HotelStay[];
      readonly stay: HotelStay;
      readonly quote: RoomQuote;
      /** True when this request id had already checked in: nothing moved. */
      readonly repeat: boolean;
    }
  | {
      readonly ok: false;
      readonly code: StayRefusal;
      readonly reason: string;
      readonly shortMinor: number;
    };

const refuse = (code: StayRefusal, shortMinor = 0): CheckInResult => ({
  ok: false,
  code,
  reason: OVERNIGHT_COPY.refusal[code],
  shortMinor,
});

/**
 * Check in at the desk: quote, take the money, cut the card.
 *
 * In order — a repeat of a request already done, a room that does not
 * exist, the nights, a live stay already held here, a free room of the
 * type, and the purse — so the reason given is the first thing to fix.
 */
export function checkIn(input: CheckInInput): CheckInResult {
  const { at, requestId } = input;
  const done = input.stays.find((stay) => stay.requestId === requestId);
  const priced = quoteRoom(input.hotelId, input.roomType, input.nights, at);
  if (done !== undefined && priced.ok) {
    return {
      ok: true,
      wallet: input.wallet,
      stays: input.stays,
      stay: done,
      quote: priced.quote,
      repeat: true,
    };
  }
  if (!priced.ok) return refuse(priced.code);
  if (liveStayAt(input.stays, input.hotelId, at) !== null) return refuse('already-staying');

  const hotel = hotelById(input.hotelId);
  const type = hotel?.rooms.find((candidate) => candidate.id === input.roomType);
  const taken = new Set(
    input.hotelStays.filter((stay) => stayIsLive(stay, at)).map((stay) => stay.roomNumber),
  );
  const roomNumber = type?.rooms.find((number) => !taken.has(number));
  if (hotel === undefined || type === undefined || roomNumber === undefined) {
    return refuse('no-rooms');
  }

  const { quote } = priced;
  const paid = debit(input.wallet, quote.totalMinor, 'spend', `${hotel.name}, ${type.name}`, at);
  if (!paid.ok) return refuse('short', Math.max(0, quote.totalMinor - input.wallet.balanceMinor));

  const stay: HotelStay = {
    ref: `${hotel.id}-${String(at.day)}-${requestId}`,
    requestId,
    hotelId: hotel.id,
    roomType: type.id,
    roomNumber,
    /* A check-in before the morning checkout belongs to last night. */
    fromDay: at.minuteOfDay < STAY.checkOutHour * 60 ? at.day - 1 : at.day,
    nights: input.nights,
    paidMinor: quote.totalMinor,
  };
  return {
    ok: true,
    wallet: paid.wallet,
    stays: [...input.stays, stay],
    stay,
    quote,
    repeat: false,
  };
}
