/**
 * What a stay at the Overnight costs and what the hotel says, as data
 * (`docs/design/LEISURE.md` §5, `docs/design/HOTELS.md` §6 and §11).
 *
 * Every price is in minor units through `coins`, and every rule that reads
 * these numbers lives in `packages/sim/src/stay`. The words are the hotel's
 * own, beside its numbers, the way the Mend keeps its copy: twelve words or
 * fewer a line, never a joke about an amount.
 */

import { coins } from '../money.js';
import { RIVAL_BRANDS } from '../brands/rivals.js';
import type { NeedKey } from '../needs.js';

export type HotelId = 'the-overnight';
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

/**
 * The Overnight is Lane 11's hotel brand (`brands/rivals.ts`), so its
 * prices and its menu are read from the bible and never typed again here:
 * a night is the brand's `night` service, the roof bar pours the brand's
 * menu. What this file adds is only what the bible has no field for — which
 * rooms are built, and what a drink does to the raccoon who has it.
 */
const BRAND = RIVAL_BRANDS.find((brand) => brand.id === 'the-overnight');
const NIGHT = BRAND?.services?.find((line) => line.id === 'the-overnight-night');

/** What each menu line does, by the bible's own line id. Small, never a cure. */
const BAR_EFFECTS: Readonly<Record<string, Partial<Record<NeedKey, number>>>> = {
  'the-overnight-breakfast': { hunger: 22, sanity: 2 },
  'the-overnight-room-tea': { hunger: 3, sanity: 4 },
};

export const THE_OVERNIGHT: HotelDef = {
  id: 'the-overnight',
  name: BRAND?.name ?? 'The Overnight',
  rooms: [
    {
      id: 'double',
      name: 'Double room',
      line: 'Big bed, city view, clean sheets, nobody else’s dishes.',
      nightMinor: NIGHT?.priceMinor ?? 0,
      rooms: ['904'],
    },
    {
      id: 'corner-suite',
      name: 'Corner suite',
      line: 'Two rooms, a bath with a view, a person.',
      /* The bible prices one night; a suite is two rooms' worth and a view. */
      nightMinor: (NIGHT?.priceMinor ?? 0) * 3,
      rooms: [],
      shutLine: 'The suites are being repainted. Plum, apparently.',
    },
  ],
  bar: (BRAND?.menu ?? []).map((line) => ({
    id: line.id,
    name: line.name,
    priceMinor: line.priceMinor,
    needDeltas: BAR_EFFECTS[line.id] ?? {},
  })),
};

export const HOTELS: readonly HotelDef[] = [THE_OVERNIGHT];

export function hotelById(id: string): HotelDef | undefined {
  return HOTELS.find((hotel) => hotel.id === id);
}

/** What the Overnight says. Twelve words or fewer a line; `stay.test.ts` holds it. */
export const OVERNIGHT_COPY = {
  deskPrompt: 'Reception',
  deskTitle: 'The Overnight, reception',
  greeting: [
    'Good evening. Or afternoon. Welcome to the Overnight.',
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
export type StayRefusal = keyof typeof OVERNIGHT_COPY.refusal;
