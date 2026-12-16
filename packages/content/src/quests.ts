/**
 * Quests: the reason to get out of bed in Flat 3B.
 *
 * The HUD board shows one at a time, bottom left: a title and the condition
 * under it. Each has a deadline in sim days, so the quest card can also drive
 * the "Rent Due Soon" alert. The rules that score them live in
 * `packages/sim/src/quests`.
 */

import { coins } from './money.js';
import { FLAT_3B } from './apartment/flat-3b.js';

export type QuestConditionKind =
  'balance-at-least' | 'cleanliness-at-least' | 'chores-done' | 'days-fed' | 'roommates-met';

export interface QuestDef {
  readonly id: string;
  /** Shown as the quest name. Three or four words. */
  readonly title: string;
  /**
   * The condition, as the player reads it. Twelve words or fewer, and
   * **eighteen characters or fewer**, which is the harder limit.
   *
   * The quest is a pill on the HUD, the same height and shape as the action
   * buttons beside it, and a pill shows one line. Twelve words was a rule
   * about reading; this is a rule about fitting.
   *
   * Forty was the number here until 10 December and it was wrong by more
   * than double. The card is not as wide as the 280px it may grow to: it
   * fills the top-left column, which is kept narrow on purpose so the HUD
   * stays out of the middle of the screen (CLAUDE.md §3). Measured in the
   * browser at 780x360, the line has 127px, which is about eighteen
   * characters. Every condition the game shipped was inside forty and over
   * eighteen, so all five were drawn with an ellipsis while this comment
   * and `quests.test.ts` both said they fitted.
   *
   * `quests.test.ts` holds the number, and `tests/e2e/quest-card-fit.spec.ts`
   * measures the real drawn box, which is the one that cannot be fooled.
   */
  readonly condition: string;
  /** The line shown when it is done. */
  readonly done: string;
  /**
   * What a flatmate texts about it while it is open, in their own voice.
   * Never the rule itself: "1,200 by Day 7." is a HUD pill, not a text
   * (Lane F, wave 90). Twelve words or fewer.
   */
  readonly nudge: string;
  readonly kind: QuestConditionKind;
  /** The number the condition compares against. */
  readonly target: number;
  /** Sim day it must be finished by. */
  readonly dueDay: number;
  /** Coins paid into the household jar on completion, in minor units. */
  readonly reward: number;
  /** Shown first when several are open. Lower sorts higher. */
  readonly order: number;
}

/**
 * The quest the offscreen arrows belong to: outside it, an arrow pointing at
 * a roommate is clutter. The id is named here because the interface has to
 * name it, and an id typed into a component is a content id in the wrong
 * package.
 */
export const MEET_QUEST_ID = 'meet-the-roommates';

export const QUESTS: readonly QuestDef[] = [
  {
    id: 'pay-the-rent',
    title: 'Pay the Rent',
    condition: '1,200 by Day 7.',
    done: 'Rent covered. The landlord has nothing on you.',
    nudge: 'The rent jar is looking light. Feed it, please.',
    kind: 'balance-at-least',
    target: coins(1200),
    dueDay: 7,
    reward: coins(250),
    order: 1,
  },
  {
    id: 'clean-the-flat',
    title: 'Clean the Flat',
    condition: 'Above 85 by Day 3.',
    done: 'The flat is clean. Enjoy the four hours it lasts.',
    nudge: 'Can we get this place sparkling? Asking for all of us.',
    kind: 'cleanliness-at-least',
    target: 85,
    dueDay: 3,
    reward: coins(120),
    order: 2,
  },
  {
    id: 'pull-your-weight',
    title: 'Pull Your Weight',
    condition: '4 chores by Day 5.',
    done: 'Four chores. Somebody noticed. Probably.',
    nudge: 'Chores are not a spectator sport. Grab one.',
    kind: 'chores-done',
    target: 4,
    dueDay: 5,
    reward: coins(150),
    order: 3,
  },
  {
    id: 'eat-like-an-adult',
    title: 'Eat Like an Adult',
    condition: '3 days well fed.',
    done: 'Three fed days running. Look at you.',
    nudge: 'Eat a real meal today. Midnight cereal does not count.',
    kind: 'days-fed',
    target: 3,
    dueDay: 6,
    reward: coins(100),
    order: 4,
  },
  {
    id: MEET_QUEST_ID,
    title: 'Meet the Roommates',
    condition: 'Say hello to all.',
    done: 'You know everyone here now. For better or worse.',
    nudge: 'Come and say hello. We only bite on Mondays.',
    kind: 'roommates-met',
    /*
     * Everyone the flat draws beside the player: it sleeps four and the
     * player takes a bed, so three. In play the live cast count replaces
     * this (`questTarget` in the sim), so a flat that runs fewer or more
     * roommates never leaves one unmet or asks for one who is not there.
     */
    target: FLAT_3B.sleeps - 1,
    dueDay: 2,
    reward: coins(80),
    order: 5,
  },
];

export const QUEST_COPY = {
  heading: 'Current Quest',
  failed: 'Missed it. There is always next week.',
  /** The bottom-right alert card on the HUD board. */
  rentAlertTitle: 'Rent Due Soon!',
  rentAlertAction: 'View',
  /** How many sim days ahead the rent alert starts shouting. */
  rentAlertDays: 2,
} as const;
