/**
 * The three roommates who live here whether or not anybody is playing.
 *
 * Everything the household AI is tuned by lives in this file: the hours each
 * raccoon keeps, how much each one cares about a given goal, how fast a mood
 * settles and how long a grudge lasts. `packages/sim/src/ai` reads these
 * numbers and holds none of its own.
 *
 * The cast and their personalities come from `characters.ts` and
 * `personalities.ts`; this is the behaviour layer on top of them.
 */

import { CHARACTERS, type CharacterId } from './characters.js';
import type { PersonalityId } from './personalities.js';

/** What a raccoon can decide to go and do. */
export type GoalId = 'sleep' | 'eat' | 'wash' | 'tidy' | 'work' | 'fun' | 'social';

export const GOAL_IDS: readonly GoalId[] = [
  'sleep',
  'eat',
  'wash',
  'tidy',
  'work',
  'fun',
  'social',
];

/**
 * A stretch of the day and what it pulls a raccoon towards. A band biases a
 * score, it never forces a goal, so a starving night owl still eats at noon.
 * Bands wrap past midnight when `toHour` is the smaller number.
 */
export interface ScheduleBand {
  readonly fromHour: number;
  readonly toHour: number;
  /** Multiplier per goal, roughly 0.4 to 1.8. Unlisted goals sit at 1. */
  readonly bias: Partial<Record<GoalId, number>>;
}

export interface RoommateDef {
  readonly id: CharacterId;
  readonly personality: PersonalityId;
  /** Where this one sleeps. The Freeloader has no bed and the sofa knows it. */
  readonly bedObjectId: string;
  /** How much this raccoon cares about each goal, before needs and schedule. */
  readonly weights: Readonly<Record<GoalId, number>>;
  /** Mood this one settles back to, -100 to 100. */
  readonly baselineMood: number;
  /** 0 to 1. How likely they are to deal with a mess rather than resent it. */
  readonly tidiness: number;
  /** 0 to 1. How readily a grievance becomes an argument rather than a sigh. */
  readonly temper: number;
  readonly schedule: readonly ScheduleBand[];
}

/**
 * The Boss is up early and loud, the Bill-Payer is regimented, the Freeloader
 * is nocturnal, and the Boss Lady is up before all of them with a clipboard.
 * Schedules that never line up are what make a flat feel shared rather than
 * choreographed.
 */
export const FLATMATES: readonly RoommateDef[] = [
  {
    id: 'boss',
    personality: 'hustler',
    bedObjectId: 'bed-a',
    weights: { sleep: 0.8, eat: 1, wash: 1.1, tidy: 1.2, work: 1.4, fun: 0.7, social: 1.1 },
    baselineMood: 10,
    tidiness: 0.7,
    temper: 0.75,
    schedule: [
      { fromHour: 6, toHour: 7, bias: { wash: 1.8, eat: 1.4, sleep: 0.3 } },
      { fromHour: 7, toHour: 12, bias: { work: 1.8, tidy: 1.2, sleep: 0.2 } },
      { fromHour: 12, toHour: 13, bias: { eat: 1.8, social: 1.3 } },
      { fromHour: 13, toHour: 18, bias: { work: 1.6, tidy: 1.1, sleep: 0.3 } },
      { fromHour: 18, toHour: 22, bias: { social: 1.5, fun: 1.3, eat: 1.3 } },
      // Social is damped with the rest of it: sitting about is what a
      // raccoon does of an evening, not at three in the morning. Without it
      // the Boss sat on the sofa from half eight until dawn and never went
      // to bed, because a sit scores on company and company was awake.
      { fromHour: 22, toHour: 6, bias: { sleep: 1.8, work: 0.4, fun: 0.5, social: 0.5 } },
    ],
  },
  {
    id: 'billpayer',
    personality: 'chill',
    bedObjectId: 'bed-b',
    weights: { sleep: 1, eat: 1.1, wash: 1.3, tidy: 1.4, work: 1.2, fun: 0.9, social: 0.9 },
    baselineMood: 0,
    tidiness: 0.9,
    temper: 0.35,
    schedule: [
      { fromHour: 7, toHour: 8, bias: { wash: 1.8, eat: 1.5, sleep: 0.3 } },
      { fromHour: 8, toHour: 13, bias: { work: 1.5, tidy: 1.4, sleep: 0.2 } },
      { fromHour: 13, toHour: 14, bias: { eat: 1.8 } },
      { fromHour: 14, toHour: 19, bias: { work: 1.4, tidy: 1.3, sleep: 0.3 } },
      { fromHour: 19, toHour: 23, bias: { fun: 1.3, social: 1.2, tidy: 1.2 } },
      { fromHour: 23, toHour: 7, bias: { sleep: 1.8, work: 0.3, fun: 0.5, social: 0.5 } },
    ],
  },
  {
    id: 'freeloader',
    personality: 'nightowl',
    // No bed of their own. The sofa is the arrangement nobody agreed to.
    bedObjectId: 'sofa',
    weights: { sleep: 1.2, eat: 1.4, wash: 0.7, tidy: 0.5, work: 0.5, fun: 1.5, social: 1.2 },
    baselineMood: 20,
    tidiness: 0.25,
    temper: 0.5,
    schedule: [
      { fromHour: 2, toHour: 12, bias: { sleep: 1.9, work: 0.2, tidy: 0.3, social: 0.4 } },
      { fromHour: 12, toHour: 14, bias: { eat: 1.8, wash: 1.3 } },
      { fromHour: 14, toHour: 18, bias: { fun: 1.5, social: 1.2, work: 0.7 } },
      { fromHour: 18, toHour: 21, bias: { eat: 1.5, social: 1.4, fun: 1.3 } },
      { fromHour: 21, toHour: 2, bias: { fun: 1.7, social: 1.3, sleep: 0.5 } },
    ],
  },
  {
    /*
     * The Boss Lady (`docs/design/COMEDY.md` §2). Her own bed, `bed-c`, is in
     * the fourth room of Lane B's bigger Flat 3B plan. Until that room is
     * built the id names nothing, and the sleep goal sends her to whichever
     * bed or sofa is free, as it does anyone whose bed is taken.
     */
    id: 'bosslady',
    personality: 'bossy',
    bedObjectId: 'bed-c',
    weights: { sleep: 0.9, eat: 1, wash: 1.2, tidy: 1.6, work: 1.2, fun: 0.7, social: 1.3 },
    baselineMood: 5,
    tidiness: 0.95,
    temper: 0.8,
    schedule: [
      /*
       * One inspection round at dawn, and after that she organises: she
       * cares more than anyone that the flat is tidy (her weight) and does
       * the least of it, which is the joke. Tidying all day, she kept the
       * held flat spotless and the mess bits never fired.
       */
      { fromHour: 6, toHour: 7, bias: { wash: 1.8, tidy: 1.4, sleep: 0.3 } },
      { fromHour: 7, toHour: 12, bias: { work: 1.5, social: 1.2, tidy: 1.1, sleep: 0.2 } },
      { fromHour: 12, toHour: 13, bias: { eat: 1.8, social: 1.4 } },
      { fromHour: 13, toHour: 18, bias: { work: 1.4, social: 1.2, tidy: 1.1, sleep: 0.3 } },
      { fromHour: 18, toHour: 22, bias: { social: 1.6, eat: 1.3, tidy: 1.1 } },
      { fromHour: 22, toHour: 6, bias: { sleep: 1.8, work: 0.3, fun: 0.5, social: 0.5 } },
    ],
  },
] as const;

/**
 * The flatmates who live in the flat today: those who can be drawn. The Boss
 * Lady moves in the moment World gives her a model (`characters.ts`), with no
 * code to change; until then she is cast in bits only by the comedy engine's
 * own tests and never stands in the flat as an undrawn shape.
 */
export const ROOMMATES: readonly RoommateDef[] = FLATMATES.filter(
  (mate) => CHARACTERS.find((character) => character.id === mate.id)?.model !== null,
);

/** One of the people the player lives with: never the face of a stranger. */
export function isFlatmate(id: string): boolean {
  return FLATMATES.some((mate) => mate.id === id);
}

/** Which verbs satisfy a goal. The AI asks the player's own catalogue. */
export const GOAL_VERBS: Readonly<Record<GoalId, readonly string[]>> = {
  sleep: ['sleep', 'nap'],
  eat: ['cook', 'eat', 'raid', 'brew'],
  wash: ['shower', 'brush', 'toilet', 'change'],
  tidy: ['wash', 'tidy', 'fold', 'dry', 'water'],
  work: ['work'],
  fun: ['watch', 'play', 'read', 'chill', 'lean'],
  social: ['sit', 'chill', 'eat'],
};

/** The need whose emptiness drives each goal. Tidy and work read the house. */
export const GOAL_NEED: Readonly<
  Record<GoalId, 'hunger' | 'energy' | 'hygiene' | 'social' | 'sanity' | null>
> = {
  sleep: 'energy',
  eat: 'hunger',
  wash: 'hygiene',
  tidy: null,
  work: null,
  fun: 'sanity',
  social: 'social',
};

/** How the household AI is paced and how strongly each term pulls. */
export const AI = {
  /**
   * How the household gets on with its day behind the loading door
   * (`packages/sim/src/ai/getOn.ts`): each step's length in seconds, how long
   * a job must still last in sim minutes, and how far ahead they may live
   * before he is let in whatever they are at.
   */
  gettingOn: { stepSeconds: 0.1, leftMinutes: 5, mostMinutes: 40 },
  /** A raccoon re-decides at least this often, in sim minutes. */
  decisionFloorMinutes: 20,
  /** Two bodies using two things are never nearer than this, in metres: a body is 0.3 round. */
  elbowRoomM: 0.55,
  /**
   * Where two bodies do not fit abreast, and how they take turns
   * (`packages/sim/src/ai/passage.ts`). Metres, but for the patience.
   */
  passage: {
    /** A room no wider than this and at least this long is a passage. */
    narrowM: 1.3,
    longM: 3,
    /** He makes way for somebody coming at him from this near. */
    seesM: 3.6,
    /** How far beyond the wall he waits, so his head is out of the way as well. */
    recessM: 0.85,
    /** The other one's way comes no nearer than this to where he waits. */
    clearM: 0.6,
    /** A doorway nearer the other one is used only within this share of the way to him. */
    shareAhead: 0.35,
    /** At a door this near its recess he waits before going in, for anybody this near it. */
    atDoorM: 0.35,
    crossM: 0.95,
    arrivedM: 0.12,
    /** Sim minutes he waits at the most: six seconds. */
    patienceMinutes: 4,
  },
  /** Added per roommate index, so the three never re-decide on the same tick. */
  staggerMinutes: 7,
  /**
   * Pressure the sleep goal carries inside a roommate's own sleeping band,
   * however rested they are. Without it a flat full of well-slept raccoons
   * never goes to bed, which reads as nobody living there.
   */
  bedtimePressure: 0.45,
  /**
   * How much farther, in metres, a roommate will walk rather than sleep in
   * another roommate's bed. The sofa is nobody's private bed. Without it the
   * Boss Lady, whose room is not built yet, took the Bill-Payer's bed every
   * night and he slept through the afternoons instead.
   */
  othersBedMetres: 12,
  /**
   * The longest a roommate sleeps outside their own sleeping hours.
   *
   * A night in bed is 420 minutes and a daytime collapse used the whole
   * block: the Boss ran his energy down by lunchtime, went to bed at
   * twenty past twelve and slept until seven in the evening, which is
   * exactly the "sleeping mostly" the founder watched. In the small hours
   * that length is a night; at noon it is most of a day, so out of hours it
   * is a kip and they are back up.
   */
  daytimeSleepMinutes: 120,
  /** A need past the critical band outranks any errand, by this much. */
  criticalBoost: 2,
  /** Choose among this many top-scoring goals, weighted, not the maximum. */
  topCandidates: 3,
  /**
   * How sharply the weighted choice favours the leader. Scores are raised to
   * this power first: at 1 a raccoon takes the second-best option far too
   * often, and a seven-hour sleep is an expensive coin toss.
   */
  pickSharpness: 3,
  /** Penalty for abandoning the goal already in hand. */
  switchingCost: 0.15,
  /** Mood pulls back towards baseline by this share of the gap, per hour. */
  moodDriftPerHour: 0.35,
  /** A grievance this many days old stops counting. */
  grievanceDecayDays: 3,
  /** At most this many grievances remembered per person, oldest pruned. */
  grievancesPerPerson: 8,
  /** How much one piece of washing up left out pulls on the tidy goal. */
  messPressure: 0.6,
  /** Company has to be this close for sitting down to count as socialising. */
  companyMetres: 4,
  /** How close a raccoon has to be to a mess to notice it, in metres. */
  noticeMetres: 3.2,
  /** Mood lost by the offended party, and warmth lost by the offender. */
  grievanceMoodCost: 8,
  grievanceWarmthCost: 12,
  /** Warmth gained when somebody cleans up after you. */
  favourWarmth: 9,
  /** Walking to a goal is abandoned after this long, in sim minutes. */
  walkTimeoutMinutes: 25,
  /**
   * Getting nowhere for this long on a walk (after the unwedge step has had
   * its go) is a failed plan, in sim minutes. About six real seconds: a
   * wedged roommate used to walk on the spot for the full walk timeout.
   */
  stallGiveUpMinutes: 4,
  /** How many unreachable objects a raccoon remembers at once. */
  blockedObjects: 5,
  /** How long an unreachable object is left alone before it is tried again, in sim minutes. */
  blockedRetryMinutes: 45,
} as const;

/** What a roommate's state reads as in the interface, by goal. */
export const GOAL_LABEL: Readonly<Record<GoalId, string>> = {
  sleep: 'Asleep',
  eat: 'Eating',
  wash: 'Washing',
  tidy: 'Tidying',
  work: 'Working',
  fun: 'Relaxing',
  social: 'Hanging about',
};

export function getRoommate(id: CharacterId): RoommateDef {
  const found = ROOMMATES.find((r) => r.id === id);
  if (!found) throw new Error(`Unknown roommate: ${id}`);
  return found;
}

/**
 * What each roommate says the first time you walk up to him.
 *
 * One line each, in his own voice: the Boss opens with rent, the Bill-Payer
 * with a bill, the Freeloader with your food. Twelve words or fewer, as the
 * in-game copy rule asks.
 */
export const GREETING: Record<string, string> = {
  boss: 'Good, you are up. We need to talk about rent.',
  billpayer: 'Morning. Have you seen what the gas is costing us?',
  freeloader: 'Hey. Is there any food left, or did you eat it?',
  landlord: 'Afternoon. I am here about the arrears.',
  default: 'Alright? Mind the mess.',
};

/**
 * What the player's own raccoon says when he reaches for a hello and the
 * other one has already wandered off.
 *
 * A roommate keeps walking while his button is on screen, so a tap can land
 * a moment after he has left. Saying nothing would read as a dead button.
 */
export const GREET_MISSED = 'Gone already. I will catch him later.';
