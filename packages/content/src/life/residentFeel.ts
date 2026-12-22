/**
 * How residents take the player: how near is noticed, how long before they
 * say hello, what counts as being walked into, and how big each gesture is.
 * Metres, seconds, radians. The rules are `packages/sim/src/residents`; the
 * drawing is `apps/client/src/world/life/residentAct.ts`.
 */

import type { Expression } from '../face/expressions.js';
import type { PersonalityId } from '../personalities.js';
import type { ResidentDoing, ResidentLine } from './residentTypes.js';

/** What a resident's body does about the player, over what they were doing. */
export type ResidentGesture =
  /** The head comes round, the eyes first. */
  | 'notice'
  | 'wave'
  /** Your feet, for a long moment, then your face. */
  | 'stare'
  /** Both paws out: what was that. */
  | 'object'
  /** Up off their heels, ears back, then down. */
  | 'startle'
  /** Turned to look at somebody else's trouble. */
  | 'witness'
  /** What is left of the pile, looked at. Then the broom again. */
  | 'sigh';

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
  /** A sweeper's pile is this far in front of them, where the broom ends. */
  pileAheadM: 1.15,
  /** Closer than this to its middle is walking through it. */
  overWorkM: 0.6,
  /** The slowest a player can be going and still have walked over it. */
  overWorkMps: 0.6,
  /** What a walk through leaves of it, how fast it goes, and how long it takes to sweep up again. */
  pileLeft: 0.18,
  pileGoesPerS: 4,
  resweepS: 26,
  startleS: 0.7,
  /** How long a sweeper looks at the feet in his pile, and then at whose they are, before a word. */
  stareS: 2.2,
  objectS: 3.4,
  sighS: 2.6,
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

/** A direction in the body's own frame: out to the arm's side, up, and ahead. */
export type ArmAim = readonly [out: number, up: number, ahead: number];

/** Where an arm points: the upper arm, then the forearm. */
export interface ArmPose {
  readonly upper: ArmAim;
  readonly fore: ArmAim;
}

/**
 * The gestures. An arm is given a direction to point in, not a turn to add:
 * the raccoons' idles hold their arms differently, and a turn that waves on
 * one scratches the chin of another. The rest are radians, metres, seconds
 * and beats a second.
 */
export const RESIDENT_GESTURE = {
  /** The elbow out at the shoulder, the paw up beside the ears and beating outwards. */
  wave: {
    arm: { upper: [0.92, 0.3, 0.15], fore: [0.35, 1, 0.1] } satisfies ArmPose,
    swing: 0.45,
    hz: 2,
    inS: 0.3,
    outS: 0.4,
  },
  /** Both forearms up, paws open, the chest back a little. */
  object: {
    arm: { upper: [0.6, -0.7, 0.3], fore: [0.55, 0.45, 0.75] } satisfies ArmPose,
    lean: 0.13,
    beat: 0.35,
    hz: 1.7,
    inS: 0.16,
    outS: 0.45,
  },
  startle: {
    arm: { upper: [0.9, -0.1, 0.1], fore: [0.6, 0.8, 0.2] } satisfies ArmPose,
    hopM: 0.09,
    lean: 0.2,
    inS: 0.08,
    outS: 0.2,
  },
  /** Chin down at your feet for most of it, then up. */
  stare: { chin: 0.5, up: -0.06, feetShare: 0.62, liftShare: 0.16, inS: 0.3 },
  /** One paw at what you did, the other on the broom. */
  blame: { arm: { upper: [0.3, -0.5, 0.75], fore: [0.05, -0.3, 1] } satisfies ArmPose },
  /** Everything goes down a notch: the chin, the shoulders, the day. */
  sigh: { chin: 0.5, slump: 0.18, inS: 0.6, outS: 0.6 },
  /** A turn of the chest towards somebody else's trouble. */
  witness: { twist: 0.3, inS: 0.35, outS: 0.5 },
  /** Asleep sitting up: chin on chest, listing slowly to one side, and a catch back at the end. */
  nap: { chin: 0.6, list: 0.22, periodS: 7, catchShare: 0.12 },
  /** The phone at arm's length, chin up. */
  film: {
    arm: { upper: [0.25, 0.05, 1], fore: [0, 0.4, 1] } satisfies ArmPose,
    chin: -0.12,
  },
  /** Head back, looking up at the thing that is broken, one paw to the chin. */
  inspect: {
    arm: { upper: [0.2, -0.75, 0.6], fore: [-0.35, 1, 0.45] } satisfies ArmPose,
    chin: -0.3,
    hz: 0.13,
    sway: 0.25,
  },
  /** An arm out straight at the one thing wrong with it, jabbing. */
  haggle: {
    arm: { upper: [0.2, -0.3, 0.9], fore: [-0.05, 0.12, 1] } satisfies ArmPose,
    beat: 0.22,
    hz: 0.7,
  },
  /** The parcel held in front, both arms round it. */
  deliver: { arm: { upper: [0.25, -0.85, 0.45], fore: [-0.3, 0.05, 1] } satisfies ArmPose },
  /** Both paws on the broom in front, the shoulders going with it. */
  sweep: {
    arm: { upper: [0.15, -0.85, 0.5], fore: [-0.4, -0.15, 0.9] } satisfies ArmPose,
    twist: 0.2,
  },
  /** Strumming nothing, knees going. */
  perform: {
    left: { upper: [0.5, -0.6, 0.4], fore: [0.2, 0.7, 0.6] } satisfies ArmPose,
    right: { upper: [0.35, -0.85, 0.1], fore: [-0.5, 0.05, 0.8] } satisfies ArmPose,
    strum: 0.5,
    hz: 1.6,
    nod: 0.12,
  },
} as const;

/** The face each gesture wears, and each thing they do when nobody is about. */
export const RESIDENT_FACE: {
  readonly gesture: Readonly<Record<ResidentGesture, Expression>>;
  readonly doing: Readonly<Partial<Record<ResidentDoing, Expression>>>;
} = {
  gesture: {
    notice: 'surprised',
    wave: 'happy',
    stare: 'deadpan',
    object: 'angry',
    startle: 'gasp',
    witness: 'giggle',
    sigh: 'sulking',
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
export const RESIDENT_MUTTER: Readonly<Partial<Record<ResidentDoing, readonly ResidentLine[]>>> = {
  film: ['And THIS is a window.', 'Link in the sandwich.', 'Hi, both of you.'],
  haggle: ['And if I take two?', 'It has a scratch. Look. There.', 'What if I just stand here?'],
  perform: ['This one is about stairs.', 'Everybody! Anybody!', 'La. And then a bit more la.'],
  inspect: ['Hm.', 'Well, there is your problem. Somewhere.', 'That should be on.'],
  deliver: ['Two minutes!', 'It is definitely this door.', 'Hello? Parcel? Anyone?'],
  sweep: [
    'There. Clean.',
    'Every day. The same pile.',
    { say: 'Who sheds this much?', snow: false },
    { say: 'Every day. The same leaf.', snow: false },
    { say: 'I did this yesterday. It snowed.', snow: true },
    { say: 'Every day. The same snow.', snow: true },
  ],
};

/** Who is drawn as a full model first: a resident counts as this much nearer the lens than they are. */
export const RESIDENT_NEARER = { byM: 4, reactingByM: 9 } as const;

/**
 * Room for them to be seen in. Each resident within `nearM` of the player
 * keeps `groupsEach` groups of passers-by in; within `quietM` of one, the
 * passers who are out walk through and do not stop, wait or start there; and
 * nobody new is cast as the raccoon of a resident within `ownFaceM`.
 */
export const RESIDENT_ROOM = {
  nearM: 30,
  groupsEach: 6,
  quietM: 9,
  ownFaceM: 16,
  /** The townsfolk plan their walks round a resident by this much, but for this share of them. */
  cornerM: 5.5,
  strollBy: 0.2,
  /** A walk's pauses can put it this many minutes off its steady pace. */
  slackMinutes: 6,
  /** The biggest group of passers-by that walks through, one group at a time; the next turns back. */
  throughSize: 2,
  /** How fast somebody who turns back changes to the other side of the pavement, metres a second. */
  changeSideMps: 0.6,
} as const;

/** What somebody has in their paw while they are at it, where it is theirs and not the job's. */
export const RESIDENT_HOLDS: Readonly<
  Partial<Record<string, Partial<Record<ResidentDoing, 'onion'>>>>
> = {
  cook: { haggle: 'onion' },
};

/** How often a mutter shows: this many seconds long, once in each stretch. */
export const RESIDENT_MUTTER_EVERY = { stretchS: 13, showS: 3.6 } as const;

/**
 * What two residents stood together say, in turns: the first line is the
 * first one's by id. Everything else on the street says `CONVERSATION.lines`.
 */
export const RESIDENT_CHATS: Readonly<Record<string, readonly string[]>> = {
  'server+shopkeeper': [
    'What did you go out for?',
    'Five things. One was milk.',
    'And that is a kite.',
    'It was next to the milk.',
    'Is there any milk?',
    'There was a smell of milk.',
  ],
};
