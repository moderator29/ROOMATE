/**
 * What a personality does when somebody walks up to it.
 *
 * `personalities.ts` is four numbers of per-hour need drift: it decides how
 * tired a raccoon gets, and nothing else. `interactions.ts` added a second
 * axis — `GESTURES.byPersonality` colours the small idle motions. Neither
 * touches the thing the founder's directive is about: **two raccoons given
 * the same hello should answer differently, in different words, with
 * different body language, and the bond should move by a different amount.**
 * This file is that axis, and it is tuning, so it lives here.
 *
 * Two tables on purpose, because there are two separate jobs:
 *
 * - `RESPONSES` is the **words and the worth**: what this personality says to
 *   this approach, and what the bond gains from it. One entry per
 *   personality per approach, so the Hustler's "fine, make it quick" and the
 *   Night owl's "go on then" are written by hand rather than generated.
 * - `TONE_BODY` is the **body language**: the mark over the head and the
 *   gesture, by tone. It is shared across personalities because a sharp
 *   answer looks sharp whoever gives it, and because the reaction layer the
 *   experience references ask for (one mark above the head, read at a
 *   glance) must not have sixteen different drawings behind it.
 *
 * The two meet in `respondTo` in `packages/sim/src/ai/respond.ts`, which is
 * also where memory moves the tone: fond memories pull an answer warmer,
 * grievances pull it sharper, and how far each pulls is `prickliness` and
 * `warmUp` below. That is the whole point of the pair of tables — the
 * personality sets where a raccoon starts, and what you have done to it
 * decides where it ends up.
 *
 * House style, as everywhere: twelve words or fewer, no emoji, no country,
 * no currency symbol.
 */

import type { EmoteMark } from '@roomate/shared';
import type { GestureKind } from './interactions.js';
import type { PersonalityId } from './personalities.js';

/**
 * What one raccoon just did to another.
 *
 * Four, because four is enough to prove the axis and each one is a verb the
 * flat already has: you can say hello (`greet.ts`), send a gift
 * (`social/gifts.ts`), wash up somebody else's plate (`AI.favourWarmth`) and
 * annoy somebody (`GrievanceKind`). Nothing here invents a new interaction.
 */
export type ApproachKind = 'greet' | 'gift' | 'favour' | 'prank';

/**
 * How an answer lands. Ordered coldest to warmest: `respondTo` walks this
 * ladder, so the order is load-bearing and `TONE_LADDER` is the only place
 * that may be read for it.
 */
export type ResponseTone = 'sharp' | 'flat' | 'wry' | 'warm' | 'delighted';

export const TONE_LADDER: readonly ResponseTone[] = ['sharp', 'flat', 'wry', 'warm', 'delighted'];

/** The mark and the motion a tone wears, and what it does to what is earned. */
export interface ToneBodyDef {
  /** The mark drawn over the head. Lesson 1 of the experience references. */
  readonly mark: EmoteMark;
  /** The small motion the body makes with it, off `GESTURE_POSES`. */
  readonly gesture: GestureKind;
  /**
   * What this tone does to the warmth, trust and mood an approach is worth.
   * A sharp answer to a gift still counts for something — it is a gift — but
   * it counts for a fraction, and a delighted one counts for more.
   */
  readonly scale: number;
}

export const TONE_BODY: Readonly<Record<ResponseTone, ToneBodyDef>> = {
  sharp: { mark: 'alert', gesture: 'shift', scale: 0.25 },
  flat: { mark: 'question', gesture: 'look', scale: 0.6 },
  wry: { mark: 'question', gesture: 'tail', scale: 0.9 },
  warm: { mark: 'heart', gesture: 'notice', scale: 1.2 },
  delighted: { mark: 'heart', gesture: 'tail', scale: 1.5 },
};

/** One personality's answer to one approach. */
export interface ResponseDef {
  /** Where this personality starts before memory moves it. */
  readonly baseTone: ResponseTone;
  /** Warmth this approach is worth at `scale` 1. Negative costs warmth. */
  readonly warmth: number;
  /** Trust, which moves slowly and only on something consequential. */
  readonly trust: number;
  /** What it does to the responder's own mood. */
  readonly mood: number;
  /** At least three, so nobody hears the same answer twice running. */
  readonly lines: readonly [string, string, string, ...string[]];
}

/**
 * The sixteen answers.
 *
 * Read down a column to hear four different raccoons given the same thing.
 * The Chill one is hard to offend and hard to impress; the Messy one takes
 * everything as a laugh and remembers a favour badly; the Hustler prices
 * every interruption and is genuinely moved by a gift; the Night owl is
 * pleased by company and hates being woken for it.
 */
export const RESPONSES: Readonly<
  Record<PersonalityId, Readonly<Record<ApproachKind, ResponseDef>>>
> = {
  chill: {
    greet: {
      baseTone: 'wry',
      warmth: 3,
      trust: 0,
      mood: 2,
      lines: [
        'Hey. You are blocking the light.',
        'Alright. Sit down, you are fine.',
        'Oh, hello. I had forgotten you lived here.',
      ],
    },
    gift: {
      baseTone: 'warm',
      warmth: 9,
      trust: 2,
      mood: 6,
      lines: [
        'You did not have to. I am glad you did.',
        'Look at that. Put it there.',
        'That is kind. I will not forget it.',
      ],
    },
    favour: {
      baseTone: 'warm',
      warmth: 8,
      trust: 4,
      mood: 4,
      lines: [
        'You washed up. I noticed. I am noting it.',
        'Sink is empty. You are a good one.',
        'That was mine and you did it anyway.',
      ],
    },
    prank: {
      baseTone: 'wry',
      warmth: -3,
      trust: -1,
      mood: -2,
      lines: [
        'Very funny. Still funny. Nearly.',
        'I will allow it. Once.',
        'Right. I am too relaxed to fight you.',
      ],
    },
  },
  messy: {
    greet: {
      baseTone: 'warm',
      warmth: 5,
      trust: 0,
      mood: 4,
      lines: [
        'There you are. Step over that.',
        'Hello! Mind the pile, it is load bearing.',
        'Good, company. Sit anywhere that is not damp.',
      ],
    },
    gift: {
      baseTone: 'delighted',
      warmth: 10,
      trust: 1,
      mood: 9,
      lines: [
        'For me? I will lose this immediately.',
        'Oh that is lovely. Where do I put it.',
        'You are my favourite. Today you are.',
      ],
    },
    favour: {
      baseTone: 'flat',
      warmth: 4,
      trust: 1,
      mood: 2,
      lines: [
        'You moved my things. I had a system.',
        'Cleaned it, did you. It was not finished.',
        'Thanks. I knew where everything was.',
      ],
    },
    prank: {
      baseTone: 'delighted',
      warmth: 2,
      trust: -2,
      mood: 5,
      lines: [
        'That was excellent. I am doing that back.',
        'Ha! Right. War, then.',
        'You are worse than me. Finally.',
      ],
    },
  },
  hustler: {
    greet: {
      baseTone: 'flat',
      warmth: 2,
      trust: 0,
      mood: 0,
      lines: [
        'Make it quick, I am on something.',
        'Hello. Is this about the rent?',
        'Yes? Walk with me, I am busy.',
      ],
    },
    gift: {
      baseTone: 'warm',
      warmth: 12,
      trust: 4,
      mood: 7,
      lines: [
        'Nobody gives me things. Nobody.',
        'That is going straight in my coat.',
        'Right. I owe you one, and I pay.',
      ],
    },
    favour: {
      baseTone: 'warm',
      warmth: 10,
      trust: 6,
      mood: 3,
      lines: [
        'You did my chore. That is an hour back.',
        'Good. That is one thing off me.',
        'You carried that. I will remember it.',
      ],
    },
    prank: {
      baseTone: 'sharp',
      warmth: -8,
      trust: -4,
      mood: -7,
      lines: [
        'I do not have time for this.',
        'That cost me ten minutes. Ten.',
        'Do it again and we are not friends.',
      ],
    },
  },
  nightowl: {
    greet: {
      baseTone: 'warm',
      warmth: 6,
      trust: 1,
      mood: 5,
      lines: [
        'Finally, somebody awake. Stay a bit.',
        'Hello, you. The kettle is still warm.',
        'Good. I was talking to the fridge again.',
      ],
    },
    gift: {
      baseTone: 'warm',
      warmth: 8,
      trust: 2,
      mood: 6,
      lines: [
        'At this hour? You are a saint.',
        'Oh, lovely. I will open it at three.',
        'That is thoughtful. Sit, sit.',
      ],
    },
    favour: {
      baseTone: 'wry',
      warmth: 6,
      trust: 3,
      mood: 3,
      lines: [
        'You tidied. In daylight. Show off.',
        'I was going to do that. Tonight.',
        'Kind of you. I had it under control.',
      ],
    },
    prank: {
      baseTone: 'sharp',
      warmth: -6,
      trust: -2,
      mood: -8,
      lines: [
        'I had just got to sleep. Just.',
        'You woke me for that. For that.',
        'Not now. Honestly, not now.',
      ],
    },
  },
  bossy: {
    greet: {
      baseTone: 'flat',
      warmth: 2,
      trust: 1,
      mood: 1,
      lines: [
        'Good. You are on the rota today.',
        'Hello. Shoes off. That is a rule.',
        'You are late. For what, I will decide.',
      ],
    },
    gift: {
      baseTone: 'warm',
      warmth: 9,
      trust: 3,
      mood: 5,
      lines: [
        'Thoughtful. I will note it in the minutes.',
        'For me? Well. Respect, finally.',
        'This is how a flat should run.',
      ],
    },
    favour: {
      baseTone: 'warm',
      warmth: 12,
      trust: 7,
      mood: 6,
      lines: [
        'You did a chore unasked. Remarkable.',
        'Gold star. On the rota. In ink.',
        'That is leadership. Not mine, but close.',
      ],
    },
    prank: {
      baseTone: 'sharp',
      warmth: -10,
      trust: -6,
      mood: -8,
      lines: [
        'Excuse me. Who appointed you comedian?',
        'Emergency meeting. About you.',
        'That is going in the minutes.',
      ],
    },
  },
};

/** How far memory and tiredness move one personality off its own tone. */
export interface TemperamentDef {
  /**
   * Steps down the ladder per live grievance. A short fuse is a big number;
   * the Chill one barely registers them.
   */
  readonly prickliness: number;
  /** Steps up the ladder per live fond memory. */
  readonly warmUp: number;
}

export const TEMPERAMENT: Readonly<Record<PersonalityId, TemperamentDef>> = {
  chill: { prickliness: 0.3, warmUp: 0.5 },
  messy: { prickliness: 0.5, warmUp: 0.9 },
  hustler: { prickliness: 1.2, warmUp: 0.6 },
  nightowl: { prickliness: 0.8, warmUp: 1 },
  bossy: { prickliness: 1.1, warmUp: 0.7 },
};

/**
 * The rest of the dials, kept out of the system code.
 *
 * `fondness` is the other half of memory. `memory.ts` held grievances only,
 * which meant a flat could hold a week of resentment and not one good
 * evening: everything a player did well was spent the moment it was scored
 * and then forgotten. These are the bounds on remembering it, written to
 * mirror the grievance ones in `AI` so forgiveness and fondness both fade
 * rather than being features somebody has to write.
 */
export const RESPOND = {
  /** Below this much energy an answer drops a step. Nobody is charming tired. */
  tiredBelow: 25,
  tiredSteps: 1,
  /**
   * Warmth already banked pulls an answer up: a raccoon who likes you is
   * pleasanter about everything. In warmth points per step of the ladder.
   */
  warmthPerStep: 45,
  fondness: {
    /** At most this many good memories about any one person, oldest pruned. */
    perPerson: 6,
    /**
     * A good moment fades slower than a grudge (`AI.grievanceDecayDays` is
     * 3). That asymmetry is deliberate and it is the whole tone of the game:
     * the flat forgives faster than it forgets being looked after.
     */
    decayDays: 7,
    /**
     * Which approaches are worth remembering. A hello is not a memory; a
     * gift, a chore somebody else did and a prank that landed well are.
     */
    worthRemembering: ['gift', 'favour', 'prank'] as readonly ApproachKind[],
    /** And only when the answer came back at least this warm. */
    fromTone: 'warm' as ResponseTone,
  },
} as const;

export function getResponse(personality: PersonalityId, approach: ApproachKind): ResponseDef {
  const row = RESPONSES[personality];
  return row[approach];
}
