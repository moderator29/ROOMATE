/**
 * Friends' homes: who opens the door, when, and what they say.
 *
 * Who lives where is the ruled table in `docs/design/HOMES.md` section 5. A
 * host who is also a resident of the street (`life/residents.ts`) keeps that
 * one timetable: he is in when his own week says `home`, and nobody writes
 * his hours twice. The rules are `packages/sim/src/visits`.
 *
 * Lines are bubbles, twelve words or fewer once a name is in them; `{name}`
 * is the player.
 */

import type { HourRange } from '../building/neighbours.js';
import type { CharacterId } from '../characters.js';
import type { CharacterClip } from '../clips/authored.js';
import { FERN_CLOSE_DOORS } from './fern-close-ground.js';
import { GLASSHOUSE_DOOR } from './glasshouse.js';
import { DUPLEX_DOOR } from './larkhill-duplex.js';
import {
  GLASSHOUSE_PLACE,
  LARKHILL_CLOSE,
  NUMBER_4_GROUND,
  TERN_12A,
  TERN_TWELFTH,
} from './places.js';
import { TERN_12A_DOOR } from './tern-house-12a.js';

/** A spot on the floor of the home, metres, and the way he faces there, degrees. */
export interface HostSpot {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}

export interface HostSeat {
  readonly objectId: string;
  readonly index: number;
}

/** Somebody else who is round there when the host is in. */
export interface HomeGuestDef {
  readonly who: CharacterId;
  /** On his feet at a spot, or sat down on a seat. */
  readonly at: HostSpot | HostSeat;
  /**
   * The hours he may be round there. Left out: whenever the host lets anybody
   * in. Somebody with a week of his own only comes once that week has him home.
   */
  readonly hours?: readonly HourRange[];
  /** What he does when the visitor comes near, and what he says with it. */
  readonly clip: CharacterClip;
  readonly line: string;
}

export interface HomeHostDef {
  /** The home, as the map names it. */
  readonly home: string;
  readonly who: CharacterId;
  /** The door a visitor knocks at: the place it is reached from and the door object there. */
  readonly door: {
    readonly place: string;
    readonly objectId: string;
    /** Part of the house's own model, with no hinge: nobody waits to see it open. */
    readonly fixed?: boolean;
  };
  /** When he is in, for somebody with no timetable of his own. */
  readonly atHome?: readonly HourRange[];
  /** Hours he is in and does not come to the door. */
  readonly asleep: readonly HourRange[];
  /** Where he stands to let a visitor in and to see him out. */
  readonly welcomeAt: HostSpot;
  /** Where a visitor comes in, on the home's side of the door. */
  readonly doorway: { readonly x: number; readonly z: number };
  /** His own seat, and where he stands before he sits down. */
  readonly seat: HostSeat & { readonly from: HostSpot };
  readonly guests: readonly HomeGuestDef[];
  readonly lines: {
    readonly welcome: readonly string[];
    /** On the way in. */
    readonly lead: readonly string[];
    /** Once he has sat down, one after another. */
    readonly settled: readonly string[];
    readonly goodbye: readonly string[];
    readonly away: string;
    readonly asleep: string;
  };
}

/** How a host behaves, in seconds and metres. */
export const HOST_FEEL = {
  /** He waves and says hello before he turns to lead the way. */
  welcomeSeconds: 3.6,
  /** A little slower than the player walks, so nobody is left behind. */
  pace: 1.05,
  /** He stops and looks back when the visitor is further off than this. */
  waitBeyond: 3.4,
  /** He gives a body in his way this much room, and stops rather than walk into it. */
  elbow: 0.75,
  /** A line stays up this long, and this long passes before the next. */
  lineSeconds: 3.4,
  lineGapSeconds: 5,
  /** He talks to somebody this near, not across the house. */
  earshot: 4.5,
  /** A guest looks up and says his piece when the visitor is this near. */
  guestNotices: 2.6,
  /** Back by the door this close, the visitor is leaving. */
  leavingWithin: 1.7,
  /** He is out of the house this many minutes before his first stop of the day. */
  leavesEarlyMinutes: 30,
} as const;

/** When the table at Number 4 is full. */
const SUPPER: readonly HourRange[] = [[19, 23]];

export const HOME_HOSTS: readonly HomeHostDef[] = [
  {
    home: GLASSHOUSE_PLACE,
    who: 'techbro',
    door: { place: LARKHILL_CLOSE, objectId: FERN_CLOSE_DOORS.glasshouse, fixed: true },
    /* Up half the night with the app, and out by half past eight. */
    asleep: [[3, 7]],
    welcomeAt: { x: 2, z: 6.9, facing: -57 },
    doorway: GLASSHOUSE_DOOR,
    seat: { objectId: 'sofa-long', index: 1, from: { x: 4.255, z: 4.05, facing: 180 } },
    guests: [
      {
        who: 'gymbro',
        at: { x: 1.5, z: 3.25, facing: 90 },
        clip: 'pose-flex',
        line: 'The fire is warm. So are these.',
      },
    ],
    lines: {
      welcome: [
        '{name}! The doorbell says you are a parcel.',
        '{name}! Come in. The door has approved you.',
        'You again, {name}. The door remembers. It should not.',
      ],
      lead: ['Lights on. Lights. There is also a switch.', 'Follow me. The floor is up to date.'],
      settled: [
        'Sit. The sofa has nearly finished updating.',
        'The smart thermostat bought itself a subscription.',
        'The fire is an app. The heat is extra.',
      ],
      goodbye: ['Bye, {name}. The door will ask you to rate it.', 'Bye, {name}. Mind the update.'],
      away: 'The doorbell says he is out. It says sorry, too.',
      asleep: 'Asleep. The doorbell took your name down, kindly.',
    },
  },
  {
    home: TERN_12A,
    who: 'nightowl',
    door: { place: TERN_TWELFTH, objectId: 'door-12a' },
    /* Out for his breakfast in the evening, and in bed for most of the day. */
    atHome: [
      [0, 19],
      [22.5, 24],
    ],
    asleep: [[10, 17]],
    welcomeAt: { x: 5.5, z: 4.6, facing: 54 },
    doorway: TERN_12A_DOOR,
    seat: { objectId: 'sofa', index: 0, from: { x: 3.3, z: 3.3, facing: 270 } },
    guests: [],
    lines: {
      welcome: [
        'Alarm? Oh. {name}. I only just went to bed.',
        '{name}! Come in. Mind the daylight, it stays outside.',
        'Is it you, {name}, or is it still last night?',
      ],
      lead: ['This way. Do not wake the lamp.', 'Walk soft. The kettle is asleep.'],
      settled: [
        'I tried a morning once. Far too bright.',
        'The river is best at four. Nobody is using it.',
        'Breakfast is at nine. The dark nine.',
      ],
      goodbye: [
        'Night, {name}. Or morning. One of those.',
        'Go gently, {name}. It is day out there.',
      ],
      away: 'Out for his breakfast. Back before midnight, says the note.',
      asleep: 'Fast asleep. The note says: sorry, try me at midnight.',
    },
  },
  {
    home: NUMBER_4_GROUND,
    who: 'shopkeeper',
    door: { place: LARKHILL_CLOSE, objectId: FERN_CLOSE_DOORS.number4, fixed: true },
    asleep: [[1, 6.5]],
    welcomeAt: { x: 1.95, z: 7.2, facing: -56 },
    doorway: DUPLEX_DOOR,
    seat: { objectId: 'chair-n2', index: 0, from: { x: 4.85, z: 5.35, facing: 0 } },
    guests: [
      {
        who: 'banker',
        at: { objectId: 'chair-n1', index: 0 },
        hours: SUPPER,
        clip: 'seated-talk',
        line: 'I brought nothing. It was reduced.',
      },
      {
        who: 'caretaker',
        at: { objectId: 'chair-n3', index: 0 },
        hours: SUPPER,
        clip: 'seated-argue',
        line: 'I swept your step on the way in. Twice.',
      },
      {
        who: 'student',
        /* The free chair is the one nearest the hall: a visitor's, seen past nobody. */
        at: { objectId: 'chair-s3', index: 0 },
        hours: SUPPER,
        clip: 'seated-doze',
        line: 'I am awake. Pass the bread to that side.',
      },
      {
        who: 'cook',
        at: { objectId: 'chair-s2', index: 0 },
        hours: SUPPER,
        clip: 'seated-argue',
        line: 'Too much salt. I will have some more.',
      },
    ],
    lines: {
      welcome: [
        '{name}! Come in. I bought six chairs and no milk.',
        '{name}! Sit anywhere. I forget whose is whose.',
        'You came back, {name}! Was it for the milk?',
      ],
      lead: ['Through here. Mind the bags. All of the bags.', 'There is soup. It began as milk.'],
      settled: [
        'I went out for milk. That was Tuesday.',
        'Have some more. There is always one more.',
        'Six chairs, and they all come round. Good.',
      ],
      goodbye: ['Take a bag, {name}. Take two. Please.', 'Bye, {name}. If you see milk, shout.'],
      away: 'Out at the shops. The list is on the mat.',
      asleep: 'Asleep. The hall light is on for you, though.',
    },
  },
];

const BY_HOME = new Map(HOME_HOSTS.map((host) => [host.home, host]));
const BY_DOOR = new Map(HOME_HOSTS.map((host) => [host.door.objectId, host]));

/** Where somebody of the street lives, if it is one of these homes: the timetable's `home` is here. */
export function homeOf(who: string): string | null {
  return HOME_HOSTS.find((host) => host.who === who)?.home ?? null;
}

/** Who lives at this home, if it is somebody you can call on. */
export function hostOf(home: string): HomeHostDef | null {
  return BY_HOME.get(home) ?? null;
}

/** Whose front door this is, from outside. */
export function hostAtDoor(objectId: string): HomeHostDef | null {
  return BY_DOOR.get(objectId) ?? null;
}
