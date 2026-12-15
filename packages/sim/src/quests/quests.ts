/**
 * Quests: a title, a condition, a deadline and a reward.
 *
 * Progress is scored from house state rather than stored, so a quest cannot
 * drift out of step with the flat it is about. The only thing that is carried
 * is which quests are already claimed or missed.
 */

import { QUESTS, type QuestDef } from '@roomate/content';
import type { HouseholdState } from '../interact/interact.js';
import type { SimClock } from '../clock/clock.js';

export type QuestStatus = 'open' | 'done' | 'failed';

/** What a quest needs to know about the house to score itself. */
export interface QuestContext {
  readonly household: HouseholdState;
  readonly clock: SimClock;
  /** Days finished without hunger dropping into the complaint band. */
  readonly daysFed: number;
  /** Roommates this player has greeted. */
  readonly roommatesMet: number;
  /**
   * How many roommates the flat is actually running, when the caller knows.
   *
   * The opening quest asks the player to meet everyone, and who is in the
   * flat depends on the cast drawn for it (`flatCast`): one roommate makes
   * way when the flat is full. Given, this is the target, so the quest is
   * done exactly when every roommate there has been met. Left out, the
   * quest's own target stands, which is what a test or a spectator wants.
   */
  readonly roommatesTotal?: number;
}

export interface QuestState {
  /** Quest ids already paid out. */
  readonly completed: readonly string[];
  /** Quest ids whose deadline passed unfinished. */
  readonly failed: readonly string[];
}

export function createQuestState(): QuestState {
  return { completed: [], failed: [] };
}

/**
 * What this quest is actually asking for.
 *
 * Only `roommates-met` differs from the number written in the content: it
 * asks for every roommate the flat is actually running, no more and no fewer.
 */
export function questTarget(def: QuestDef, context: QuestContext): number {
  if (def.kind !== 'roommates-met') return def.target;
  const total = context.roommatesTotal;
  return total === undefined ? def.target : total;
}

/** How far along a quest is, 0 to 1. */
export function questProgress(def: QuestDef, context: QuestContext): number {
  const target = questTarget(def, context);
  if (target <= 0) return 1;
  return Math.min(1, Math.max(0, questValue(def, context) / target));
}

/** The number the quest's condition compares against its target. */
export function questValue(def: QuestDef, context: QuestContext): number {
  switch (def.kind) {
    case 'balance-at-least':
      return context.household.balance;
    case 'cleanliness-at-least':
      return context.household.cleanliness;
    case 'chores-done':
      return context.household.choresDone;
    case 'days-fed':
      return context.daysFed;
    case 'roommates-met':
      return context.roommatesMet;
  }
}

export function questStatus(def: QuestDef, state: QuestState, context: QuestContext): QuestStatus {
  if (state.completed.includes(def.id)) return 'done';
  if (state.failed.includes(def.id)) return 'failed';
  if (questValue(def, context) >= questTarget(def, context)) return 'done';
  if (context.clock.day > def.dueDay) return 'failed';
  return 'open';
}

/** The quest the HUD card shows: the most urgent one still open. */
export function activeQuest(
  state: QuestState,
  context: QuestContext,
  defs: readonly QuestDef[] = QUESTS,
): QuestDef | undefined {
  const open = defs.filter((def) => questStatus(def, state, context) === 'open');
  return [...open].sort((a, b) => a.dueDay - b.dueDay || a.order - b.order)[0];
}

export interface QuestStep {
  readonly state: QuestState;
  readonly household: HouseholdState;
  /** Quests that finished or failed on this step, for the toast and the sound. */
  readonly completed: readonly QuestDef[];
  readonly failed: readonly QuestDef[];
}

/**
 * Scores every quest, pays the rewards for the ones that just finished and
 * closes the ones whose deadline has passed. Calling it twice in a row pays
 * nothing the second time.
 */
export function stepQuests(
  state: QuestState,
  context: QuestContext,
  defs: readonly QuestDef[] = QUESTS,
): QuestStep {
  const completed: QuestDef[] = [];
  const failed: QuestDef[] = [];
  let household = context.household;

  for (const def of defs) {
    if (state.completed.includes(def.id) || state.failed.includes(def.id)) continue;
    const status = questStatus(def, state, context);
    if (status === 'done') {
      completed.push(def);
      household = { ...household, balance: household.balance + def.reward };
    } else if (status === 'failed') {
      failed.push(def);
    }
  }

  return {
    state: {
      completed: [...state.completed, ...completed.map((d) => d.id)],
      failed: [...state.failed, ...failed.map((d) => d.id)],
    },
    household,
    completed,
    failed,
  };
}
