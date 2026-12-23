/**
 * Flying: the carriers, the airports, the routes and every price.
 *
 * Built from `docs/design/AIRPORT.md` §6 and §11. Every airport and place is
 * invented; no real airline, airline code, airport or country is named
 * anywhere, and flights are called by the carrier's full name and a number,
 * never a two-letter code. All money is whole coins in minor units.
 *
 * The airline is ROOMATE's own (founder, 16 December). Its three lines are
 * the carriers below, all flying as ROOMATE: the board says "ROOMATE 214"
 * and "ROOMATE 502", and the number says which line it is. Each id is the
 * line's radio callsign, the way an airline's callsign can differ from its
 * name, so the tower still says "Bandit two-one-four". Their paint is
 * `livery.ts`: the Hop and North lines carry their small word after the name.
 */

import { coins } from '../money.js';

export type AirportId = 'riverside-intl' | 'saltmere-coast' | 'whitepine';
export type CarrierId = 'bandit' | 'hopscotch' | 'lumen';
export type CabinId = 'economy' | 'comfort' | 'business';
export type AircraftTypeId = 'hopper' | 'jet' | 'long-jet';

export interface CarrierDef {
  readonly id: CarrierId;
  readonly name: string;
  /** The first number of every flight this carrier flies. */
  readonly numberBase: number;
  /** Twelve words or fewer, said at the desk. */
  readonly line: string;
}

export const CARRIERS: readonly CarrierDef[] = [
  {
    id: 'bandit',
    name: 'ROOMATE',
    numberBase: 200,
    line: 'ROOMATE. The crown on the tail is for you.',
  },
  {
    id: 'hopscotch',
    name: 'ROOMATE',
    numberBase: 500,
    line: 'ROOMATE Hop. Water is extra. Breathing is still included.',
  },
  {
    id: 'lumen',
    name: 'ROOMATE',
    numberBase: 800,
    line: 'ROOMATE North. Hot drink, blanket, snow at the other end.',
  },
];

export interface AirportDef {
  readonly id: AirportId;
  /** On the facade and on the board. */
  readonly name: string;
  /** What the departures board calls a flight to here. */
  readonly boardName: string;
  readonly gates: readonly string[];
}

export const AIRPORTS: readonly AirportDef[] = [
  {
    id: 'riverside-intl',
    name: 'Riverside International',
    boardName: 'Riverside',
    /* The two gates built in the terminal, each with its own desk. */
    gates: ['1', '2'],
  },
  { id: 'saltmere-coast', name: 'Saltmere Coast', boardName: 'Saltmere', gates: ['1', '2'] },
  { id: 'whitepine', name: 'Whitepine', boardName: 'Whitepine', gates: ['1', '2'] },
];

/**
 * The airports a flight can land the player in: home, and each place built
 * to arrive at. The desk sells a seat only to one of these, so every ticket
 * flies; a destination joins the list the day its place exists.
 */
export const LANDING_PLACES: readonly AirportId[] = ['riverside-intl', 'saltmere-coast'];

export interface RouteDef {
  readonly id: string;
  readonly from: AirportId;
  readonly to: AirportId;
  readonly carriers: readonly CarrierId[];
  /** Sim minutes in the air. */
  readonly simMinutes: number;
  /** Sim minute of the day of each departure. */
  readonly departures: readonly number[];
  readonly aircraft: AircraftTypeId;
  /** Base fares in minor units, two or more days ahead. */
  readonly fares: Readonly<Partial<Record<CabinId, number>>>;
  /** A carrier that undercuts the base economy fare on this route. */
  readonly budget?: { readonly carrier: CarrierId; readonly economyMinor: number };
}

const at = (hour: number, minute = 0): number => hour * 60 + minute;

export const ROUTES: readonly RouteDef[] = [
  {
    id: 'riverside-saltmere',
    from: 'riverside-intl',
    to: 'saltmere-coast',
    carriers: ['bandit', 'hopscotch'],
    simMinutes: 70,
    departures: [at(5, 40), at(10, 15), at(14, 50), at(19, 20)],
    aircraft: 'jet',
    fares: { economy: coins(160), comfort: coins(260) },
    budget: { carrier: 'hopscotch', economyMinor: coins(110) },
  },
  {
    id: 'riverside-whitepine',
    from: 'riverside-intl',
    to: 'whitepine',
    carriers: ['bandit', 'lumen'],
    simMinutes: 140,
    departures: [at(7, 30), at(13, 5), at(18, 45)],
    aircraft: 'jet',
    fares: { economy: coins(280), comfort: coins(420), business: coins(760) },
  },
  {
    id: 'saltmere-whitepine',
    from: 'saltmere-coast',
    to: 'whitepine',
    carriers: ['lumen'],
    simMinutes: 170,
    departures: [at(11, 0)],
    aircraft: 'hopper',
    fares: { economy: coins(320), comfort: coins(480) },
  },
  /* The way home, the same prices both directions (AIRPORT.md §6). */
  {
    id: 'saltmere-riverside',
    from: 'saltmere-coast',
    to: 'riverside-intl',
    carriers: ['bandit', 'hopscotch'],
    simMinutes: 70,
    departures: [at(8, 10), at(12, 40), at(17, 15), at(21, 30)],
    aircraft: 'jet',
    fares: { economy: coins(160), comfort: coins(260) },
    budget: { carrier: 'hopscotch', economyMinor: coins(110) },
  },
  {
    id: 'whitepine-riverside',
    from: 'whitepine',
    to: 'riverside-intl',
    carriers: ['bandit', 'lumen'],
    simMinutes: 140,
    departures: [at(9, 0), at(15, 35), at(20, 50)],
    aircraft: 'jet',
    fares: { economy: coins(280), comfort: coins(420), business: coins(760) },
  },
];

/** Every rule a flight keeps, in one place (AIRPORT.md §11). */
export const FLIGHTS = {
  /** The world's flight seed: every client reads the same delays and gates from it. */
  scheduleSeed: 0x666c79,
  /** Booking on the day costs this, in basis points of the base. */
  demandSameDayBp: 13_000,
  /** Booking the day before. */
  demandNextDayBp: 11_000,
  /** Buying at the airport desk, on top of the day's fare. */
  walkUpBp: 12_500,
  checkInOpensSimMinutes: 180,
  checkInClosesSimMinutes: 40,
  /**
   * Boarding starts this long before departure, and the gate shuts this long
   * before it. A sim minute is a second and a half: the last group called has
   * forty of them, a real minute, where 35 and 10 left it fifteen seconds
   * (`DECISIONS.md`, 23 December 2026).
   */
  boardingOpensSimMinutes: 60,
  gateClosesSimMinutes: 5,
  /** Groups are called this many sim minutes apart, group 1 first. */
  groupCallSimMinutes: 5,
  holdBagMaxKg: 23,
  holdBagMinor: coins(30),
  holdBagHopscotchMinor: coins(45),
  overweightFeeMinor: coins(20),
  seatChoiceMinor: coins(10),
  changeFeeMinor: coins(30),
  refundEarlyPct: 90,
  refundLatePct: 50,
  refundEarlyBeforeSimMinutes: 360,
  /** A seeded delay per departure, never more than this. */
  delayMaxSimMinutes: 40,
  /** One departure in this many is delayed at all. */
  delayOneIn: 4,
  /** Rows on a jet's cabin, for seat numbers. */
  jetRows: 25,
  /** The front rows are business, then comfort, then economy to the back. */
  businessRows: 2,
  comfortRows: 2,
  /** Of every seat, this share in basis points is already held by someone else. */
  seatsTakenBp: 5_500,
  /** A board shows this many departures. */
  boardRows: 6,
} as const;

export function carrierById(id: string): CarrierDef | undefined {
  return CARRIERS.find((carrier) => carrier.id === id);
}

export function airportById(id: string): AirportDef | undefined {
  return AIRPORTS.find((airport) => airport.id === id);
}

export function routeById(id: string): RouteDef | undefined {
  return ROUTES.find((route) => route.id === id);
}
