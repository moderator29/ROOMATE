/**
 * Every workplace in ROOMATE, built or planned, with its posts and hours.
 *
 * `docs/design/CAST-AT-WORK.md` §4 to §8 is the table this file is. A
 * workplace that stands in the game today points at its real address and its
 * real anchors; one that is still to be built says which lane builds it and
 * what its posts need, so the room is built round the people who work in it.
 *
 * Every name is invented and global. Hours are sim hours.
 */

import { LARKHILL, TOWER_QUAY } from '../homes/places.js';
import { KEYHOLE_PLACE } from '../landlord/places.js';
import { KEYHOLE_BACK_SPOT, KEYHOLE_DESK_SPOT } from '../landlord/office.js';
import { VENUES, type VenueDef } from '../city/venues.js';
import { MARKET_ROW_MARKET } from '../city/market.js';
import { MEND } from '../city/hospital.js';
import {
  HOME_BUILDING,
  HOSPITAL,
  LAMPSIDE,
  MARKET_BUILDING,
  SEED_CITY,
  SEED_DISTRICT,
  SOCIAL_VENUE,
  SQUARE_BLOCK,
} from '../city/places.js';
import { DEEP_END, THIN_AIR, nightVenueById } from '../nightlife/venues.js';
import type { Weekday } from '../nightlife/types.js';
import type { WorkHours, WorkPostDef, WorkplaceDef, WorkplaceKind } from './types.js';

/* ------------------------------------------------------------------ the week */

export const EVERY_DAY: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6];
export const MON_TO_FRI: readonly Weekday[] = [0, 1, 2, 3, 4];
export const MON_TO_SAT: readonly Weekday[] = [0, 1, 2, 3, 4, 5];
export const MON_TO_THU: readonly Weekday[] = [0, 1, 2, 3];
export const FRI_TO_SUN: readonly Weekday[] = [4, 5, 6];
export const TUE_TO_SUN: readonly Weekday[] = [1, 2, 3, 4, 5, 6];
export const WED_TO_SUN: readonly Weekday[] = [2, 3, 4, 5, 6];
export const SAT_SUN: readonly Weekday[] = [5, 6];

/** Open every hour of every day. */
const ALWAYS: WorkHours = [{ days: EVERY_DAY, from: 0, to: 24 }];

function hours(days: readonly Weekday[], from: number, to: number): WorkHours {
  return [{ days, from, to }];
}

/** A nightlife venue's own hours, every night, in sim hours. */
function nightHours(venueId: string): WorkHours {
  const venue = nightVenueById(venueId);
  if (venue === undefined) return [];
  return hours(EVERY_DAY, venue.hours.opens / 60, venue.hours.closes / 60);
}

/* ------------------------------------------------------- planned addresses */

/**
 * Districts that are designed (`docs/design/STREETS.md`) and not yet laid
 * out. The addresses follow the same path rule as `city/places.ts`, so a
 * workplace moves in by its district being built, not by its id changing.
 */
export const OLD_LANES = `${SEED_CITY}/old-lanes`;
/* Tower Quay and Larkhill are declared once, with the homes that stand in them. */
export { LARKHILL, TOWER_QUAY };

/** Ringtail Academy's lot at the end of the Row (`docs/design/SCHOOL.md`). */
export const SCHOOL_PLACE = `${SEED_DISTRICT}/block-j/ringtail-academy`;

/* ---------------------------------------------------------------- the Mend */

const MEND_PHARMACY_HOURS: WorkHours = hours(
  EVERY_DAY,
  MEND.pharmacy.opens / 60,
  MEND.pharmacy.closes / 60,
);

/** The ward doctor's hours. Out of them the doctor is on call, off the ward. */
const MEND_DOCTOR_HOURS: WorkHours = hours(EVERY_DAY, 8, 20);

export const MEND_WORKPLACE_ID = 'the-mend';

const THE_MEND: WorkplaceDef = {
  id: MEND_WORKPLACE_ID,
  name: 'The Mend',
  kind: 'clinic',
  placeId: HOSPITAL,
  built: true,
  hours: ALWAYS,
  posts: [
    {
      id: 'front-desk',
      label: 'Front desk',
      posture: 'stand',
      anchor: { kind: 'staff-spot', objectId: 'mend-nurse' },
      duty: 'desk-front',
      cover: true,
    },
    {
      id: 'pharmacy',
      label: 'Pharmacy',
      posture: 'stand',
      anchor: { kind: 'staff-spot', objectId: 'mend-pharmacist' },
      duty: 'dispense',
      hours: MEND_PHARMACY_HOURS,
      cover: true,
    },
    {
      id: 'ward-nurse',
      label: 'Ward',
      posture: 'walk',
      anchor: { kind: 'rounds', roundsId: 'nurse' },
      duty: 'ward-round',
      cover: true,
    },
    {
      id: 'ward-doctor',
      label: 'Ward round',
      posture: 'walk',
      anchor: { kind: 'rounds', roundsId: 'doctor' },
      duty: 'doctor-round',
      hours: MEND_DOCTOR_HOURS,
      cover: true,
    },
    {
      id: 'reception-floor',
      label: 'Waiting room',
      posture: 'walk',
      anchor: { kind: 'rounds', roundsId: 'lobby' },
      duty: 'floor-round',
      hours: MEND_DOCTOR_HOURS,
    },
  ],
  props: [
    'reception desk with a queue screen',
    'pharmacy counter and medicine cabinets',
    'ward beds with curtains, drip stands and monitors',
    'a working TV in the waiting room',
    'sharps bins and pedal bins',
    'a staff room with a kettle (to build)',
  ],
};

/* ---------------------------------------------------- the Row's shopfronts */

const VENUE_KIND: Readonly<Record<VenueDef['kind'], WorkplaceKind>> = {
  stall: 'stall',
  shop: 'shop',
  grocer: 'shop',
  showroom: 'shop',
  market: 'stall',
  dealer: 'shop',
};

/** A venue's own opening hours, every day, in sim hours. */
export function venueWorkHours(venue: VenueDef): WorkHours {
  return hours(EVERY_DAY, venue.hours.opens / 60, venue.hours.closes / 60);
}

/**
 * Posts a venue has beyond its counter, for the cast's side jobs: the
 * Bill-Payer does the Late Shelf's books, the Student stacks the Green
 * Crate's shelves on a Saturday, the Banker sells car finance at the dealer.
 */
const VENUE_EXTRA_POSTS: Readonly<Record<string, readonly WorkPostDef[]>> = {
  'corner-shop': [
    {
      id: 'back-office',
      label: 'Back room',
      posture: 'sit',
      anchor: { kind: 'planned', needs: 'a desk and chair in the back room, behind the till' },
      duty: 'office-desk',
    },
  ],
  grocer: [
    {
      id: 'shelves',
      label: 'Shelves',
      posture: 'walk',
      anchor: { kind: 'planned', needs: 'an aisle round the produce shelves and the crates' },
      duty: 'shelves',
    },
  ],
  'market-row-dealer': [
    {
      id: 'finance-desk',
      label: 'Finance desk',
      posture: 'sit',
      anchor: { kind: 'planned', needs: 'a desk with two chairs beside the cars' },
      duty: 'office-desk',
    },
  ],
};

/** The market's stalls are one workplace: the hall, not a venue each. */
const MARKET_VENUE_ID = 'market-stalls';

function venueWorkplace(venue: VenueDef): WorkplaceDef {
  return {
    id: `venue-${venue.id}`,
    name: venue.name,
    kind: VENUE_KIND[venue.kind],
    placeId: venue.place,
    built: true,
    hours: venueWorkHours(venue),
    posts: [
      {
        id: 'counter',
        label: 'Counter',
        posture: 'stand',
        anchor: { kind: 'venue-counter', venueId: venue.id },
        duty: 'counter',
        cover: true,
      },
      ...(VENUE_EXTRA_POSTS[venue.id] ?? []),
    ],
    props: ['a counter with a till', 'shelves of the stock it sells', 'a sign with its name'],
  };
}

const SHOPFRONTS: readonly WorkplaceDef[] = VENUES.filter(
  (venue) => venue.id !== MARKET_VENUE_ID,
).map(venueWorkplace);

function marketHours(): WorkHours {
  const market = VENUES.find((venue) => venue.id === MARKET_VENUE_ID);
  return market === undefined ? hours(EVERY_DAY, 6, 16) : venueWorkHours(market);
}

const MARKET_HALL: WorkplaceDef = {
  id: 'market-hall',
  name: 'Market Hall',
  kind: 'stall',
  placeId: MARKET_BUILDING,
  built: true,
  hours: marketHours(),
  posts: [
    ...MARKET_ROW_MARKET.stalls.map((stall): WorkPostDef => ({
      id: stall.id,
      label: 'Stall',
      posture: 'stand',
      anchor: { kind: 'market-stall', stallId: stall.id },
      duty: 'stall',
      cover: true,
    })),
    {
      id: 'odd-jobs-board',
      label: 'Odd-jobs board',
      posture: 'walk',
      anchor: { kind: 'planned', needs: 'a pinned board by the loading bay, crates to carry' },
      duty: 'odd-jobs',
      /* The loading bay outlasts the stalls: the crates go back after close. */
      hours: hours(EVERY_DAY, 6, 18),
    },
    {
      id: 'busk-pitch',
      label: 'Busking pitch',
      posture: 'stand',
      anchor: { kind: 'planned', needs: 'a clear patch of pavement by the hall doors' },
      duty: 'busk',
    },
  ],
  props: ['four stalls with awnings', 'crates', 'a loading bay', 'the odd-jobs board'],
};

/* ------------------------------------------- Number 14 and Fairlight Square */

const NUMBER_14: WorkplaceDef = {
  id: 'number-14',
  name: 'Number 14',
  kind: 'building',
  placeId: HOME_BUILDING,
  built: true,
  hours: ALWAYS,
  posts: [
    {
      id: 'caretaker-round',
      label: 'Building round',
      posture: 'walk',
      anchor: { kind: 'planned', needs: 'a round of the lift, the boiler room and the bin store' },
      duty: 'caretaking',
    },
    {
      id: 'meter-round',
      label: 'Meter cupboards',
      posture: 'walk',
      anchor: { kind: 'planned', needs: 'a meter cupboard on each landing' },
      duty: 'meters',
    },
    {
      id: 'rent-round',
      label: 'Rent round',
      posture: 'walk',
      anchor: { kind: 'planned', needs: 'a stop at each flat door on the landings' },
      duty: 'collect',
    },
  ],
  props: ['a boiler room with gauges', 'a bin store', 'meter cupboards', 'the lift'],
};

const LONG_NIGHT: WorkplaceDef = {
  id: 'the-long-night',
  name: 'The Long Night',
  kind: 'venue',
  placeId: SOCIAL_VENUE,
  built: true,
  hours: hours(EVERY_DAY, 17, 1),
  posts: [
    {
      id: 'tables',
      label: 'Tables',
      posture: 'walk',
      anchor: { kind: 'planned', needs: 'a round of the tables and the bar end' },
      duty: 'tables',
    },
    {
      id: 'stage',
      label: 'Stage',
      posture: 'stand',
      anchor: { kind: 'planned', needs: 'a mark at the mic stand on the stage' },
      duty: 'stage',
    },
  ],
  props: ['the bar and its taps', 'a small stage with a mic stand', 'tables and stools'],
};

const FAIRLIGHT_SQUARE: WorkplaceDef = {
  id: 'fairlight-square',
  name: 'Fairlight Square',
  kind: 'rounds',
  placeId: SQUARE_BLOCK,
  built: true,
  hours: ALWAYS,
  posts: [
    {
      id: 'sweep',
      label: 'The square',
      posture: 'walk',
      anchor: { kind: 'planned', needs: 'a sweep round the benches and the fountain' },
      duty: 'sweep-square',
    },
  ],
  props: ['a broom and a bin cart'],
};

/* ----------------------------------------------------------- Plot Seven */

/** The site works weekdays seven to five, and Saturday mornings eight to one. */
const SITE_HOURS: WorkHours = [
  { days: MON_TO_FRI, from: 7, to: 17 },
  { days: [5], from: 8, to: 13 },
];

export const PLOT_SEVEN_ID = 'plot-seven';

const PLOT_SEVEN: WorkplaceDef = {
  id: PLOT_SEVEN_ID,
  name: 'Plot Seven',
  kind: 'site',
  placeId: `${TOWER_QUAY}/plot-seven`,
  built: false,
  buildBy: { structure: 10 },
  hours: SITE_HOURS,
  breakPostId: 'cabin',
  posts: [
    {
      id: 'gate',
      label: 'Site gate',
      posture: 'stand',
      anchor: { kind: 'planned', needs: 'a spot inside the gate, beside the sign-in board' },
      duty: 'gate',
      hours: SITE_HOURS,
      cover: true,
    },
    {
      id: 'cabin',
      label: 'Site cabin',
      posture: 'sit',
      anchor: { kind: 'planned', needs: 'a cabin with a desk, four chairs and a kettle' },
      duty: 'plans',
      capacity: 10,
    },
    {
      id: 'crane',
      label: 'Crane cab',
      posture: 'sit',
      anchor: { kind: 'planned', needs: 'a seat in the crane cab, reached by its ladder' },
      duty: 'crane',
    },
    {
      id: 'mixer',
      label: 'Mixer',
      posture: 'stand',
      anchor: { kind: 'planned', needs: 'a spot beside the cement mixer, a sand heap' },
      duty: 'mixer',
    },
    {
      id: 'scaffold-a',
      label: 'Scaffold',
      posture: 'walk',
      anchor: { kind: 'planned', needs: 'a walk along the first scaffold lift' },
      duty: 'scaffold',
    },
    {
      id: 'scaffold-b',
      label: 'Scaffold',
      posture: 'walk',
      anchor: { kind: 'planned', needs: 'a walk along the second scaffold lift' },
      duty: 'scaffold',
    },
    {
      id: 'barrow-run',
      label: 'Barrow run',
      posture: 'walk',
      anchor: { kind: 'planned', needs: 'a boarded path gate to mixer to frame' },
      duty: 'barrow',
      capacity: 3,
    },
    {
      id: 'night-patrol',
      label: 'Patrol',
      posture: 'walk',
      anchor: { kind: 'planned', needs: 'a walk round the inside of the hoarding' },
      duty: 'patrol',
      hours: hours(EVERY_DAY, 18, 6),
      cover: true,
    },
    {
      id: 'visitor',
      label: 'Site walk',
      posture: 'walk',
      anchor: {
        kind: 'planned',
        needs: 'a walk on the boards past the frame, never under the crane',
      },
      duty: 'plans',
      capacity: 4,
    },
  ],
  props: [
    'hoarding with a gate and a sign-in board',
    'scaffold with boards and ladders',
    'a tower crane',
    'a cement mixer and a sand heap',
    'wheelbarrows and shovels',
    'a half-built frame',
    'a site cabin with a kettle',
    'a skip and pallets of bricks',
  ],
};

/* ------------------------------------------------------ the Hearing House */

/** The court sits twice a day: ten to half past twelve, two to four. */
const SITTINGS: WorkHours = [
  { days: MON_TO_FRI, from: 10, to: 12.5 },
  { days: MON_TO_FRI, from: 14, to: 16 },
];

export const HEARING_HOUSE_ID = 'hearing-house';

const HEARING_HOUSE: WorkplaceDef = {
  id: HEARING_HOUSE_ID,
  name: 'The Hearing House',
  kind: 'court',
  placeId: `${TOWER_QUAY}/hearing-house`,
  built: false,
  buildBy: { structure: 10, interior: 22 },
  hours: hours(MON_TO_FRI, 8.5, 17.5),
  breakPostId: 'chambers',
  posts: [
    {
      id: 'bench',
      label: 'Bench',
      posture: 'sit',
      anchor: { kind: 'planned', needs: 'a raised bench and chair under the civic mark' },
      duty: 'bench',
      hours: SITTINGS,
      cover: true,
    },
    {
      id: 'clerk-desk',
      label: "Clerk's desk",
      posture: 'sit',
      anchor: { kind: 'planned', needs: 'a desk below the bench, facing the room' },
      duty: 'clerk',
      hours: SITTINGS,
      cover: true,
    },
    {
      id: 'counter',
      label: 'Filing counter',
      posture: 'stand',
      anchor: { kind: 'planned', needs: 'a counter in the hall with a queue rail' },
      duty: 'filing',
      hours: [
        { days: MON_TO_FRI, from: 9, to: 10 },
        { days: MON_TO_FRI, from: 16, to: 17 },
      ],
      cover: true,
    },
    {
      id: 'usher',
      label: 'Courtroom',
      posture: 'walk',
      anchor: { kind: 'planned', needs: 'a walk door to witness box to gallery' },
      duty: 'usher',
    },
    {
      id: 'claimant-table',
      label: 'Left table',
      posture: 'stand',
      anchor: { kind: 'planned', needs: 'a table and lectern on the left' },
      duty: 'counsel',
      capacity: 2,
    },
    {
      id: 'respondent-table',
      label: 'Right table',
      posture: 'stand',
      anchor: { kind: 'planned', needs: 'a table and lectern on the right' },
      duty: 'counsel',
      capacity: 2,
    },
    {
      id: 'door',
      label: 'Door',
      posture: 'stand',
      anchor: { kind: 'planned', needs: 'a security arch and a tray table at the entrance' },
      duty: 'door',
      hours: hours(MON_TO_FRI, 9, 17),
      cover: true,
    },
    {
      id: 'chambers',
      label: 'Chambers',
      posture: 'sit',
      anchor: { kind: 'planned', needs: "the judge's room: a desk, a chair, a kettle" },
      duty: 'break',
      capacity: 4,
    },
  ],
  props: [
    'a raised bench under the civic mark (no crest, no flag)',
    "a clerk's desk with a screen",
    'two tables with lecterns',
    'a witness box',
    'a gallery of benches',
    'a filing counter with a queue rail and a ticket machine',
    'a security arch at the door',
  ],
};

/* ----------------------------------------------- the cast's own workplaces */

function planned(
  id: string,
  name: string,
  kind: WorkplaceKind,
  placeId: string,
  buildBy: WorkplaceDef['buildBy'],
  open: WorkHours,
  posts: readonly WorkPostDef[],
  props: readonly string[],
  breakPostId?: string,
): WorkplaceDef {
  return {
    id,
    name,
    kind,
    placeId,
    built: false,
    ...(buildBy === undefined ? {} : { buildBy }),
    hours: open,
    posts,
    props,
    ...(breakPostId === undefined ? {} : { breakPostId }),
  };
}

function post(
  id: string,
  label: string,
  posture: WorkPostDef['posture'],
  duty: WorkPostDef['duty'],
  needs: string,
  extra: Partial<Pick<WorkPostDef, 'capacity' | 'cover' | 'hours'>> = {},
): WorkPostDef {
  return { id, label, posture, duty, anchor: { kind: 'planned', needs }, ...extra };
}

const CAST_WORKPLACES: readonly WorkplaceDef[] = [
  planned(
    'developer-office',
    'Crest Developments',
    'office',
    `${TOWER_QUAY}/crest-developments`,
    { structure: 10, interior: 7 },
    hours(MON_TO_FRI, 8, 18),
    [post('desk', 'Big desk', 'sit', 'plans', 'a wide desk facing the river, one big chair')],
    ['a scale model of Plot Seven', 'rolled plans', 'a gold pen', 'a view of the river'],
  ),
  planned(
    'car-wash',
    'Suds Corner',
    'rounds',
    `${OLD_LANES}/suds-corner`,
    { structure: 10 },
    hours(EVERY_DAY, 9, 18),
    [post('office', 'Booth', 'stand', 'collect', 'a booth by the wash bay with a cash tin')],
    ['a wash bay', 'hoses and buckets', 'a booth with a cash tin'],
  ),
  /*
   * Keyhole Lettings stands on the Row (`landlord/office.ts`). He stands
   * behind the front desk and takes his lunch at the back-office kettle,
   * both `staff` spots, so he is never drawn perched on a chair.
   */
  {
    id: 'keyhole-lettings',
    name: 'Keyhole Lettings',
    kind: 'office',
    placeId: KEYHOLE_PLACE,
    built: true,
    hours: hours(MON_TO_SAT, 9, 17),
    posts: [
      {
        id: 'desk',
        label: 'Front desk',
        posture: 'stand',
        anchor: { kind: 'staff-spot', objectId: KEYHOLE_DESK_SPOT },
        duty: 'office-desk',
      },
      {
        id: 'back-office',
        label: 'Back office',
        posture: 'stand',
        anchor: { kind: 'staff-spot', objectId: KEYHOLE_BACK_SPOT },
        duty: 'break',
      },
    ],
    props: ['listings on the wall', 'a key cabinet', 'a rent ledger', 'a kettle in the back'],
    breakPostId: 'back-office',
  },
  /*
   * A tower that works (the founder's ruling, "every building works"):
   * Ledger House is a 30-storey office tower in Tower Quay. Its lobby has a
   * reception desk and security at the gates round the clock, and its floors
   * fill with office workers by the hour. The Bill-Payer's accounts floor is
   * one of them.
   */
  planned(
    'ledger-house',
    'Ledger House',
    'office',
    `${TOWER_QUAY}/ledger-house`,
    { structure: 10, interior: 7 },
    ALWAYS,
    [
      post(
        'desk',
        'Desk',
        'sit',
        'office-desk',
        'open-plan desks with two screens, on every floor',
        {
          capacity: 40,
          hours: hours(MON_TO_FRI, 7, 20),
        },
      ),
      post('canteen', 'Canteen', 'sit', 'break', 'a canteen with tables', { capacity: 40 }),
      post('reception', 'Reception', 'stand', 'desk-front', 'a lobby desk facing the doors', {
        hours: hours(MON_TO_FRI, 7.5, 18.5),
        cover: true,
      }),
      post('gates', 'Lobby gates', 'stand', 'door', 'a spot by the speed gates, beside the lifts', {
        cover: true,
      }),
    ],
    [
      'a double-height lobby with a reception desk',
      'speed gates and a security podium',
      'a bank of lifts with floor indicators',
      'open-plan desks with screens',
      'a filing cabinet',
      'a canteen',
      'a water cooler',
    ],
    'canteen',
  ),
  /*
   * The mall (Lane 20 builds it inside Lane 11's plaza complex; its name
   * follows Lane 20's MALL.md when it lands). Security and cleaners walk it
   * on a rota from an hour before the doors open to an hour after they
   * shut, and the information desk is never empty while it trades.
   */
  planned(
    'the-mall',
    'The Mall',
    'venue',
    `${TOWER_QUAY}/the-mall`,
    { structure: 11, interior: 20 },
    hours(EVERY_DAY, 10, 22),
    [
      post('info-desk', 'Information desk', 'stand', 'desk-front', 'a round desk in the atrium', {
        cover: true,
      }),
      post(
        'security-round',
        'Security round',
        'walk',
        'patrol',
        'a round of the galleries and escalators',
        {
          capacity: 2,
          cover: true,
        },
      ),
      post(
        'cleaning-round',
        'Cleaning round',
        'walk',
        'sweep-square',
        'a round of the food court and toilets',
        {
          capacity: 2,
          cover: true,
        },
      ),
      post(
        'loading-bay',
        'Loading bay',
        'walk',
        'odd-jobs',
        'the service corridor behind the shops',
        {
          /* Deliveries come before the doors open. */
          hours: hours(EVERY_DAY, 7, 22),
        },
      ),
      post('staff-room', 'Staff room', 'sit', 'break', 'a staff room off the service corridor', {
        capacity: 6,
      }),
    ],
    [
      'an atrium under a skylight',
      'escalators and glass lifts',
      'an information desk',
      'a service corridor and loading bay',
      'a cleaning cart and a wet-floor sign',
      'a staff room',
    ],
    'staff-room',
  ),
  planned(
    'crypto-desk',
    'Trading desk',
    'home-desk',
    `${LARKHILL}/the-crypto-duplex`,
    { structure: 10, interior: 7 },
    ALWAYS,
    [post('desk', 'Trading desk', 'sit', 'trading', 'a gaming chair at the desk, screens on arms')],
    [
      'six screens on arms',
      'a gaming chair',
      'a cold-wallet safe',
      'a mining rig with fans and blue light',
      'two ring lights',
      'energy-drink cans',
    ],
  ),
  planned(
    'night-air',
    'Night Air',
    'studio',
    `${SQUARE_BLOCK}/night-air`,
    { interior: 7 },
    hours(WED_TO_SUN, 22, 4),
    [post('booth', 'On air', 'sit', 'broadcast', 'a chair at the desk microphone')],
    ['a desk microphone on an arm', 'a mixing desk', 'an on-air light', 'a guest sofa'],
  ),
  planned(
    'the-gym',
    'The Gym',
    'gym',
    `${TOWER_QUAY}/the-gym`,
    { structure: 10, interior: 18 },
    hours(EVERY_DAY, 6, 22),
    [post('floor', 'Gym floor', 'walk', 'coach', 'a walk between the racks and the mats')],
    ['weights racks', 'mats', 'a clipboard', 'a whistle'],
  ),
  planned(
    'the-deep-end',
    'The Deep End',
    'venue',
    `${LAMPSIDE}/${DEEP_END}`,
    { structure: 10, interior: 13 },
    nightHours(DEEP_END),
    [
      post('door', 'Door', 'stand', 'door', 'a rope line either side of the door', {
        capacity: 2,
      }),
    ],
    ['a rope line', 'a guest-list tablet'],
  ),
  planned(
    'lantern-parade',
    'Lantern Parade',
    'rounds',
    `${LAMPSIDE}/lantern-parade`,
    { structure: 2 },
    ALWAYS,
    [post('flyers', 'Flyer pitch', 'stand', 'flyers', 'a spot on the pavement by the club queue')],
    ['a flyer satchel'],
  ),
  planned(
    'thin-air',
    'Thin Air',
    'venue',
    `${LAMPSIDE}/${THIN_AIR}`,
    { structure: 10, interior: 13 },
    nightHours(THIN_AIR),
    [
      post(
        'host',
        'Host spot',
        'stand',
        'shoot',
        'a spot by the rooftop rail, out of the bar queue',
      ),
    ],
    ['a ring light in hand'],
  ),
  planned(
    'dispatch-point',
    'Dispatch',
    'rounds',
    `${SEED_DISTRICT}/noodle-place/dispatch`,
    { structure: 11 },
    hours(TUE_TO_SUN, 11, 22),
    [post('bay', 'Scooter bay', 'walk', 'dispatch', 'a scooter bay and a rack of boxes')],
    ['a dispatch screen', 'insulated boxes on a rack', 'a scooter bay'],
  ),
  planned(
    'the-open-door',
    'The Open Door',
    'shop',
    `${OLD_LANES}/the-open-door`,
    { structure: 10, interior: 11 },
    hours(MON_TO_SAT, 7, 19),
    [post('counter', 'Counter', 'stand', 'counter', 'a spot behind the counter by the till')],
    ['a till', 'a price gun', 'a newspaper rack', 'a drinks fridge', 'sweets in jars'],
  ),
  planned(
    'noodle-place',
    'The Noodle Place',
    'venue',
    `${SEED_DISTRICT}/noodle-place`,
    { structure: 10, interior: 11 },
    hours(TUE_TO_SUN, 11, 22),
    [
      post('wok', 'Wok station', 'stand', 'kitchen', 'a spot at the wok line behind the pass'),
      post('staff-room', 'Staff room', 'sit', 'break', 'a stool by the back door'),
    ],
    ['a wok line', 'a stockpot', 'a pass with a ticket rail', 'a tea towel'],
    'staff-room',
  ),
  planned(
    'fairlight-cafe',
    'The Corner Cup',
    'venue',
    `${SQUARE_BLOCK}/corner-cup`,
    { structure: 10, interior: 11 },
    hours(EVERY_DAY, 7, 16),
    [post('tables', 'Tables', 'walk', 'tables', 'a round of the terrace tables')],
    ['terrace tables', 'a coffee machine', 'a cake stand'],
  ),
  planned(
    'ringtail-academy',
    'Ringtail Academy',
    'school',
    SCHOOL_PLACE,
    { structure: 10, interior: 7 },
    hours(MON_TO_FRI, 8, 21),
    [
      post('classroom', 'Classroom', 'sit', 'class', 'desks and chairs in rows', {
        capacity: 30,
      }),
      post('evening-front', 'Front of class', 'stand', 'class', 'a spot at the whiteboard'),
    ],
    ['desks in rows', 'a whiteboard', 'school bags on hooks'],
  ),
  planned(
    'influencer-studio',
    'Home studio',
    'studio',
    `${TOWER_QUAY}/the-influencers-one-bed`,
    { structure: 10, interior: 7 },
    ALWAYS,
    [post('set', 'On set', 'stand', 'shoot', 'a mark in front of the backdrop')],
    ['a ring light', 'a backdrop', 'a softbox', 'a phone on a selfie stick'],
  ),
  planned(
    'hatch',
    'Hatch',
    'office',
    `${TOWER_QUAY}/hatch`,
    { structure: 10, interior: 7 },
    hours(MON_TO_FRI, 8, 22),
    [
      post('desk', 'Standing desk', 'stand', 'office-desk', 'a standing desk by the window', {
        capacity: 10,
      }),
    ],
    ['standing desks', 'laptops', 'a whiteboard of arrows', 'a beanbag nobody uses'],
  ),
  planned(
    'bank-branch',
    'The bank',
    'office',
    `${TOWER_QUAY}/the-bank`,
    { structure: 10, interior: 11 },
    hours(MON_TO_FRI, 9, 17),
    [post('desk', 'Advice desk', 'sit', 'office-desk', 'a desk with a screen and a client chair')],
    ['advice desks', 'a queue rail', 'cash machines in the wall', 'a slim briefcase'],
  ),
];

/** Every workplace, built first, then the ones still to come. */
export const WORKPLACES: readonly WorkplaceDef[] = [
  THE_MEND,
  MARKET_HALL,
  ...SHOPFRONTS,
  NUMBER_14,
  LONG_NIGHT,
  FAIRLIGHT_SQUARE,
  PLOT_SEVEN,
  HEARING_HOUSE,
  ...CAST_WORKPLACES,
];

export function workplaceById(id: string): WorkplaceDef | undefined {
  return WORKPLACES.find((place) => place.id === id);
}

export function workPostById(workplace: WorkplaceDef, postId: string): WorkPostDef | undefined {
  return workplace.posts.find((entry) => entry.id === postId);
}

/**
 * The workplace and counter post a venue from `city/venues.ts` is worked at.
 * The market's stalls are one workplace, the hall, with Pell's stall as its
 * counter; every other venue is its own.
 */
export function counterOf(venueId: string): {
  readonly workplaceId: string;
  readonly postId: string;
} {
  if (venueId === MARKET_VENUE_ID) return { workplaceId: MARKET_HALL.id, postId: 'stall-produce' };
  return { workplaceId: `venue-${venueId}`, postId: 'counter' };
}
