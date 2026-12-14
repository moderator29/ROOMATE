/**
 * Estate life: the gate, the guard and the clubhouse (W-12 in `docs/IDEAS.md`).
 *
 * "An estate with an unmanned gate is a set, not a place." A gate is one
 * object with a portal hook: a gatehouse with a guard on a routine, a
 * barrier, visitor bays and a visitor log. A resident's friend is let in; a
 * stranger is turned away politely. The clubhouse has a pool, a gym and a
 * court, booked by the hour and paid through the real wallet, and a board of
 * residents' events.
 *
 * Money is integer minor units. Names are invented. Lane 27 owns the
 * clubhouse, Lane 10 the gate, Lane 4 the booking screen and Lane 1 the
 * staff: `docs/design/recs/W-12.md`.
 */

import type { PortalDef } from '../building/types.js';

export interface EstateGateDef {
  readonly id: string;
  /** The estate the gate guards, by id in `ESTATES`. */
  readonly estate: string;
  /** Centre of the road at the barrier line, in the place's own metres. */
  readonly x: number;
  readonly z: number;
  /** Degrees about Y, right angles only: 0 has the estate beyond +z. */
  readonly rotation: number;
  /** Width of the road through the gate, metres. */
  readonly roadWidth: number;
  /** Which side of the road the gatehouse stands on, looking in: 1 right, -1 left. */
  readonly gatehouseSide: 1 | -1;
  /** Visitor parking bays outside the barrier. */
  readonly visitorBays: number;
  /**
   * The portal hook. Where the gate leads once the guard has let you in, as
   * a place id, or null with a line saying why not.
   */
  readonly portal: {
    readonly to: string | null;
    readonly label: string;
    readonly shutLine?: string;
    readonly seconds: number;
  };
}

/** The gate as a portal the place system already understands: a way through on the street. */
export function gatePortal(def: EstateGateDef, from: string): PortalDef {
  return {
    id: `${def.id}-portal`,
    from,
    objectId: def.id,
    kind: 'street',
    to: def.portal.to,
    label: def.portal.label,
    ...(def.portal.shutLine === undefined ? {} : { shutLine: def.portal.shutLine }),
    seconds: def.portal.seconds,
  };
}

/** Sizes shared by every estate gate. */
export const GATE_KIT = {
  gatehouse: { width: 3.4, depth: 4.2, height: 2.9 },
  /** The barrier arm: how high its pivot is, and how long it takes to lift. */
  barrierHeight: 1.05,
  barrierSeconds: 1.6,
  /** A visitor bay. */
  bay: { width: 2.6, length: 5.2 },
  /** The piers and wall either side of the road. */
  pierHeight: 3.2,
  wallHeight: 2.2,
  /** Where a visitor stands to speak to the guard, out from the gatehouse window. */
  askDistance: 1.3,
  /** How many log entries the gatehouse keeps. */
  logLength: 40,
} as const;

export type GuardPost = 'window' | 'barrier' | 'patrol' | 'tea';

export interface GuardShift {
  /** Hours on the sim clock, from inclusive, to exclusive. */
  readonly from: number;
  readonly to: number;
  readonly post: GuardPost;
}

export interface EstateResident {
  readonly username: string;
  readonly name: string;
  readonly house: string;
  /** Usernames this resident has told the gate to expect. */
  readonly expects: readonly string[];
}

export type FacilityId = 'pool' | 'gym' | 'court';

export interface FacilityDef {
  readonly id: FacilityId;
  readonly name: string;
  /** Twelve words or fewer. */
  readonly line: string;
  /** First and last bookable hour: a slot runs for one hour from each. */
  readonly opens: number;
  readonly closes: number;
  /** How many bookings one hour takes. */
  readonly places: number;
  /** Price of one hour for a resident and for a guest, in minor units. */
  readonly residentMinor: number;
  readonly guestMinor: number;
}

export interface EstateEvent {
  readonly id: string;
  /** Day of the sim week, 0 to 6. */
  readonly weekday: number;
  readonly hour: number;
  readonly name: string;
  readonly where: FacilityId | 'lawn' | 'clubhouse';
  /** Twelve words or fewer. */
  readonly line: string;
}

export interface EstateDef {
  readonly id: string;
  readonly name: string;
  readonly guardName: string;
  readonly routine: readonly GuardShift[];
  readonly residents: readonly EstateResident[];
  readonly facilities: readonly FacilityDef[];
  readonly events: readonly EstateEvent[];
}

/** What the guard says. Short, plain, polite; never unkind to a stranger. */
export const GATE_LINES = {
  resident: 'Evening. Go on through.',
  expected: 'They said you were coming. Bay two is free.',
  stranger: 'Sorry, nobody has put your name down. Ask them to call the gate.',
  nobodyHome: 'No one of that name lives here, I am afraid.',
  away: 'Back in a minute. The kettle is on.',
} as const;

/** Why a booking did not happen. Shown as written. */
export const BOOKING_REFUSAL = {
  closed: 'The clubhouse is shut at that hour.',
  full: 'That hour is full. Try the next one.',
  twice: 'You already have that hour.',
  past: 'That hour has gone.',
  unknown: 'The clubhouse has no such thing.',
} as const;

export const ESTATES: readonly EstateDef[] = [
  {
    id: 'kingswell',
    name: 'Kingswell',
    guardName: 'Mr Okoro',
    routine: [
      { from: 0, to: 6, post: 'window' },
      { from: 6, to: 10, post: 'barrier' },
      { from: 10, to: 10.25, post: 'tea' },
      { from: 10.25, to: 13, post: 'window' },
      { from: 13, to: 14, post: 'patrol' },
      { from: 14, to: 17, post: 'window' },
      { from: 17, to: 20, post: 'barrier' },
      { from: 20, to: 24, post: 'window' },
    ],
    residents: [
      {
        username: 'boss',
        name: 'The Boss',
        house: 'Stonefold',
        expects: ['scrapper', 'freeloader'],
      },
      { username: 'banker', name: 'The Banker', house: 'Longview', expects: [] },
      { username: 'gardener', name: 'The Gardener', house: 'Palmrow', expects: ['scrapper'] },
    ],
    facilities: [
      {
        id: 'pool',
        name: 'The pool',
        line: 'Twenty-five metres, heated, a lane to yourself.',
        opens: 6,
        closes: 21,
        places: 6,
        residentMinor: 0,
        guestMinor: 1500,
      },
      {
        id: 'gym',
        name: 'The gym',
        line: 'Weights, two treadmills and a mirror that judges.',
        opens: 6,
        closes: 22,
        places: 4,
        residentMinor: 500,
        guestMinor: 2000,
      },
      {
        id: 'court',
        name: 'The court',
        line: 'One hard court. Bring a friend or a wall.',
        opens: 7,
        closes: 21,
        places: 1,
        residentMinor: 2500,
        guestMinor: 4000,
      },
    ],
    events: [
      {
        id: 'swim-club',
        weekday: 1,
        hour: 7,
        name: 'Early swim',
        where: 'pool',
        line: 'Lengths before work. Quiet lane on the left.',
      },
      {
        id: 'doubles',
        weekday: 3,
        hour: 18,
        name: 'Doubles night',
        where: 'court',
        line: 'Partners drawn from a hat. Bring water.',
      },
      {
        id: 'film',
        weekday: 5,
        hour: 20,
        name: 'Film on the lawn',
        where: 'lawn',
        line: 'Blankets out at eight. Popcorn at the clubhouse.',
      },
      {
        id: 'brunch',
        weekday: 6,
        hour: 11,
        name: 'Residents brunch',
        where: 'clubhouse',
        line: 'Everyone brings one dish and one opinion.',
      },
    ],
  },
];

export function estateDef(id: string): EstateDef | undefined {
  return ESTATES.find((estate) => estate.id === id);
}

/** The working example: Kingswell's gate, estate beyond +z, leading to the clubhouse. */
export const EXAMPLE_GATE: EstateGateDef = {
  id: 'kingswell-gate',
  estate: 'kingswell',
  x: 0,
  z: 0,
  rotation: 0,
  roadWidth: 7,
  gatehouseSide: 1,
  visitorBays: 3,
  portal: { to: 'lab/estate/clubhouse', label: 'Go in', seconds: 2 },
};
