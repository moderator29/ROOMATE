/**
 * What a stay at the Lantern costs and what the hotel says, as data
 * (`docs/design/LEISURE.md` §5, `docs/design/HOTELS.md` §6 and §11).
 *
 * Every price is in minor units through `coins`, and every rule that reads
 * these numbers lives in `packages/sim/src/stay`. The words are the hotel's
 * own, beside its numbers, the way the Mend keeps its copy: twelve words or
 * fewer a line, never a joke about an amount.
 */

import { coins } from '../money.js';
import type { NeedKey } from '../needs.js';

export type HotelId = 'the-lantern';
export type RoomTypeId = 'double' | 'corner-suite';

export interface RoomTypeDef {
  readonly id: RoomTypeId;
  readonly name: string;
  /** One line on the desk's card. */
  readonly line: string;
  readonly nightMinor: number;
  /**
   * The room numbers of this type the hotel can hand out, in the order the
   * desk offers them. Only rooms with a built interior are listed; a type
   * with none is shown and refused with `shutLine`.
   */
  readonly rooms: readonly string[];
  readonly shutLine?: string;
}

export interface BarItemDef {
  readonly id: string;
  readonly name: string;
  readonly priceMinor: number;
  /** What it does to the raccoon who drinks it. Small, and never a cure. */
  readonly needDeltas: Partial<Record<NeedKey, number>>;
}

export interface HotelDef {
  readonly id: HotelId;
  readonly name: string;
  readonly rooms: readonly RoomTypeDef[];
  readonly bar: readonly BarItemDef[];
}

/** The rules of a stay, shared by every hotel. */
export const STAY = {
  /** Check-in from this sim hour; earlier costs `earlyCheckInMinor`. */
  checkInHour: 15,
  /** The key card stops on the last morning at this hour. */
  checkOutHour: 11,
  earlyCheckInMinor: coins(30),
  /** A stay is one to this many nights. */
  maxNights: 3,
  /** The roof bar's hours, as sim hours; the close is past midnight. */
  barOpensHour: 11,
  barClosesHour: 25,
  /** The pool is open these sim hours; its lights stay on after. */
  poolOpensHour: 7,
  poolClosesHour: 22,
  /** Energy a night in a hotel bed puts back, per sim minute lying in it. */
  bedEnergyPerMinute: 0.16,
  /** Sanity the room's quiet adds per sim minute in bed. A better bed. */
  bedSanityPerMinute: 0.03,
} as const;

export const THE_LANTERN: HotelDef = {
  id: 'the-lantern',
  name: 'The Lantern',
  rooms: [
    {
      id: 'double',
      name: 'Double room',
      line: 'Big bed, city view, a minibar with opinions.',
      nightMinor: coins(480),
      rooms: ['904'],
    },
    {
      id: 'corner-suite',
      name: 'Corner suite',
      line: 'Two rooms, a bath with a view, a person.',
      nightMinor: coins(1200),
      rooms: [],
      shutLine: 'The suites are being repainted. Gold, apparently.',
    },
  ],
  bar: [
    {
      id: 'sparkling-water',
      name: 'Sparkling water',
      priceMinor: coins(6),
      needDeltas: { hunger: 1 },
    },
    {
      id: 'iced-tea',
      name: 'Iced tea, lemon',
      priceMinor: coins(9),
      needDeltas: { hunger: 2, sanity: 2 },
    },
    {
      id: 'lantern-spritz',
      name: 'Lantern spritz',
      priceMinor: coins(18),
      needDeltas: { sanity: 6, social: 3 },
    },
    {
      id: 'club-sandwich',
      name: 'Club sandwich',
      priceMinor: coins(24),
      needDeltas: { hunger: 18 },
    },
  ],
};

export const HOTELS: readonly HotelDef[] = [THE_LANTERN];

export function hotelById(id: string): HotelDef | undefined {
  return HOTELS.find((hotel) => hotel.id === id);
}

/** What the Lantern says. Twelve words or fewer a line; `stay.test.ts` holds it. */
export const LANTERN_COPY = {
  deskPrompt: 'Reception',
  deskTitle: 'The Lantern, reception',
  greeting: [
    'Good evening. Or afternoon. Welcome to the Lantern.',
    'Checking in? Lovely. Lifts are on your right.',
    'Welcome. The pool is on the roof, the bar too.',
  ],
  nights: 'Nights',
  total: 'Total',
  earlyFee: 'Early check-in',
  checkIn: 'Check in',
  short: 'Not enough coins',
  checkedIn: 'Room 904, ninth floor. Your card opens the door.',
  keyChip: 'Room',
  keyKicker: 'Key card',
  barPrompt: 'Roof bar',
  barTitle: 'The roof bar',
  barGreeting: 'What can I get you? The view is free.',
  barClosed: 'Bar shut. Back at eleven, with ice.',
  served: 'Served.',
  sleep: 'Sleep',
  getUp: 'Get up',
  sleeping: 'Asleep in 904. The city hums nine floors down.',
  noKey: 'Your card does not open this door.',
  noStay: 'No key card. Reception is on the ground floor.',
  staffOnly: 'Staff only. Also the porter is having lunch.',
  fireStair: 'Fire stair. Alarmed, and very loud about it.',
  refusal: {
    unknown: 'That room does not exist here.',
    'no-rooms': 'None of those left tonight, sorry.',
    nights: 'One to three nights, please.',
    'already-staying': 'You already have a room. Same key, same bed.',
    short: 'Not enough coins for that.',
    'bar-closed': 'Bar shut. Back at eleven, with ice.',
    'not-on-menu': 'Not on the menu, sadly.',
  },
} as const;

/** Why a desk or a bar said no. The sim names it, the copy says it. */
export type StayRefusal = keyof typeof LANTERN_COPY.refusal;
