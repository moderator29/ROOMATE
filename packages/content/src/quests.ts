/**
 * Quests: the reason to get out of bed in Flat 3B.
 *
 * The HUD board shows one at a time, bottom left: a title and the condition
 * under it. Each has a deadline in sim days, so the quest card can also drive
 * the "Rent Due Soon" alert. The rules that score them live in
 * `packages/sim/src/quests`.
 */

import { coins } from './money.js';

export type QuestConditionKind =
  'balance-at-least' | 'cleanliness-at-least' | 'chores-done' | 'days-fed' | 'roommates-met';

export interface QuestDef {
  readonly id: string;
  /** Shown as the quest name. Three or four words. */
  readonly title: string;
  /**
   * The condition, as the player reads it. Twelve words or fewer, and
   * **forty characters or fewer**, which is the harder limit.
   *
   * The quest is a pill on the HUD now, the same height and shape as the
   * action buttons beside it, and a pill shows one line. Twelve words was
   * a rule about reading; this is a rule about fitting. "Say hello to the
   * other two. Both are home." was nine words and forty-two characters,
   * and it arrived on the phone as "Say hello to the other t...".
   *
   * `quests.test.ts` holds the number so the next line somebody writes is
   * caught here rather than in a screenshot.
   */
  readonly condition: string;
  /** The line shown when it is done. */
  readonly done: string;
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
    condition: 'Have 1,200 Coins in the jar by Day 7.',
    done: 'Rent covered. The landlord has nothing on you.',
    kind: 'balance-at-least',
    target: coins(1200),
    dueDay: 7,
    reward: coins(250),
    order: 1,
  },
  {
    id: 'clean-the-flat',
    title: 'Clean the Flat',
    condition: 'Get the flat above 85 clean by Day 3.',
    done: 'The flat is clean. Enjoy the four hours it lasts.',
    kind: 'cleanliness-at-least',
    target: 85,
    dueDay: 3,
    reward: coins(120),
    order: 2,
  },
  {
    id: 'pull-your-weight',
    title: 'Pull Your Weight',
    condition: 'Finish four chores by Day 5.',
    done: 'Four chores. Somebody noticed. Probably.',
    kind: 'chores-done',
    target: 4,
    dueDay: 5,
    reward: coins(150),
    order: 3,
  },
  {
    id: 'eat-like-an-adult',
    title: 'Eat Like an Adult',
    condition: 'Finish three days without going hungry.',
    done: 'Three fed days running. Look at you.',
    kind: 'days-fed',
    target: 3,
    dueDay: 6,
    reward: coins(100),
    order: 4,
  },
  {
    id: MEET_QUEST_ID,
    title: 'Meet the Roomates',
    condition: 'Say hello to both of them.',
    done: 'You know everyone here now. For better or worse.',
    kind: 'roommates-met',
    /*
     * Two, not three. The player takes one of the flat's slots, so two
     * roommates are drawn in the room with him, and a target of three left
     * the quest at two thirds for a player who had met everybody there was
     * to meet.
     */
    target: 2,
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
