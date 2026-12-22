/**
 * How residents take the player: how near is noticed, how long before they
 * say hello, what counts as being walked into, and how big each gesture is.
 * Metres, seconds, radians. The rules are `packages/sim/src/residents`; the
 * drawing is `apps/client/src/world/life/residentAct.ts`.
 */

import type { Expression } from '../face/expressions.js';
import type { PersonalityId } from '../personalities.js';
import type { ResidentDoing } from './residentTypes.js';

/** What a resident's body does about the player, over what they were doing. */
export type ResidentGesture =
  /** The head comes round, the eyes first. */
  | 'notice'
  | 'wave'
  /** Both paws out: what was that. */
  | 'object'
  /** Up off their heels, ears back, then down. */
  | 'startle'
  /** Turned to look at somebody else's trouble. */
  | 'witness';

export const RESIDENT_REACT = {
  /** Seen from this far, when the player is in front of them. */
  noticeM: 5.5,
  /** Half the angle they can see over, radians. */
  noticeHalfAngle: 1.9,
  /** And close enough to be spoken to. */
  greetM: 3.8,
  /** Seconds of looking before the paw goes up, by temper: the chill take their time. */
  beatS: { chill: 0.9, messy: 0.5, hustler: 0.25, nightowl: 1.3, bossy: 0.4 } satisfies Record<
    PersonalityId,
    number
  >,
  waveS: 2.6,
  /** One hello in the street at a time: a chorus is a crowd. */
  hushS: 5,
  /** They have said hello; not again for this many sim minutes. */
  greetEveryMinutes: 240,
  /** Hellos on this many different visits and they know you. */
  knownAfter: 2,

  /** Closer than this at more than `bumpMps` is walking into somebody. */
  bumpM: 0.75,
  bumpMps: 2.6,
  /** Closer than this to somebody sweeping is walking over the pile. */
  overWorkM: 1.5,
  /** The slowest a player can be going and still have walked over it. */
  overWorkMps: 0.6,
  startleS: 0.7,
  objectS: 3.4,
  /** They let one go before they object again, seconds. */
  objectRestS: 14,
  /** Grudges are kept for this many sim days. */
  grudgeDays: 2,

  /** Everybody within this of a fuss looks at it, and for how long. */
  witnessM: 9,
  witnessS: 2.8,
  /** The share of a second between one head turning and the next, by distance. */
  witnessDelayPerM: 0.09,

  /** A walker on a line this close to theirs, this soon, is stepped round. */
  aside: { lookAheadS: 1.4, lineM: 0.75, stepM: 0.6, easePerS: 3.2, fromMps: 0.8 },
} as const;

/** Too busy, or too asleep, to look up when somebody only walks past. */
export const RESIDENT_HEEDLESS: ReadonlySet<ResidentDoing> = new Set(['nap']);

/**
 * The gestures as turns off the pose the clip left: `out` lifts an arm
 * sideways, `raise` lifts it forward, `elbow` bends the forearm up. Radians,
 * seconds, metres and beats a second.
 */
export const RESIDENT_GESTURE = {
  /** The upper arm out level, the forearm up beside the head and beating. */
  wave: { out: 1.2, raise: 0.3, elbow: 1.45, swing: 0.36, hz: 2, inS: 0.3, outS: 0.4 },
  /** Both forearms up, paws open, the chest back a little. */
  object: {
    raise: 0.5,
    out: 0.42,
    elbow: 1.3,
    lean: 0.13,
    beat: 0.18,
    hz: 1.7,
    inS: 0.16,
    outS: 0.45,
  },
  startle: { hopM: 0.09, lean: 0.2, out: 0.9, elbow: 0.9, inS: 0.08, outS: 0.2 },
  /** A turn of the chest towards somebody else's trouble. */
  witness: { twist: 0.3, inS: 0.35, outS: 0.5 },
  /** Asleep sitting up: chin on chest, listing slowly to one side, and a catch back at the end. */
  nap: { chin: 0.6, list: 0.22, periodS: 7, catchShare: 0.12 },
  /** The phone at arm's length, chin up. */
  film: { raise: 1.15, elbow: 0.35, chin: -0.12, bob: 0.06, hz: 0.4 },
  /** Head back, looking up at the thing that is broken, one paw to the chin. */
  inspect: { chin: -0.3, raise: 0.35, elbow: 2, hz: 0.13, sway: 0.25 },
  /** One paw out over the counter, tapping the point home. */
  haggle: { raise: 0.45, elbow: 0.95, beat: 0.3, hz: 0.9 },
  /** The parcel held in front, both arms round it. */
  deliver: { raise: 0.3, elbow: 1.2, in: 0.12 },
  /** Both paws on the broom, the shoulders going with it. */
  sweep: { raise: 0.45, elbow: 0.85, twist: 0.16 },
  /** Strumming nothing, eyes shut, knees going. */
  perform: { raise: 0.35, elbow: 1.35, strum: 0.4, hz: 1.6, nod: 0.12 },
} as const;

/** The face each gesture wears, and each thing they do when nobody is about. */
export const RESIDENT_FACE: {
  readonly gesture: Readonly<Record<ResidentGesture, Expression>>;
  readonly doing: Readonly<Partial<Record<ResidentDoing, Expression>>>;
} = {
  gesture: {
    notice: 'surprised',
    wave: 'happy',
    object: 'angry',
    startle: 'gasp',
    witness: 'giggle',
  },
  doing: {
    sweep: 'proud',
    film: 'starstruck',
    haggle: 'suspicious',
    browse: 'hungry',
    inspect: 'suspicious',
    perform: 'smug',
    deliver: 'nervous',
    nap: 'asleep',
  },
};

/** What a resident says to nobody in particular, by what they are doing. */
export const RESIDENT_MUTTER: Readonly<Partial<Record<ResidentDoing, readonly string[]>>> = {
  film: ['And THIS is a window.', 'Link in the sandwich.', 'Hi, both of you.'],
  haggle: ['And if I take two?', 'It has a scratch. Look. There.', 'What if I just stand here?'],
  perform: ['This one is about stairs.', 'Everybody! Anybody!', 'La. And then a bit more la.'],
  inspect: ['Hm.', 'Well, there is your problem. Somewhere.', 'That should be on.'],
  deliver: ['Two minutes!', 'It is definitely this door.', 'Hello? Parcel? Anyone?'],
  sweep: ['There. Clean.', 'Who sheds this much?', 'Every day. The same leaf.'],
};

/** Who is drawn as a full model first: a resident counts as this much nearer the lens than they are. */
export const RESIDENT_NEARER = { byM: 4, reactingByM: 9 } as const;

/** How often a mutter shows: this many seconds long, once in each stretch. */
export const RESIDENT_MUTTER_EVERY = { stretchS: 13, showS: 3.6 } as const;

/**
 * What two residents stood together say, in turns: the first line is the
 * first one's by id. Everything else on the street says `CONVERSATION.lines`.
 */
export const RESIDENT_CHATS: Readonly<Record<string, readonly string[]>> = {
  'barnaby+hetty': [
    'So I said to the pigeon...',
    'Is this about the bins?',
    'It becomes about the bins.',
    'I have until half past.',
    'Now, this was before stairs.',
    'I am writing none of this down.',
  ],
};
