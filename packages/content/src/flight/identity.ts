/**
 * Riverside International's identity: the airport's own name and mark, the
 * terminal's number, the airlines at its desks, and the departures the
 * partner airlines fly from the far gates.
 *
 * The way real airports do it (lane 4, 16 December): the brand is used
 * sparingly and numbers are everywhere. The airport's name is lit once on
 * each wing facing the road; everything else a traveller reads is a desk
 * number, a gate number, a zone number or a flight number. ROOMATE is the
 * home airline and flies every aircraft on our apron (DECISIONS, 16 December,
 * "ROOMATE is the airline"). Two partner airlines share the check-in hall and
 * fly from the pier's far gates to places that are not built yet, so the
 * board is busy all day; they are never sold at a desk.
 *
 * Every name here is invented. No real airport, airline, code or emblem.
 */

import type { PictoId } from '../wayfinding/kit.js';

/** The airport's own name, code and mark colours. */
export const AIRPORT_IDENTITY = {
  name: 'Riverside International',
  /** The short name lit on the terminal, as travellers say it. */
  short: 'Riverside',
  /** Three letters on the tags and the passes: ours, not a real code. */
  code: 'RVR',
  terminal: 'Terminal 1',
  /** The mark: a gold wing lifting off a river line. */
  colours: {
    wing: '#f2b631',
    river: '#7cc4d8',
    letters: '#f7f4ec',
    /** The lit letters' halo at night. */
    halo: '#ffe2a8',
  },
} as const;

export type AirlineId = 'roomate' | 'owlwing' | 'corala';

/** How an airline looks on a desk sign, a tag and a board row. */
export interface AirlineIdentity {
  readonly id: AirlineId;
  /** The wordmark, as it is lettered. */
  readonly name: string;
  /** The word that prefixes its flight numbers on the board. */
  readonly boardName: string;
  /** The lightbox ground, the lettering, and the mark's accent. */
  readonly ground: string;
  readonly ink: string;
  readonly accent: string;
  /** Which plain-shape mark its sign draws. */
  readonly mark: 'crown' | 'owl' | 'sun';
  /** A line on the desk's sign under the name, two or three words. */
  readonly strap: string;
}

export const AIRLINES: Readonly<Record<AirlineId, AirlineIdentity>> = {
  roomate: {
    id: 'roomate',
    name: 'ROOMATE',
    boardName: 'ROOMATE',
    ground: '#2a2163',
    ink: '#f7f1e2',
    accent: '#f5b427',
    mark: 'crown',
    strap: 'All flights',
  },
  owlwing: {
    id: 'owlwing',
    name: 'Owlwing',
    boardName: 'Owlwing',
    ground: '#0f5a5e',
    ink: '#f2f6f3',
    accent: '#9fe0cf',
    mark: 'owl',
    strap: 'Night flights',
  },
  corala: {
    id: 'corala',
    name: 'Corala Air',
    boardName: 'Corala',
    ground: '#f4ece0',
    ink: '#33282a',
    accent: '#e66a4e',
    mark: 'sun',
    strap: 'Sun routes',
  },
};

/**
 * The desks in the check-in hall, west to east, by the ids in `terminal.ts`.
 * Desk 4 is the one the player is served at; ROOMATE has the two east desks.
 */
export const CHECKIN_DESKS: readonly {
  readonly id: string;
  readonly number: string;
  readonly airline: AirlineId;
}[] = [
  { id: 'air-desk-1', number: '1', airline: 'owlwing' },
  { id: 'air-desk-2', number: '2', airline: 'corala' },
  { id: 'air-desk-3', number: '3', airline: 'roomate' },
  { id: 'air-desk-4', number: '4', airline: 'roomate' },
];

/** The desk record for an object id, if it is a check-in desk. */
export function checkinDeskById(id: string): (typeof CHECKIN_DESKS)[number] | undefined {
  return CHECKIN_DESKS.find((desk) => desk.id === id);
}

/** One partner departure, every day at the same minute. */
export interface PartnerDeparture {
  readonly airline: Exclude<AirlineId, 'roomate'>;
  readonly number: number;
  /** An invented destination, as the board spells it. */
  readonly to: string;
  /** Sim minute of the day. */
  readonly at: number;
  /** A far gate on the pier: never ROOMATE's gates 1 and 2. */
  readonly gate: string;
}

const at = (hour: number, minute = 0): number => hour * 60 + minute;

/** Display only: they fill the board between ROOMATE's flights and are never sold. */
export const PARTNER_DEPARTURES: readonly PartnerDeparture[] = [
  { airline: 'owlwing', number: 31, to: 'Moonharbour', at: at(0, 40), gate: '6' },
  { airline: 'corala', number: 140, to: 'Palmera Bay', at: at(6, 25), gate: '4' },
  { airline: 'owlwing', number: 37, to: 'Fernhollow', at: at(8, 5), gate: '5' },
  { airline: 'corala', number: 146, to: 'Lantern Isle', at: at(9, 40), gate: '3' },
  { airline: 'owlwing', number: 43, to: 'Greyloch', at: at(11, 20), gate: '6' },
  { airline: 'corala', number: 152, to: 'Brightcliff', at: at(12, 35), gate: '4' },
  { airline: 'owlwing', number: 51, to: 'Moonharbour', at: at(14, 10), gate: '5' },
  { airline: 'corala', number: 158, to: 'Palmera Bay', at: at(15, 45), gate: '3' },
  { airline: 'owlwing', number: 57, to: 'Fernhollow', at: at(17, 30), gate: '6' },
  { airline: 'corala', number: 164, to: 'Lantern Isle', at: at(18, 10), gate: '4' },
  { airline: 'owlwing', number: 63, to: 'Greyloch', at: at(20, 5), gate: '5' },
  { airline: 'corala', number: 170, to: 'Brightcliff', at: at(21, 15), gate: '3' },
  { airline: 'owlwing', number: 69, to: 'Moonharbour', at: at(22, 45), gate: '6' },
];

/** What the board prints for a partner flight: the airline's board name and its number. */
export function partnerLabel(flight: PartnerDeparture): string {
  return `${AIRLINES[flight.airline].boardName} ${flight.number}`;
}

/**
 * The boarding zones at each of ROOMATE's gates, called in this order:
 * zone 1 is the front rows and anyone who needs more time.
 */
export const BOARDING_ZONES = ['1', '2', '3'] as const;

/**
 * The airside outlets' faces. The cafe is a Grindshift (`brands/food.ts`),
 * the city's own coffee chain, lit with its own sign; Wanderwell is the
 * terminal's travel shop and exists only here.
 */
export const AIRPORT_OUTLETS = {
  cafeBrand: 'grindshift',
  shop: {
    name: 'Wanderwell',
    strap: 'Travel things, forgotten things',
    ground: '#1f3d36',
    ink: '#f3ead8',
    accent: '#e2b04a',
  },
} as const;

/** Copy on the kerb, the canopy and the desks. Short and plain. */
export const AIRPORT_SIGN_COPY = {
  departures: 'Departures',
  arrivals: 'Arrivals',
  dropOff: 'Drop-off only',
  dropOffSub: 'Stop 5 min',
  taxi: 'Taxis',
  taxiSub: 'Pick-up and drop-off',
  parking: 'Parking',
  shortStay: 'Short stay',
  longStay: 'Long stay',
  glide: 'Glide and rail',
  bus: 'Buses',
  checkIn: 'Check-in',
  desks: 'Desks 1 to 4',
  selfCheckIn: 'Self check-in',
  security: 'Security',
  gates: 'Gates',
  gate: 'Gate',
  zone: 'Zone',
  boardingZone: 'Boarding zone',
  noStopping: 'No waiting',
  welcome: 'Welcome to Riverside',
  pickUp: 'Pick-up',
  railLink: 'Rail link',
  railSub: 'Glide to the city',
  parkingP1: 'P1',
  parkingSub: 'Parking  Short stay',
} as const;

/**
 * The landside's other places, each with its own lit name and its own job,
 * so the road reads as a journey and never as one long departures sign:
 * arrivals in river blue with a bag, the rail link in green with a train,
 * the car park in parking blue with its big P. Departures keeps the gold.
 */
export interface LandsidePlace {
  readonly lead: string;
  readonly rest: string;
  /** The colour of the lead word, lit. */
  readonly accent: string;
  /** The badge before the words: a pictogram or a letter, on a coloured ground. */
  readonly badge: { readonly picto?: PictoId; readonly text?: string; readonly ground: string };
}

export const AIRPORT_PLACES = {
  arrivals: {
    lead: AIRPORT_SIGN_COPY.arrivals,
    rest: `  ${AIRPORT_SIGN_COPY.pickUp}`,
    accent: '#7cc4d8',
    badge: { picto: 'baggage', ground: '#1f6f8b' },
  },
  rail: {
    lead: AIRPORT_SIGN_COPY.railLink,
    rest: `  ${AIRPORT_SIGN_COPY.railSub}`,
    accent: '#6fd6a6',
    badge: { picto: 'train', ground: '#11684f' },
  },
  parking: {
    lead: AIRPORT_SIGN_COPY.parkingP1,
    rest: `  ${AIRPORT_SIGN_COPY.parkingSub}`,
    accent: '#7fb2ff',
    badge: { text: 'P', ground: '#1d4fa8' },
  },
} as const satisfies Record<string, LandsidePlace>;
