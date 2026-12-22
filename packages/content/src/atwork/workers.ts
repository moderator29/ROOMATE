/**
 * Everybody who works, and their rota.
 *
 * `docs/design/CAST-AT-WORK.md` is the table this file is: the nineteen cast
 * raccoons with their main and side jobs, the ten keepers, the Mend's
 * fourteen, Plot Seven's crew and the Hearing House's six.
 *
 * A worker is drawn by an approved model (`CharacterId`) at a build of its
 * own; only a worker with a `castId` *is* that cast character. Staff share
 * models the way the Mend always has (its doctor is the Bill-Payer's model in
 * a white coat), and the rota test makes sure two staff on one model and one
 * build are never at one workplace at once.
 *
 * Nobody here is moved while the player is playing them: the rota moves the
 * AI flatmates and everybody else.
 */

import type { CharacterBuild, CharacterId } from '../characters.js';
import { KEEPERS, type KeeperDef } from '../city/keepers.js';
import { MARKET_ROW_MARKET } from '../city/market.js';
import { MEND_ROUNDS, MEND_STAFF } from '../city/hospital.js';
import { VENUES } from '../city/venues.js';
import type { CostumeId } from '../work/kit.js';
import type { Weekday } from '../nightlife/types.js';
import type { RotaShift, ShiftBreak, WorkerDef } from './types.js';
import {
  EVERY_DAY,
  FRI_TO_SUN,
  HEARING_HOUSE_ID,
  MON_TO_FRI,
  MON_TO_SAT,
  MON_TO_THU,
  PLOT_SEVEN_ID,
  SAT_SUN,
  TUE_TO_SUN,
  WED_TO_SUN,
  venueWorkHours,
} from './workplaces.js';

/** One rota line. Every argument is a column of the design table. */
function shift(
  workplaceId: string,
  postId: string,
  days: readonly Weekday[],
  from: number,
  to: number,
  costume: CostumeId | null,
  extra: { readonly side?: boolean; readonly breaks?: readonly ShiftBreak[] } = {},
): RotaShift {
  return { workplaceId, postId, days, from, to, costume, ...extra };
}

function build(height: number, girth: number): CharacterBuild {
  return { height, girth };
}

/* ------------------------------------------------------------ the cast */

/**
 * Plot Seven stops twice: tea at ten for twenty minutes, lunch at half past
 * twelve for half an hour. In the cabin, hats on.
 */
const SITE_TEA: ShiftBreak = { from: 10, to: 10 + 20 / 60 };
const SITE_BREAKS: readonly ShiftBreak[] = [SITE_TEA, { from: 12.5, to: 13 }];

/** Lunch in the canteen or the back office: one to two. */
const OFFICE_LUNCH: readonly ShiftBreak[] = [{ from: 13, to: 14 }];

function cast(
  castId: CharacterId,
  name: string,
  role: string,
  rota: readonly RotaShift[],
): WorkerDef {
  return { id: castId, name, role, model: castId, castId, rota };
}

const CAST_AT_WORK: readonly WorkerDef[] = [
  cast('boss', 'The Boss', 'Property developer', [
    shift('developer-office', 'desk', MON_TO_FRI, 8, 12, null),
    shift(PLOT_SEVEN_ID, 'visitor', [1, 3], 14, 16, 'site-visitor', { side: true }),
    shift('car-wash', 'office', [5], 10, 12, null, { side: true }),
  ]),
  cast('landlord', 'The Landlord', 'Letting agent', [
    shift('keyhole-lettings', 'desk', MON_TO_SAT, 9, 17, 'staff-pass', { breaks: OFFICE_LUNCH }),
    /* Rent falls every seventh day from a Friday move-in: a Thursday (Monday is 0). */
    shift('number-14', 'rent-round', [3], 17.5, 19, null, { side: true }),
  ]),
  cast('billpayer', 'The Bill-Payer', 'Accounts clerk', [
    shift('ledger-house', 'desk', MON_TO_FRI, 8.5, 17, null, { breaks: OFFICE_LUNCH }),
    shift('venue-corner-shop', 'back-office', [5], 9, 11, null, { side: true }),
  ]),
  /* She runs an office the way she runs the flat: with a clipboard. */
  cast('bosslady', 'The Boss Lady', 'Office manager', [
    shift('ledger-house', 'desk', MON_TO_FRI, 8, 16.5, null, { breaks: OFFICE_LUNCH }),
  ]),
  cast('freeloader', 'The Freeloader', 'Odd jobs', [
    shift('market-hall', 'odd-jobs-board', [1, 3, 5], 14, 17, 'porter-tabard'),
    shift('lantern-parade', 'flyers', [4], 20, 22, null, { side: true }),
  ]),
  cast('cryptodegen', 'The Crypto Degen', 'Trader', [
    shift('crypto-desk', 'desk', EVERY_DAY, 21, 2, null),
    shift('crypto-desk', 'desk', [1, 3, 4, 5, 6], 6, 9, null),
    shift(PLOT_SEVEN_ID, 'barrow-run', [0, 2], 7, 15, 'site-crew', {
      side: true,
      breaks: SITE_BREAKS,
    }),
  ]),
  cast('nightowl', 'The Night Owl', 'Late-show host', [
    shift('night-air', 'booth', WED_TO_SUN, 23, 3, 'staff-pass'),
  ]),
  cast('gymbro', 'The Gym Bro', 'Personal trainer', [
    shift('the-gym', 'floor', MON_TO_SAT, 6, 10, 'staff-pass'),
    shift('the-gym', 'floor', MON_TO_SAT, 17, 20, 'staff-pass'),
    shift('the-deep-end', 'door', [4, 5], 22, 4, 'door-security', { side: true }),
  ]),
  cast('rider', 'The Delivery Rider', 'Delivery rider', [
    shift('dispatch-point', 'bay', TUE_TO_SUN, 11, 15, null),
    shift('dispatch-point', 'bay', TUE_TO_SUN, 18, 22, null),
  ]),
  cast('shopkeeper', 'The Shopkeeper', 'Runs the family shop', [
    shift('the-open-door', 'counter', MON_TO_SAT, 7, 13, null),
    shift('the-open-door', 'counter', MON_TO_SAT, 15, 19, null),
  ]),
  cast('cook', 'The Cook', 'Head cook', [
    shift('noodle-place', 'wok', TUE_TO_SUN, 11, 22, 'kitchen', { breaks: [{ from: 15, to: 16 }] }),
  ]),
  cast('server', 'The Server', 'Waits tables', [
    shift('the-long-night', 'tables', WED_TO_SUN, 17, 1, null),
    shift('fairlight-cafe', 'tables', SAT_SUN, 8, 12, null, { side: true }),
  ]),
  cast('caretaker', 'The Caretaker', 'Caretaker of Number 14', [
    shift('number-14', 'caretaker-round', MON_TO_FRI, 7, 15, 'caretaker-belt'),
    shift('fairlight-square', 'sweep', [6], 8, 10, 'caretaker-belt', { side: true }),
  ]),
  cast('meterreader', 'The Meter Man', 'Meter reader', [
    shift('number-14', 'meter-round', MON_TO_FRI, 9, 15, null),
  ]),
  cast('nurse', 'The Night Nurse', 'Night desk nurse', [
    shift('the-mend', 'front-desk', MON_TO_THU, 19, 7, 'mend-night'),
  ]),
  cast('student', 'The Student', 'Student', [
    shift('ringtail-academy', 'classroom', MON_TO_FRI, 9, 15, 'staff-pass'),
    shift('venue-grocer', 'shelves', [5], 9, 13, 'trade-apron', { side: true }),
  ]),
  cast('influencer', 'The Influencer', 'Content creator', [
    shift('influencer-studio', 'set', EVERY_DAY, 11, 14, null),
    shift('thin-air', 'host', [4], 20, 23, null, { side: true }),
  ]),
  cast('musician', 'The Musician', 'Musician', [
    shift('the-long-night', 'stage', [3, 4, 5], 21, 23, null),
    shift('market-hall', 'busk-pitch', [5], 11, 15, null, { side: true }),
  ]),
  cast('techbro', 'The Tech Bro', 'Startup founder', [
    shift('hatch', 'desk', MON_TO_FRI, 10, 19, 'staff-pass'),
    shift('ringtail-academy', 'evening-front', [1], 19, 21, 'staff-pass', { side: true }),
  ]),
  cast('banker', 'The Banker', 'Banker', [
    shift('bank-branch', 'desk', MON_TO_FRI, 9, 17, 'staff-pass'),
    shift('venue-market-row-dealer', 'finance-desk', [5], 10, 13, 'staff-pass', { side: true }),
  ]),
];

/* ------------------------------------------------------------ the keepers */

/**
 * The body behind each counter. The same as the crowd's own casting
 * (`CROWD_CASTING_KEEPERS`), which a test holds this to, with a build each
 * so two keepers on one model never read as one raccoon.
 */
export const KEEPER_BODIES: Readonly<
  Record<keyof typeof KEEPERS, { readonly model: CharacterId; readonly build: CharacterBuild }>
> = {
  pell: { model: 'shopkeeper', build: build(1, 1) },
  juno: { model: 'cook', build: build(0.97, 1.02) },
  rask: { model: 'caretaker', build: build(1.02, 1.06) },
  vell: { model: 'shopkeeper', build: build(0.94, 1.08) },
  mirek: { model: 'shopkeeper', build: build(1.05, 0.94) },
  orla: { model: 'cook', build: build(0.95, 0.96) },
  tam: { model: 'server', build: build(1.03, 1.04) },
  bruno: { model: 'caretaker', build: build(1.08, 1.12) },
  noor: { model: 'influencer', build: build(0.96, 0.98) },
  dace: { model: 'banker', build: build(1.04, 0.95) },
};

/** What each keeper wears behind their counter (`CAST-AT-WORK.md` §5). */
const KEEPER_COSTUME: Readonly<Record<keyof typeof KEEPERS, CostumeId | null>> = {
  pell: 'trade-apron',
  juno: 'trade-apron',
  rask: 'trade-apron',
  vell: 'trade-apron',
  mirek: 'trade-apron',
  orla: 'trade-apron',
  tam: 'trade-apron',
  bruno: 'service-coat',
  noor: 'trade-apron',
  dace: null,
};

function isKeeperId(id: string): id is keyof typeof KEEPERS {
  return Object.hasOwn(KEEPERS, id);
}

function keeper(
  def: KeeperDef,
  role: string,
  workplaceId: string,
  postId: string,
  from: number,
  to: number,
): WorkerDef[] {
  if (!isKeeperId(def.id)) return [];
  return [
    {
      id: `keeper-${def.id}`,
      name: def.name,
      role,
      ...KEEPER_BODIES[def.id],
      rota: [shift(workplaceId, postId, EVERY_DAY, from, to, KEEPER_COSTUME[def.id])],
    },
  ];
}

/** The market's hours, which every stall keeper works. */
const MARKET = VENUES.find((venue) => venue.id === 'market-stalls');
const MARKET_SPAN = MARKET === undefined ? undefined : venueWorkHours(MARKET)[0];

const STALL_KEEPERS: readonly WorkerDef[] =
  MARKET_SPAN === undefined
    ? []
    : MARKET_ROW_MARKET.stalls.flatMap((stall) =>
        keeper(
          KEEPERS[stall.keeperId],
          'Stall keeper',
          'market-hall',
          stall.id,
          MARKET_SPAN.from,
          MARKET_SPAN.to,
        ),
      );

const COUNTER_KEEPERS: readonly WorkerDef[] = VENUES.filter(
  (venue) => venue.id !== 'market-stalls',
).flatMap((venue) => {
  const span = venueWorkHours(venue)[0];
  if (span === undefined) return [];
  return keeper(venue.keeper, 'Keeper', `venue-${venue.id}`, 'counter', span.from, span.to);
});

/* -------------------------------------------------------------- the Mend */

function staff(
  id: string,
  name: string,
  role: string,
  model: CharacterId,
  body: CharacterBuild,
  rota: readonly RotaShift[],
): WorkerDef {
  return { id, name, role, model, build: body, rota };
}

const MEND_DAY_NURSE: CostumeId = 'mend-desk';

/**
 * Twelve-hour nursing shifts, four on and three off (`CAST-AT-WORK.md` §6).
 * Wren, Pip, Sol, Dr Lark and Odo keep the names and bodies the Mend already
 * draws them with.
 */
const MEND_WORKERS: readonly WorkerDef[] = [
  staff('mend-wren', MEND_STAFF.nurse.name, 'Nurse on the desk', 'nurse', build(0.97, 1.08), [
    shift('the-mend', 'front-desk', MON_TO_THU, 7, 19, MEND_DAY_NURSE),
  ]),
  staff('mend-tansy', 'Tansy', 'Nurse on the desk', 'nurse', build(1.02, 0.92), [
    shift('the-mend', 'front-desk', FRI_TO_SUN, 7, 19, MEND_DAY_NURSE),
  ]),
  staff('mend-rue', 'Rue', 'Night desk', 'nurse', build(0.95, 1.02), [
    shift('the-mend', 'front-desk', FRI_TO_SUN, 19, 7, MEND_DAY_NURSE),
  ]),
  staff(
    'mend-pip',
    MEND_ROUNDS.nurse.name,
    MEND_ROUNDS.nurse.role,
    MEND_ROUNDS.nurse.model,
    MEND_ROUNDS.nurse.build,
    [shift('the-mend', 'ward-nurse', MON_TO_THU, 7, 19, MEND_DAY_NURSE)],
  ),
  staff('mend-moss', 'Moss', 'Ward nurse', 'nurse', build(1.04, 1.04), [
    shift('the-mend', 'ward-nurse', FRI_TO_SUN, 7, 19, MEND_DAY_NURSE),
  ]),
  staff('mend-fen', 'Fen', 'Night ward nurse', 'nurse', build(0.98, 0.9), [
    shift('the-mend', 'ward-nurse', MON_TO_THU, 19, 7, MEND_DAY_NURSE),
  ]),
  staff('mend-bay', 'Bay', 'Night ward nurse', 'nurse', build(1.01, 1.12), [
    shift('the-mend', 'ward-nurse', FRI_TO_SUN, 19, 7, MEND_DAY_NURSE),
  ]),
  staff(
    'mend-lark',
    MEND_ROUNDS.doctor.name,
    MEND_ROUNDS.doctor.role,
    MEND_ROUNDS.doctor.model,
    build(1, 1),
    [shift('the-mend', 'ward-doctor', MON_TO_THU, 8, 20, 'mend-day')],
  ),
  staff('mend-hale', 'Dr Hale', 'Doctor on the ward', 'banker', build(0.98, 1.04), [
    shift('the-mend', 'ward-doctor', FRI_TO_SUN, 8, 20, 'mend-day'),
  ]),
  staff(
    'mend-odo',
    MEND_STAFF.pharmacist.name,
    MEND_STAFF.pharmacist.role,
    'student',
    build(1.05, 1.05),
    [shift('the-mend', 'pharmacy', MON_TO_FRI, 8, 15, 'mend-day')],
  ),
  staff('mend-ivy', 'Ivy', 'Pharmacy counter', 'shopkeeper', build(0.96, 1), [
    shift('the-mend', 'pharmacy', MON_TO_FRI, 15, 22, 'mend-day'),
  ]),
  staff('mend-kit', 'Kit', 'Pharmacy counter', 'shopkeeper', build(1.04, 1.08), [
    shift('the-mend', 'pharmacy', SAT_SUN, 8, 22, 'mend-day'),
  ]),
  staff(
    'mend-sol',
    MEND_ROUNDS.lobby.name,
    MEND_ROUNDS.lobby.role,
    MEND_ROUNDS.lobby.model,
    MEND_ROUNDS.lobby.build,
    [shift('the-mend', 'reception-floor', MON_TO_FRI, 8, 20, MEND_DAY_NURSE)],
  ),
];

/* ----------------------------------------------------------- Plot Seven */

/** A weekday shift and a Saturday morning, for the crew who work both. */
function siteWeek(postId: string, costume: CostumeId, weekdayTo = 17): RotaShift[] {
  return [
    shift(PLOT_SEVEN_ID, postId, MON_TO_FRI, 7, weekdayTo, costume, { breaks: SITE_BREAKS }),
    shift(PLOT_SEVEN_ID, postId, [5], 8, 13, costume, { breaks: [SITE_TEA] }),
  ];
}

const SITE_CREW: readonly WorkerDef[] = [
  staff(
    'site-hollis',
    'Hollis',
    'Site foreman',
    'caretaker',
    build(1.05, 1.1),
    siteWeek('cabin', 'site-foreman'),
  ),
  /* The gate never stops for tea: Teo eats at the gate. */
  staff('site-teo', 'Teo', 'Gateman', 'rider', build(1, 1), [
    shift(PLOT_SEVEN_ID, 'gate', MON_TO_FRI, 7, 17, 'site-crew'),
    shift(PLOT_SEVEN_ID, 'gate', [5], 8, 13, 'site-crew'),
  ]),
  staff('site-lofty', 'Lofty', 'Crane driver', 'techbro', build(1.12, 0.94), [
    shift(PLOT_SEVEN_ID, 'crane', MON_TO_FRI, 7, 16, 'site-crew', { breaks: SITE_BREAKS }),
  ]),
  staff('site-dunn', 'Dunn', 'Labourer', 'cook', build(0.96, 1.12), siteWeek('mixer', 'site-crew')),
  staff('site-pike', 'Pike', 'Labourer', 'meterreader', build(1.02, 1.05), [
    shift(PLOT_SEVEN_ID, 'scaffold-a', MON_TO_FRI, 7, 16, 'site-crew', { breaks: SITE_BREAKS }),
  ]),
  staff('site-mags', 'Mags', 'Labourer', 'musician', build(0.96, 1), [
    shift(PLOT_SEVEN_ID, 'scaffold-b', MON_TO_FRI, 7, 16, 'site-crew', { breaks: SITE_BREAKS }),
  ]),
  staff('site-nell', 'Nell', 'Night security', 'nightowl', build(1, 1.04), [
    shift(PLOT_SEVEN_ID, 'night-patrol', MON_TO_THU, 18, 6, 'site-security'),
  ]),
  staff('site-jett', 'Jett', 'Night security', 'gymbro', build(0.97, 0.95), [
    shift(PLOT_SEVEN_ID, 'night-patrol', FRI_TO_SUN, 18, 6, 'site-security'),
  ]),
];

/* ------------------------------------------------------ the Hearing House */

const COURT_LUNCH: readonly ShiftBreak[] = [{ from: 12.5, to: 14 }];

const COURT_STAFF: readonly WorkerDef[] = [
  staff('court-avery', 'Judge Avery', 'Judge', 'banker', build(1.03, 1.08), [
    shift(HEARING_HOUSE_ID, 'bench', MON_TO_FRI, 10, 16, 'court-bench', { breaks: COURT_LUNCH }),
  ]),
  staff('court-lowe', 'Lowe', 'Clerk of the court', 'student', build(1, 0.95), [
    shift(HEARING_HOUSE_ID, 'counter', MON_TO_FRI, 9, 10, 'court-clerk'),
    shift(HEARING_HOUSE_ID, 'clerk-desk', MON_TO_FRI, 10, 16, 'court-clerk', {
      breaks: COURT_LUNCH,
    }),
    shift(HEARING_HOUSE_ID, 'counter', MON_TO_FRI, 16, 17, 'court-clerk'),
  ]),
  staff('court-tobin', 'Tobin', 'Usher', 'caretaker', build(0.95, 1), [
    shift(HEARING_HOUSE_ID, 'usher', MON_TO_FRI, 9.5, 16.5, 'court-usher', { breaks: COURT_LUNCH }),
  ]),
  staff('court-quill', 'Ms Quill', 'Duty lawyer', 'techbro', build(0.98, 1), [
    shift(HEARING_HOUSE_ID, 'claimant-table', [0, 2, 4], 9.5, 16, 'court-counsel', {
      breaks: COURT_LUNCH,
    }),
  ]),
  staff('court-penn', 'Mr Penn', 'Duty lawyer', 'shopkeeper', build(1, 1.02), [
    shift(HEARING_HOUSE_ID, 'respondent-table', [1, 3], 9.5, 16, 'court-counsel', {
      breaks: COURT_LUNCH,
    }),
  ]),
  staff('court-marsh', 'Marsh', 'Door security', 'gymbro', build(1.04, 1.12), [
    shift(HEARING_HOUSE_ID, 'door', MON_TO_FRI, 8.5, 17.5, 'door-security'),
  ]),
];

/* --------------------------------------------- Ledger House and the mall */

/** Office hours on the floors, with lunch in the canteen. */
const DESK_DAY = (from: number, to: number): RotaShift =>
  shift('ledger-house', 'desk', MON_TO_FRI, from, to, 'staff-pass', { breaks: OFFICE_LUNCH });

/**
 * The tower's own people: two at reception, four on the gates in twelve-hour
 * shifts so the lobby is never unguarded, and the office floors filling from
 * half past seven and emptying by seven.
 */
const TOWER_STAFF: readonly WorkerDef[] = [
  staff('tower-ines', 'Ines', 'Receptionist', 'influencer', build(0.97, 0.94), [
    shift('ledger-house', 'reception', MON_TO_FRI, 7.5, 13, 'staff-pass'),
  ]),
  staff('tower-paz', 'Paz', 'Receptionist', 'student', build(1.03, 0.98), [
    shift('ledger-house', 'reception', MON_TO_FRI, 13, 18.5, 'staff-pass'),
  ]),
  staff('tower-grant', 'Grant', 'Lobby security', 'gymbro', build(1.06, 1.1), [
    shift('ledger-house', 'gates', MON_TO_THU, 7, 19, 'door-security'),
  ]),
  staff('tower-ola', 'Ola', 'Lobby security', 'rider', build(1.04, 1.06), [
    shift('ledger-house', 'gates', FRI_TO_SUN, 7, 19, 'door-security'),
  ]),
  staff('tower-vik', 'Vik', 'Night security', 'nightowl', build(1.05, 1.08), [
    shift('ledger-house', 'gates', MON_TO_THU, 19, 7, 'door-security'),
  ]),
  staff('tower-hart', 'Hart', 'Night security', 'meterreader', build(0.96, 1.04), [
    shift('ledger-house', 'gates', FRI_TO_SUN, 19, 7, 'door-security'),
  ]),
  staff('tower-ada', 'Ada', 'Analyst', 'techbro', build(0.95, 0.96), [DESK_DAY(8, 16.5)]),
  staff('tower-bo', 'Bo', 'Account manager', 'banker', build(1.02, 1.02), [DESK_DAY(9, 17.5)]),
  staff('tower-cy', 'Cy', 'Office junior', 'student', build(0.92, 0.92), [DESK_DAY(9.5, 18)]),
  staff('tower-dee', 'Dee', 'Payroll clerk', 'cook', build(0.97, 1.08), [DESK_DAY(7.5, 16)]),
  staff('tower-eli', 'Eli', 'Designer', 'musician', build(1.04, 0.95), [DESK_DAY(10, 18.5)]),
  staff('tower-fay', 'Fay', 'Team lead', 'influencer', build(0.98, 0.98), [DESK_DAY(8.5, 17)]),
];

/**
 * The mall's people: security on two shifts, two on at a time, cleaners
 * the same, an information desk split morning and evening, and a porter in
 * the loading bay. Everybody's week is five days, so a second pair covers
 * the other two.
 */
const MALL_EARLY: readonly [number, number] = [9, 16];
const MALL_LATE: readonly [number, number] = [16, 23];

function mallPair(
  ids: readonly [string, string],
  names: readonly [string, string],
  role: string,
  postId: string,
  costume: CostumeId,
  bodies: readonly [readonly [CharacterId, CharacterBuild], readonly [CharacterId, CharacterBuild]],
  days: readonly Weekday[],
  window: readonly [number, number],
): WorkerDef[] {
  return [0, 1].map((i) => {
    const [model, body] = bodies[i === 0 ? 0 : 1];
    return staff(ids[i === 0 ? 0 : 1], names[i === 0 ? 0 : 1], role, model, body, [
      shift('the-mall', postId, days, window[0], window[1], costume),
    ]);
  });
}

const WEEKDAY_SPLIT: readonly Weekday[] = [0, 1, 2, 3];

const MALL_STAFF: readonly WorkerDef[] = [
  ...mallPair(
    ['mall-reza', 'mall-tova'],
    ['Reza', 'Tova'],
    'Mall security',
    'security-round',
    'door-security',
    [
      ['gymbro', build(1, 1.04)],
      ['caretaker', build(1.06, 1)],
    ],
    WEEKDAY_SPLIT,
    MALL_EARLY,
  ),
  ...mallPair(
    ['mall-sam', 'mall-una'],
    ['Sam', 'Una'],
    'Mall security',
    'security-round',
    'door-security',
    [
      ['rider', build(0.98, 1.02)],
      ['banker', build(1.04, 1.06)],
    ],
    WEEKDAY_SPLIT,
    MALL_LATE,
  ),
  ...mallPair(
    ['mall-wim', 'mall-xan'],
    ['Wim', 'Xan'],
    'Mall security',
    'security-round',
    'door-security',
    [
      ['nightowl', build(0.98, 0.96)],
      ['meterreader', build(1.06, 1.06)],
    ],
    FRI_TO_SUN,
    MALL_EARLY,
  ),
  ...mallPair(
    ['mall-yara', 'mall-zed'],
    ['Yara', 'Zed'],
    'Mall security',
    'security-round',
    'door-security',
    [
      ['techbro', build(1.02, 1.04)],
      ['cook', build(1.04, 1.08)],
    ],
    FRI_TO_SUN,
    MALL_LATE,
  ),
  ...mallPair(
    ['mall-anu', 'mall-bea'],
    ['Anu', 'Bea'],
    'Cleaner',
    'cleaning-round',
    'porter-tabard',
    [
      ['shopkeeper', build(0.96, 1.04)],
      ['server', build(0.98, 0.96)],
    ],
    WEEKDAY_SPLIT,
    MALL_EARLY,
  ),
  ...mallPair(
    ['mall-cal', 'mall-dov'],
    ['Cal', 'Dov'],
    'Cleaner',
    'cleaning-round',
    'porter-tabard',
    [
      ['techbro', build(1.02, 1.02)],
      ['student', build(1.04, 1.02)],
    ],
    WEEKDAY_SPLIT,
    MALL_LATE,
  ),
  ...mallPair(
    ['mall-eve', 'mall-fox'],
    ['Eve', 'Fox'],
    'Cleaner',
    'cleaning-round',
    'porter-tabard',
    [
      ['nurse', build(0.95, 1.06)],
      ['musician', build(1.02, 1.06)],
    ],
    FRI_TO_SUN,
    MALL_EARLY,
  ),
  ...mallPair(
    ['mall-gus', 'mall-hana'],
    ['Gus', 'Hana'],
    'Cleaner',
    'cleaning-round',
    'porter-tabard',
    [
      ['caretaker', build(0.94, 0.98)],
      ['influencer', build(1.02, 1.02)],
    ],
    FRI_TO_SUN,
    MALL_LATE,
  ),
  staff('mall-iris', 'Iris', 'Information desk', 'server', build(1.04, 1.04), [
    shift('the-mall', 'info-desk', EVERY_DAY, 10, 16, 'staff-pass'),
  ]),
  staff('mall-jun', 'Jun', 'Information desk', 'shopkeeper', build(1.06, 0.96), [
    shift('the-mall', 'info-desk', EVERY_DAY, 16, 22, 'staff-pass'),
  ]),
  staff('mall-kai', 'Kai', 'Loading-bay porter', 'rider', build(0.94, 0.94), [
    shift('the-mall', 'loading-bay', MON_TO_SAT, 7, 13, 'porter-tabard'),
  ]),
];

/** Everybody at work in ROOMATE. */
export const WORKERS: readonly WorkerDef[] = [
  ...CAST_AT_WORK,
  ...STALL_KEEPERS,
  ...COUNTER_KEEPERS,
  ...MEND_WORKERS,
  ...SITE_CREW,
  ...COURT_STAFF,
  ...TOWER_STAFF,
  ...MALL_STAFF,
];

export function workerById(id: string): WorkerDef | undefined {
  return WORKERS.find((worker) => worker.id === id);
}

/** The worker who *is* this cast character, if they work. */
export function workerForCast(castId: CharacterId): WorkerDef | undefined {
  return WORKERS.find((worker) => worker.castId === castId);
}
