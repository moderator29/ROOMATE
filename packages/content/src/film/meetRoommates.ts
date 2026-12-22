/**
 * Pitch film 1, "Meet the Roommates" (`docs/pitch/THREE-FILMS.md`, Lane B):
 * the running order, the titles, the line-up's cards and every voiced line,
 * as data the film page (`apps/client/src/film1/`) and the sound mix
 * (`tools/film1/sound.ts`) both read, so a caption, a mouth and a voice can
 * never disagree about a second.
 *
 * The flat's scenes (the hook, the morning, the 3am thief, the evening, the
 * last gag) are `DirectedScene`s in `meetFlat.ts`. The voice script is
 * `docs/pitch/VO-film1.md`.
 */

import type { CharacterClip } from '../clips/authored.js';
import type { Expression } from '../face/expressions.js';
import type { VoicedRaccoon } from './takeOff.js';

export const MEET_FPS = 30;

/**
 * A set is one mounted scene. It starts fresh when it mounts, so a render
 * that begins at a set's first frame needs no warm-up.
 */
export type MeetSetId =
  | 'hook'
  | 'motto'
  | 'lineup'
  | 'select'
  | 'aerial'
  | 'morning'
  | 'night'
  | 'bedroom'
  | 'laundry'
  | 'landlord'
  | 'nextdoor'
  | 'nurseflat'
  | 'stairwell'
  | 'street'
  | 'ride'
  | 'cab'
  | 'lobby'
  | 'lift'
  | 'friend'
  | 'studio'
  | 'mall'
  | 'roof'
  | 'evening'
  | 'endcard';

export interface MeetSet {
  readonly id: MeetSetId;
  readonly from: number;
  readonly to: number;
}

/** Each set and how long it runs, in running order; the times are added up below. */
const RUNNING: readonly (readonly [MeetSetId, number])[] = [
  ['hook', 4.4],
  ['motto', 6.0],
  ['lineup', 42.8],
  ['select', 7.2],
  ['aerial', 6.8],
  ['morning', 33.2],
  ['night', 30.6],
  ['bedroom', 20.0],
  ['laundry', 18.0],
  ['landlord', 24.0],
  ['nextdoor', 10.6],
  ['nurseflat', 9.0],
  ['stairwell', 16.0],
  ['street', 22.0],
  ['ride', 13.0],
  ['cab', 14.0],
  ['lobby', 7.6],
  ['lift', 11.2],
  ['friend', 13.6],
  ['studio', 7.2],
  ['mall', 21.4],
  ['roof', 12.0],
  ['evening', 21.0],
  ['endcard', 6.5],
];

export const MEET_SETS: readonly MeetSet[] = RUNNING.reduce<MeetSet[]>((sets, [id, seconds]) => {
  const from = sets[sets.length - 1]?.to ?? 0;
  sets.push({ id, from, to: Math.round((from + seconds) * 100) / 100 });
  return sets;
}, []);

export const MEET_SECONDS = MEET_SETS[MEET_SETS.length - 1]?.to ?? 0;

/**
 * The sets filmed elsewhere and cut in as takes (`docs/films/takes/film1/`,
 * `tools/film1/takes-in.ts`): the new places, built by the physical-actions
 * lane. The page draws only the overlays over them.
 */
export const MEET_TAKE_SLOTS: readonly MeetSetId[] = [
  'bedroom',
  'laundry',
  'landlord',
  'nextdoor',
  'nurseflat',
  'stairwell',
  'street',
  'lobby',
  'friend',
  'studio',
  'roof',
];

export function isTakeSlot(id: MeetSetId): boolean {
  return MEET_TAKE_SLOTS.includes(id);
}

export function meetSetAt(seconds: number): MeetSet {
  const found = MEET_SETS.find((s) => seconds >= s.from && seconds < s.to);
  const last = MEET_SETS[MEET_SETS.length - 1];
  if (found !== undefined) return found;
  if (last === undefined) throw new Error('Film 1 has no sets.');
  return last;
}

export function meetSet(id: MeetSetId): MeetSet {
  const found = MEET_SETS.find((s) => s.id === id);
  if (found === undefined) throw new Error(`Film 1 has no set ${id}.`);
  return found;
}

/* ------------------------------------------------------------ the line-up */

/** One raccoon's walk out of the tunnel. */
export interface MeetStar {
  readonly id: VoicedRaccoon;
  /** His shirt number on the card. */
  readonly number: number;
  /** The name on the lower third, and what he is. */
  readonly name: string;
  readonly role: string;
  /** Two funny stats, the label and the value. */
  readonly stats: readonly (readonly [string, string])[];
  /** His move once he is on the mark, and the face he pulls for the close-up. */
  readonly pose: CharacterClip;
  readonly expression: Expression;
  /** The voiced line, by take id. */
  readonly line: string;
  /** Seconds of his turn. */
  readonly seconds: number;
  /** He trips on the way out: the line-up's last gag. */
  readonly trips?: boolean;
}

/** Seconds into a turn he reaches the mark, and starts his line. */
export const STAR_ARRIVES = 2.4;
export const STAR_SPEAKS = 3.0;
/** The tripper goes down here, is up again here, and speaks here. */
export const TRIP_AT = 1.5;
export const TRIP_UP = 3.3;
export const TRIP_SPEAKS = 4.2;

export const MEET_STARS: readonly MeetStar[] = [
  {
    id: 'billpayer',
    number: 3,
    name: 'The Bill-Payer',
    role: 'Keeps the lights on. Keeps the receipts.',
    stats: [
      ['Rent paid on time', '100%'],
      ['Receipts kept', 'All of them'],
    ],
    pose: 'pose-arms-folded',
    expression: 'frustrated',
    line: 'F1-03',
    seconds: 6.2,
  },
  {
    id: 'nightowl',
    number: 7,
    name: 'The Night Owl',
    role: 'Awake when you are not.',
    stats: [
      ['Bedtime', '4:40 AM'],
      ['Alarms snoozed', '3 a day'],
    ],
    pose: 'pose-wink',
    expression: 'wink',
    line: 'F1-04',
    seconds: 6.4,
  },
  {
    id: 'gymbro',
    number: 10,
    name: 'The Gym Bro',
    role: 'Lifts. Mostly himself.',
    stats: [
      ['Gym visits', 'Daily (mirror only)'],
      ['Protein in the fridge', 'Labelled'],
    ],
    pose: 'pose-flex',
    expression: 'smug',
    line: 'F1-02',
    seconds: 7.2,
  },
  {
    id: 'freeloader',
    number: 0,
    name: 'The Freeloader',
    role: 'Eats your food. Calls it sharing.',
    stats: [
      ['Rent paid on time', '12%'],
      ['Snacks stolen', 'Classified'],
    ],
    pose: 'shrug',
    expression: 'smug',
    line: 'F1-05',
    seconds: 6.4,
  },
  {
    id: 'boss',
    number: 1,
    name: 'The Boss',
    role: 'Captain. Self-appointed.',
    stats: [
      ['Family meetings called', '41'],
      ['Meetings attended', '1'],
    ],
    pose: 'pose-nod',
    expression: 'happy',
    line: 'F1-01',
    seconds: 10.0,
    trips: true,
  },
];

/** Seconds from the line-up's start to each star's turn. */
export function starStarts(): readonly number[] {
  const out: number[] = [];
  let at = 0.6;
  for (const star of MEET_STARS) {
    out.push(at);
    at += star.seconds;
  }
  return out;
}

/** The rest of the cast, a quick cut each, after the five. */
export const MEET_ROSTER = [
  'bosslady',
  'influencer',
  'musician',
  'student',
  'techbro',
  'cryptodegen',
] as const;
export const ROSTER_CUT = 0.62;

/* ------------------------------------------------------------ titles */

/** A location title: the game's lower-left card with its gold rule. */
export interface MeetTitle {
  readonly at: number;
  readonly seconds: number;
  readonly place: string;
  readonly detail: string;
}

function title(
  set: MeetSetId,
  after: number,
  seconds: number,
  place: string,
  detail: string,
): MeetTitle {
  return { at: Math.round((meetSet(set).from + after) * 100) / 100, seconds, place, detail };
}

export const MEET_TITLES: readonly MeetTitle[] = [
  title('aerial', 0.6, 3.4, 'Number 14, Market Row', '07:02 · Minus 3 · Clear'),
  title('night', 0.6, 3.2, 'Last night', '03:19 · Flat 3B kitchen'),
  title('ride', 0.6, 3.0, 'Off to the mall', 'Market Row · 10:40'),
  title('cab', 0.6, 3.0, 'Plan B', 'Market Row · 10:41'),
  title('mall', 0.6, 3.4, 'Quay Galleria', 'Glasswharf · Open till 22:00'),
  title('evening', 0.6, 3.0, 'Flat 3B', '21:30 · Bills night'),
];

/* ------------------------------------------------------------ the voices */

/** A voiced line, by take id: who, when it starts in the film, the words. */
export interface MeetLine {
  readonly id: string;
  readonly at: number;
  readonly who: VoicedRaccoon;
  readonly text: string;
}

const LINEUP_FROM = meetSet('lineup').from;
const STARTS = starStarts();
const WORDS: Readonly<Record<string, string>> = {
  'F1-01': 'Captain of the flat. Chores, rent, morale. Mostly morale.',
  'F1-02': 'Gym Bro. I lift things. Mostly the fridge.',
  'F1-03': 'I pay the bills. All of them.',
  'F1-04': 'Night Owl. Ask me anything after midnight.',
  'F1-05': 'Freeloader. I bring the vibes.',
};

const STAR_LINES: readonly MeetLine[] = MEET_STARS.map((star, i) => ({
  id: star.line,
  at: LINEUP_FROM + (STARTS[i] ?? 0) + (star.trips === true ? TRIP_SPEAKS : STAR_SPEAKS),
  who: star.id,
  text: WORDS[star.line] ?? '',
}));

/** Film seconds the 3am freeze is held on the five answers, and the scene second it lands on. */
export const NIGHT_HOLD_SECONDS = 4.6;
export const NIGHT_FREEZE_AT = 14.4;

/** A 3am line's film second: after the freeze, the hold comes first. */
function night(sceneSeconds: number): number {
  return at('night', sceneSeconds + (sceneSeconds >= NIGHT_FREEZE_AT ? NIGHT_HOLD_SECONDS : 0));
}

/** Where each later set's lines fall, seconds into the set. */
function at(set: MeetSetId, seconds: number): number {
  return Math.round((meetSet(set).from + seconds) * 100) / 100;
}

export const MEET_LINES: readonly MeetLine[] = [
  ...STAR_LINES,
  {
    id: 'F1-06',
    at: at('select', 0.5),
    who: 'boss',
    text: 'Pick a roommate. Choose wisely. Choose me.',
  },
  { id: 'F1-07', at: at('morning', 1.2), who: 'nightowl', text: 'Alarm? I only just went to bed.' },
  {
    id: 'F1-08',
    at: at('morning', 7.4),
    who: 'gymbro',
    text: 'Bathroom is mine. Twenty minutes. Pump first.',
  },
  {
    id: 'F1-09',
    at: at('morning', 12.4),
    who: 'billpayer',
    text: 'Five raccoons. One sink. Great planning.',
  },
  {
    id: 'F1-10',
    at: at('morning', 16.4),
    who: 'freeloader',
    text: 'I will shower tomorrow. For the planet.',
  },
  {
    id: 'F1-11',
    at: at('morning', 21.2),
    who: 'boss',
    text: 'Group chat. Thumbs up when read. Everybody.',
  },
  /* The 3am thief: the game's own voiced lines (`kitchen3amPlay`, the excuse that flops). */
  {
    id: 'A01',
    at: night(9.9),
    who: 'freeloader',
    text: 'It says "do not touch". Not "do not eat".',
  },
  { id: 'A02', at: night(11.99), who: 'gymbro', text: 'That was mine. It had my name on it.' },
  {
    id: 'A03',
    at: night(14.8),
    who: 'freeloader',
    text: 'I am only testing your food. Safety first.',
  },
  { id: 'A04', at: night(17.8), who: 'gymbro', text: 'At 3am?' },
  {
    id: 'A05',
    at: night(20.1),
    who: 'freeloader',
    text: "Food poisoning doesn't respect office hours.",
  },
  { id: 'A06', at: night(23.0), who: 'gymbro', text: 'You have sauce all over your face.' },
  {
    id: 'F1-32',
    at: at('ride', 0.3),
    who: 'boss',
    text: 'Everyone in! The mall waits for nobody.',
  },
  { id: 'F1-33', at: at('ride', 3.5), who: 'gymbro', text: 'Shotgun! Last one in walks.' },
  {
    id: 'F1-34',
    at: at('ride', 6.6),
    who: 'freeloader',
    text: 'I was last. Fine. I will walk. Slowly.',
  },
  {
    id: 'F1-55',
    at: at('cab', 7.3),
    who: 'freeloader',
    text: 'Tower Quay, please. And step on it. Gently.',
  },
  {
    id: 'F1-19',
    at: at('mall', 1.2),
    who: 'nightowl',
    text: 'Shops, lights, free samples. I live here now.',
  },
  { id: 'F1-20', at: at('mall', 7.0), who: 'billpayer', text: 'We came for one lamp. One.' },
  { id: 'F1-21', at: at('mall', 10.4), who: 'boss', text: 'Card, please. I have got this.' },
  {
    id: 'F1-23',
    at: at('mall', 14.4),
    who: 'freeloader',
    text: 'Declined? Rude. Try it again, but nicer.',
  },
  {
    id: 'F1-24',
    at: at('evening', 1.6),
    who: 'billpayer',
    text: 'Bills. Power, water, internet. Who is paying?',
  },
  { id: 'F1-25', at: at('evening', 6.2), who: 'gymbro', text: 'I pay in gains.' },
  {
    id: 'F1-26',
    at: at('evening', 7.9),
    who: 'nightowl',
    text: 'I pay in stories. Very good stories.',
  },
  { id: 'F1-27', at: at('evening', 10.8), who: 'freeloader', text: 'I pay attention. Sometimes.' },
  { id: 'F1-28', at: at('evening', 13.2), who: 'boss', text: 'Equal shares. Starting tomorrow.' },
  { id: 'F1-29', at: at('evening', 16.2), who: 'billpayer', text: 'Fine. Bring it in. Quick hug.' },
];

/** Seconds into the mall set at which the shop's sheet slides in over the right of the frame. */
export const MALL_SHEET_OPENS = 12.6;

/* ------------------------------------------------------------ the end */

export const MEET_MOTTO = [
  'Slow is smooth.',
  'Smooth is fast.',
  'But living with these raccoons is never smooth.',
] as const;
