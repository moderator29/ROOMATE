/**
 * Random events in Flat 3B.
 *
 * The founder's rule: every event creates a choice, a consequence and a
 * possible reward. So an event is never only a toast — it is a prompt with
 * numbered options, each with its own effects, and one of them is always a
 * way out that costs something. The director that picks them lives in
 * `packages/sim/src/events`, and it rolls the seeded RNG, never Math.random.
 */

import { coins } from './money.js';
import type { DayPhase } from './clock.js';
import type { NeedKey } from './needs.js';

export interface EventEffects {
  readonly needDeltas?: Partial<Record<NeedKey, number>>;
  readonly moneyDelta?: number;
  readonly cleanlinessDelta?: number;
}

export interface EventChoiceDef {
  readonly id: string;
  /** What the button says. Twelve words or fewer. */
  readonly label: string;
  /** What the player is told once it is done. */
  readonly outcome: string;
  readonly effects: EventEffects;
  /**
   * Odds the choice goes the player's way, 0 to 1. Omitted means certain.
   * The resolver rolls the seeded RNG and falls back to `failure`.
   */
  readonly chance?: number;
  readonly failure?: { readonly outcome: string; readonly effects: EventEffects };
}

export interface HouseEventDef {
  readonly id: string;
  /** Headline on the card. Two or three words. */
  readonly title: string;
  /** The situation, in one line. */
  readonly line: string;
  /** Relative likelihood when several events are eligible. */
  readonly weight: number;
  /** Phases it can fire in. Empty means any. */
  readonly phases: readonly DayPhase[];
  /** Sim days before it can fire again. */
  readonly cooldownDays: number;
  /** At least two, and the player always has a free-ish way out. */
  readonly choices: readonly [EventChoiceDef, EventChoiceDef, ...EventChoiceDef[]];
}

/**
 * Not in the ordinary rotation: the director is only offered this one when a
 * roommate has actually run out of patience about something you left out.
 * An argument is a consequence, so it is never random.
 */
export const FLAT_ARGUMENT: HouseEventDef = {
  id: 'flat-argument',
  title: 'A word about the washing up',
  line: 'Somebody has been counting. Out loud. In the kitchen.',
  weight: 1,
  phases: [],
  cooldownDays: 1,
  choices: [
    {
      id: 'apologise',
      label: 'Say sorry and mean it, mostly.',
      outcome: 'Peace, for now. You have also agreed to do the bins.',
      effects: { needDeltas: { social: 8, sanity: -4 }, cleanlinessDelta: 4 },
    },
    {
      id: 'wash-up-now',
      label: 'Do it right now, in front of them.',
      outcome: 'Dishes done, point made. Your evening is gone.',
      effects: { needDeltas: { energy: -12, social: 6 }, cleanlinessDelta: 12 },
    },
    {
      id: 'deny',
      label: 'Claim the bowl was not yours.',
      outcome: 'They believed it. Nobody is happy, but nobody is washing up.',
      effects: { needDeltas: { social: -10, sanity: -6 } },
      chance: 0.4,
      failure: {
        outcome: 'Your name was on the bowl. In pen.',
        effects: { needDeltas: { social: -16, sanity: -10 }, cleanlinessDelta: -4 },
      },
    },
  ],
};

export const HOUSE_EVENTS: readonly HouseEventDef[] = [
  {
    id: 'landlord-knock',
    title: 'The landlord',
    line: 'Three knocks. He has the clipboard with him.',
    weight: 3,
    phases: ['morning', 'afternoon'],
    cooldownDays: 2,
    choices: [
      {
        id: 'answer',
        label: 'Answer the door, smile hard.',
        outcome: 'He looks around, finds nothing, leaves disappointed.',
        effects: { needDeltas: { sanity: -4, social: 4 } },
      },
      {
        id: 'hide',
        label: 'Hide behind the sofa.',
        outcome: 'He gives up and goes. You keep the afternoon.',
        effects: { needDeltas: { sanity: 6, energy: -2 } },
        chance: 0.6,
        failure: {
          outcome: 'He hears you breathing. It gets awkward.',
          effects: { needDeltas: { sanity: -10 } },
        },
      },
      {
        id: 'pay-early',
        label: 'Pay a week early and look responsible.',
        outcome: 'He writes something good about you. Finally.',
        effects: { moneyDelta: -coins(300), needDeltas: { sanity: 8 } },
      },
    ],
  },
  {
    id: 'leftovers-gone',
    title: 'Your leftovers',
    line: 'Your pasta is gone. The lid is still warm.',
    weight: 4,
    phases: ['afternoon', 'evening', 'night'],
    cooldownDays: 1,
    choices: [
      {
        id: 'confront',
        label: 'Name and shame at full volume.',
        outcome: 'They confess and owe you dinner.',
        effects: { moneyDelta: coins(60), needDeltas: { sanity: -4, social: -6 } },
        chance: 0.55,
        failure: {
          outcome: 'Wrong roommate. Everyone saw.',
          effects: { needDeltas: { sanity: -8, social: -10 } },
        },
      },
      {
        id: 'let-it-go',
        label: 'Let it go. Remember it forever.',
        outcome: 'You say nothing. It sits in your chest.',
        effects: { needDeltas: { sanity: -3, social: 2 } },
      },
      {
        id: 'label-everything',
        label: 'Label every single thing you own.',
        outcome: 'The fridge is now a legal document.',
        effects: { needDeltas: { sanity: 5 }, cleanlinessDelta: 3 },
      },
    ],
  },
  {
    id: 'bins-full',
    title: 'The bins',
    line: 'The bin is a tower now. It leans.',
    weight: 4,
    phases: [],
    cooldownDays: 1,
    choices: [
      {
        id: 'take-out',
        label: 'Take it down. All six flights.',
        outcome: 'Done, and the flat smells like a flat again.',
        effects: { cleanlinessDelta: 16, needDeltas: { energy: -6, hygiene: -4, sanity: 4 } },
      },
      {
        id: 'balance-one-more',
        label: 'Balance one more thing on top.',
        outcome: 'It holds. You are a genius and a coward.',
        effects: { cleanlinessDelta: -6, needDeltas: { sanity: 2 } },
        chance: 0.5,
        failure: {
          outcome: 'It does not hold. It is everywhere.',
          effects: { cleanlinessDelta: -14, needDeltas: { hygiene: -8, sanity: -6 } },
        },
      },
    ],
  },
  {
    id: 'parcel-arrives',
    title: 'A parcel',
    line: 'A parcel arrived. It is not addressed to you.',
    weight: 3,
    phases: ['morning', 'afternoon'],
    cooldownDays: 2,
    choices: [
      {
        id: 'hand-over',
        label: 'Leave it by their door, untouched.',
        outcome: 'They notice. Goodwill is cheap and real.',
        effects: { needDeltas: { social: 8, sanity: 3 } },
      },
      {
        id: 'open-it',
        label: 'Open it. Just a little. To check.',
        outcome: 'Snacks. Nobody can prove anything.',
        effects: { needDeltas: { hunger: 16, sanity: 4, social: -8 } },
        chance: 0.45,
        failure: {
          outcome: 'They walk in mid-unwrap. Silence.',
          effects: { needDeltas: { social: -14, sanity: -8 } },
        },
      },
    ],
  },
  {
    id: 'upstairs-drilling',
    title: 'Upstairs',
    line: 'Upstairs is drilling again. At this hour.',
    weight: 3,
    phases: ['evening', 'night'],
    cooldownDays: 2,
    choices: [
      {
        id: 'knock-back',
        label: 'Knock on the ceiling with a broom.',
        outcome: 'It stops. Briefly. A win is a win.',
        effects: { needDeltas: { sanity: 4, energy: -2 } },
      },
      {
        id: 'headphones',
        label: 'Headphones on, volume up, forget it.',
        outcome: 'You hear nothing, including your roommates.',
        effects: { needDeltas: { sanity: 6, social: -4 } },
      },
      {
        id: 'go-up',
        label: 'Go up there and be reasonable.',
        outcome: 'They apologise. They even mean it.',
        effects: { needDeltas: { social: 6, sanity: 8 } },
        chance: 0.5,
        failure: {
          outcome: 'They drill harder. Out of spite.',
          effects: { needDeltas: { sanity: -12, energy: -4 } },
        },
      },
    ],
  },
  {
    id: 'sofa-coins',
    title: 'Sofa money',
    line: 'Something metal under the sofa cushion.',
    weight: 2,
    phases: [],
    cooldownDays: 3,
    choices: [
      {
        id: 'pocket-it',
        label: 'Pocket it. Finders keepers.',
        outcome: 'Coins. Enough for a proper coffee.',
        effects: { moneyDelta: coins(70), needDeltas: { sanity: 5, social: -2 } },
      },
      {
        id: 'rent-jar',
        label: 'Put it in the rent jar.',
        outcome: 'The jar is fractionally less terrifying.',
        effects: { moneyDelta: coins(70), needDeltas: { social: 6, sanity: 2 } },
      },
    ],
  },
];
