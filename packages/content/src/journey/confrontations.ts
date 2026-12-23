/**
 * Confrontations: somebody is standing in front of you, and they want an
 * answer.
 *
 * Two of these are drawn on the founder's board. A roommate, close up, with
 * a slice of pizza and a grievance — "Yo! This pizza was mine!" — and three
 * numbered ways out. The landlord, holding an eviction notice — "You're late
 * on rent again..." — and two. Both have the same shape: a named speaker, one
 * line, and a stack of numbered choices.
 *
 * It is not the event card in `events.ts`. An event is weather: it happens to
 * the flat, it is rolled for, and it is read off a card. A confrontation is a
 * person: it is caused by something you did or failed to do, it is always
 * deliberate, and it is answered to their face. So the two have separate
 * data and separate rules, and only the confrontation may move the landlord's
 * patience or settle what is owed.
 *
 * Money is exact everywhere in here. The lines around it can be funny; the
 * sums may not be, so no choice in this file carries a rounded or a vague
 * amount — the ones that move real money name no figure at all and let
 * `packages/sim/src/journey/confront.ts` work it out from the arrears.
 */

import { ECONOMY } from '../economy.js';
import type { CharacterId } from '../characters.js';
import type { NeedKey } from '../needs.js';

/** What answering costs or earns. Everything optional, nothing implied. */
export interface ConfrontationEffects {
  readonly needDeltas?: Partial<Record<NeedKey, number>>;
  /** Coins in or out of the household jar, in minor units. */
  readonly moneyDelta?: number;
  /**
   * A fee added to what is owed, in minor units — the notice, not the jar.
   *
   * The late fee used to be a `moneyDelta`, which took it out of the jar and
   * happily took the jar below nothing while the line on screen said it had
   * gone on the notice. A household with no coins is the household this
   * happens to, so the two have to agree: it goes on the notice, it is
   * shown there, and it is paid when the notice is settled.
   */
  readonly noticeFeeMinor?: number;
  readonly cleanlinessDelta?: number;
  /** How the landlord's patience moves, in points of a hundred. */
  readonly patienceDelta?: number;
  /** Pay off every rent day still outstanding, at the exact amount owed. */
  readonly settlesArrears?: boolean;
  /** Days of grace granted before the notice is served again. */
  readonly graceDays?: number;
}

/** What a choice needs before it can be taken. */
export type ChoiceRequirement = 'can-settle-arrears';

export interface ConfrontationChoiceDef {
  readonly id: string;
  /** What the button says. Twelve words or fewer, imperative. */
  readonly label: string;
  /** What the player is told once it is done. */
  readonly outcome: string;
  readonly effects: ConfrontationEffects;
  /** Odds it goes the player's way, 0 to 1. Omitted means certain. */
  readonly chance?: number;
  readonly failure?: {
    readonly outcome: string;
    readonly effects: ConfrontationEffects;
  };
  /** Refused until this is true. The reason is written by the sim. */
  readonly requires?: ChoiceRequirement;
  /** Draws the coral key: this one can cost you. */
  readonly risky?: boolean;
}

export interface ConfrontationDef {
  readonly id: string;
  /** Whose face fills the frame. */
  readonly speaker: CharacterId;
  /** Over the line, as on the board: `Landlord`, `Sneaky Roommate`. */
  readonly speakerName: string;
  /** Heard while they wait for the player to be free: theirs across the room, or his thought at the knock. */
  readonly coming: string;
  /** What they say. One line, in their own voice. */
  readonly line: string;
  /** The paper in their hand, when they have one. */
  readonly prop?: 'eviction-notice';
  readonly choices: readonly [
    ConfrontationChoiceDef,
    ConfrontationChoiceDef,
    ...ConfrontationChoiceDef[],
  ];
}

/**
 * A risky answer's small print says how it might go in words, never as a
 * percentage: at or above `good` he might go for it, below `long` it is a
 * long shot, and between them it could go either way.
 */
export const ODDS_HINT = { good: 0.6, long: 0.35 } as const;

/**
 * How long the flat is on screen before the landlord's knock, when you get
 * in with rent outstanding: long enough to see where you are first.
 */
export const DOOR_KNOCK = {
  afterArrivalSeconds: 2,
  /** The wall the flat's front door is in, and how far inside it he stands, in metres. */
  doorWall: 'wall-west',
  standInside: 0.5,
} as const;

/**
 * The landlord, on the doorstep, with the notice.
 *
 * Never rolled for: `packages/sim/src/journey/eviction.ts` serves it when
 * there is rent outstanding, and the amount on the paper is the arrears, to
 * the Coin.
 */
export const EVICTION_NOTICE: ConfrontationDef = {
  id: 'landlord-eviction',
  coming: 'Three knocks. That is a rent knock.',
  speaker: 'landlord',
  speakerName: 'Landlord',
  line: 'Rent is late. This is the paperwork.',
  prop: 'eviction-notice',
  choices: [
    {
      id: 'settle',
      label: 'Pay what you owe, now.',
      outcome: 'Paid in full. He checks the figure twice and goes.',
      effects: { settlesArrears: true, patienceDelta: 30, needDeltas: { sanity: 6 } },
      requires: 'can-settle-arrears',
    },
    {
      id: 'negotiate',
      label: 'Negotiate.',
      outcome: 'Three more days. He wrote the date on his hand.',
      effects: { patienceDelta: 6, graceDays: 3, needDeltas: { sanity: 4, social: 4 } },
      chance: 0.55,
      failure: {
        outcome: 'He has heard it. The late fee goes on the notice.',
        effects: {
          noticeFeeMinor: ECONOMY.lateFee,
          patienceDelta: -12,
          needDeltas: { sanity: -10, social: -6 },
        },
      },
    },
    {
      id: 'hide',
      label: 'Hide. Say nothing. Breathe quietly.',
      outcome: 'He gives up on the door. Nothing is settled.',
      effects: { patienceDelta: -8, needDeltas: { sanity: -4, energy: -4 } },
      chance: 0.45,
      risky: true,
      failure: {
        outcome: 'He saw the tail. The late fee goes on the notice.',
        effects: {
          noticeFeeMinor: ECONOMY.lateFee,
          patienceDelta: -22,
          needDeltas: { sanity: -14 },
        },
      },
    },
  ],
};

/**
 * The roommate, in the kitchen, holding the evidence.
 *
 * The board's own scene. The money on it is small and exact: a slice costs
 * what a slice costs, and giving it back buys nothing but quiet.
 */
export const PIZZA_CONFRONTATION: ConfrontationDef = {
  id: 'roommate-pizza',
  coming: 'Is somebody eating my pizza?',
  speaker: 'freeloader',
  speakerName: 'Sneaky Roommate',
  line: 'Yo! This pizza was mine!',
  choices: [
    {
      id: 'give-it-back',
      label: 'Give it back.',
      outcome: 'Handed over, cold. The kitchen goes quiet again.',
      effects: { needDeltas: { hunger: -10, social: 10, sanity: -2 } },
    },
    {
      id: 'share-it',
      label: 'Share it.',
      outcome: 'Half each, and a truce nobody wrote down.',
      effects: { needDeltas: { hunger: 6, social: 14, sanity: 4 } },
    },
    {
      id: 'ignore-him',
      label: 'Ignore him.',
      outcome: 'You keep the slice. He keeps the grudge.',
      effects: { needDeltas: { hunger: 14, social: -16, sanity: -4 } },
      risky: true,
    },
  ],
};

/**
 * When the roommate comes for his pizza: a player who takes somebody
 * else's food is sometimes caught, never twice in a row of days. Eating
 * your own is never a crime. Rolled on the seeded generator, so the same
 * seed is caught on the same slice.
 */
export const ROOMMATE_CONFRONT = {
  /** The verbs that leave somebody else's slice missing. */
  verbs: ['raid'] as readonly string[],
  /** The chance he notices, per raid. */
  chance: 0.5,
  /** Days that must pass before he can come for another one. */
  minDaysBetween: 2,
} as const;

export const CONFRONTATIONS: readonly ConfrontationDef[] = [EVICTION_NOTICE, PIZZA_CONFRONTATION];

export function confrontation(id: string): ConfrontationDef | undefined {
  return CONFRONTATIONS.find((def) => def.id === id);
}
