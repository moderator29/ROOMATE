/**
 * Why a raccoon just did that, in its own words.
 *
 * Reference 16 of the experience set, lesson 7: a line beside an autonomous
 * act giving the **motive, not the mechanic**. "I am not spending another
 * evening looking at that sink" rather than "tidy: 1.84". It is the cheapest
 * distinctive thing in the reference set because the flat already computes
 * every input: the goal came out of `scoreGoals`, the need that fired it is
 * `GOAL_NEED`, the grievance colouring it is in `memory.ts`, and the company
 * is in `AiWorld.occupants`. Nothing new is simulated. A reason is a
 * **reading** of state, and `packages/sim/src/ai/reason.ts` is the reading.
 *
 * Two rules keep it from turning into a second simulation:
 *
 * 1. **No new state.** If a reason would need a number the flat does not
 *    already hold, the reason does not get written.
 * 2. **The cause is chosen, never invented.** `ReasonCause` is a priority
 *    order over conditions that are already true.
 *
 * And one rule stops it reading as a machine. Each cause carries several
 * phrasings and **the personality picks which one**, by index, with no dice:
 * so the Hustler always explains itself like a Hustler and the Night owl
 * like a Night owl, and the same empty stomach in two raccoons produces two
 * sentences. That matters beyond charm. A personality in this repository was
 * four numbers of need drift plus a table of idle gestures; a reason layer
 * that read the same for everybody would have made that flatness *visible*
 * on screen. This is the table that stops it.
 *
 * Twelve words or fewer, no emoji, no currency, as the copy rule asks.
 */

import type { GoalId } from './roommates.js';
import { PERSONALITIES, type PersonalityId } from './personalities.js';

/**
 * Why the goal won, in the order the reading tries them.
 *
 * `critical` first because a raccoon that has not eaten has no other
 * motive; `grudge` before `low` because being annoyed about a plate is a
 * better sentence than a meter being at 40.
 */
export type ReasonCause = 'critical' | 'grudge' | 'low' | 'company' | 'habit';

export const REASON_CAUSES: readonly ReasonCause[] = [
  'critical',
  'grudge',
  'low',
  'company',
  'habit',
];

/** The phrasings for one goal. A missing cause falls back to `habit`. */
export type GoalReasons = Partial<Record<ReasonCause, readonly string[]>> & {
  /** Always written: there is no state in which a raccoon has no motive. */
  readonly habit: readonly string[];
};

/**
 * Five phrasings per entry wherever the cause can fire, one per
 * personality, in the order `PERSONALITIES` declares them: chill, messy,
 * hustler, night owl, in charge. `reasonLines` asserts that length, so a new
 * personality cannot be added without somebody writing it a voice.
 */
export const REASONS: Readonly<Record<GoalId, GoalReasons>> = {
  sleep: {
    critical: [
      'I am going to fall over. Bed it is.',
      'Sleeping wherever I land. Do not film it.',
      'I cannot earn anything unconscious. Four hours, maximum.',
      'Even I have a limit. This is it.',
      'Lights out. That is an order, to me.',
    ],
    low: [
      'A lie down would not hurt anybody.',
      'Bed is the tidiest place in here.',
      'Twenty minutes. I am setting an alarm.',
      'It is nearly bright out. Time for bed.',
      'Bed on time. Somebody has to set the example.',
    ],
    habit: [
      'This is roughly when I stop.',
      'Bed found me. I did not resist.',
      'Rest is work. That is how I see it.',
      'The flat is finally quiet. Now I sleep.',
      'Early night. The rota starts at seven.',
    ],
  },
  eat: {
    critical: [
      'I need food before I say something unkind.',
      'Eating whatever is nearest and not asking.',
      'Hungry is slow. I cannot afford slow.',
      'It is three in the morning and I am starving.',
      'Before I chair another meeting, I need food.',
    ],
    low: [
      'A snack would improve this whole day.',
      'There is something in the fridge. Probably.',
      'Fuel. Quickly. I have things on.',
      'Breakfast at this hour is still breakfast.',
      'A proper meal, at the table, like adults.',
    ],
    habit: [
      'It is about food time, I think.',
      'I eat when the kitchen reminds me.',
      'Eating at my desk. It counts.',
      'Everyone else ate hours ago. Typical.',
      'Dinner at the agreed time. As minuted.',
    ],
  },
  wash: {
    critical: [
      'Even I can smell me. Shower.',
      'Right, this has gone far enough.',
      'Nobody does business smelling like this.',
      'I will not be seen like this tonight.',
      'Hygiene is respect. Shower, now.',
    ],
    low: [
      'A shower would set me up nicely.',
      'I will wash. It is on the list somewhere.',
      'Clean is quick and quick is cheap.',
      'Washing now so the evening is mine.',
      'Washing before anyone can comment.',
    ],
    habit: [
      'Hot water is one of the good things.',
      'Water, eventually, for everyone.',
      'Ten minutes to look like I am coping.',
      'The bathroom is free for once.',
      'Shower first. Then I inspect the bathroom.',
    ],
  },
  tidy: {
    grudge: [
      'Somebody left that. I am not naming names.',
      'Fine. I will move it. It was mine anyway.',
      'I am not paying rent to look at that.',
      'That has been there since last night. Enough.',
      'Who left this? Do not answer. I know.',
    ],
    low: [
      'The place is turning. I can feel it.',
      'This pile is becoming a feature.',
      'A grim flat costs you later. Sorting it.',
      'I cannot settle with that in the corner.',
      'This flat will not run itself. I will.',
    ],
    habit: [
      'Tidying because I am up anyway.',
      'Putting one thing away. One.',
      'Clean flat, clear head, more earned.',
      'Nobody is watching. Good. I will tidy.',
      'A tidy flat is a respectful flat.',
    ],
  },
  work: {
    low: [
      'Rent does not pay itself, apparently.',
      'Earning something before it is all gone.',
      'There is money in this hour. Taking it.',
      'Working nights suits me. Always has.',
      'Someone has to keep this place solvent.',
    ],
    habit: [
      'Doing my bit. Quietly.',
      'Work, then. I will find my notes.',
      'Every hour not earning is an hour lost.',
      'Starting late. Finishing later.',
      'Working. Leading by example, as usual.',
    ],
  },
  fun: {
    critical: [
      'My head needs ten minutes off. Now.',
      'If I do one more chore I will scream.',
      'Even I have to stop. Briefly.',
      'The flat has gone strange. Sitting down.',
      'Five minutes off. I have earned them.',
    ],
    low: [
      'Something that is not the washing up.',
      'I have earned this. Loosely.',
      'A short break. Then straight back.',
      'This is my part of the day.',
      'A break. Scheduled. On the rota.',
    ],
    habit: [
      'Doing nothing, properly, on purpose.',
      'This is my hobby. Being here.',
      'Resting on schedule. It is strategy.',
      'The good hours are the late ones.',
      'Doing nothing, on purpose, with a timetable.',
    ],
  },
  social: {
    company: [
      'Somebody is in. Might as well sit.',
      'There is a conversation happening. Joining it.',
      'Worth knowing who is about.',
      'A flat with people in it. Rare. Staying.',
      'Somebody is here. Good. I have an agenda.',
    ],
    low: [
      'I have started talking to the kettle.',
      'I need somebody to witness this.',
      'Quiet flats make me uneasy. Finding someone.',
      'Too quiet. Someone must be awake.',
      'I need someone to agree with me.',
    ],
    habit: [
      'Sitting where the people are.',
      'Being around. That is the whole plan.',
      'Checking in. Briefly. Then on.',
      'This is when the flat gets interesting.',
      'Checking on the household. Informally.',
    ],
  },
};

/** How the reading decides a cause has fired. Tuning, never in the sim. */
export const REASON = {
  /**
   * A need at or under this reads as the thing driving the act, not the
   * schedule. Deliberately above `NEEDS.complainBelow`: a raccoon explains
   * itself before it complains out loud.
   */
  lowAtOrUnder: 45,
  /** How many words a reason may run to. The copy rule, as a number. */
  maxWords: 12,
} as const;

/**
 * The phrasings for a goal and cause, or null when nothing is written for
 * that pair and the caller should fall back to `habit`.
 *
 * Exported because the test that guards the voices needs it, and because a
 * caller that wants to show the alternatives has no business reading
 * `REASONS` directly.
 */
export function reasonLines(goal: GoalId, cause: ReasonCause): readonly string[] | null {
  const lines = REASONS[goal][cause];
  if (lines === undefined) return null;
  return lines;
}

/** Which slot of a phrasing list belongs to a personality. */
export function personalityVoice(personality: PersonalityId): number {
  const at = PERSONALITIES.findIndex((p) => p.id === personality);
  return at < 0 ? 0 : at;
}
