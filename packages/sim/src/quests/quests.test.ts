import { describe, expect, it } from 'vitest';
import { FLAT_3B, PLAYABLE_CHARACTERS, QUESTS, ROOMMATES } from '@roomate/content';
import { flatCast } from '../ai/agents.js';
import { createClock } from '../clock/clock.js';
import { createHousehold } from '../economy/household.js';
import type { HouseholdState } from '../interact/interact.js';
import {
  activeQuest,
  createQuestState,
  questProgress,
  questStatus,
  questTarget,
  stepQuests,
  type QuestContext,
} from './quests.js';

function context(overrides: Partial<QuestContext> = {}): QuestContext {
  return {
    household: createHousehold(),
    clock: createClock(1, 9),
    daysFed: 0,
    roommatesMet: 0,
    ...overrides,
  };
}

const rent = QUESTS.find((q) => q.id === 'pay-the-rent');
if (!rent) throw new Error('the rent quest is the one the HUD board shows; it must exist');

describe('quests', () => {
  it('reads progress off house state rather than storing it', () => {
    const poor: HouseholdState = { ...createHousehold(), balance: 200 };
    expect(questProgress(rent, context({ household: poor }))).toBeCloseTo(200 / rent.target, 6);
    const rich: HouseholdState = { ...createHousehold(), balance: rent.target * 2 };
    expect(questProgress(rent, context({ household: rich }))).toBe(1);
  });

  it('completes when the condition is met and pays the reward once', () => {
    const rich: HouseholdState = { ...createHousehold(), balance: rent.target };
    const first = stepQuests(createQuestState(), context({ household: rich }), [rent]);
    expect(first.completed.map((q) => q.id)).toEqual([rent.id]);
    expect(first.household.balance).toBe(rent.target + rent.reward);

    const again = stepQuests(first.state, context({ household: first.household }), [rent]);
    expect(again.completed).toEqual([]);
    expect(again.household.balance).toBe(first.household.balance);
  });

  it('fails once the deadline passes unfinished', () => {
    const late = context({ clock: createClock(rent.dueDay + 1, 9) });
    expect(questStatus(rent, createQuestState(), late)).toBe('failed');
    const step = stepQuests(createQuestState(), late, [rent]);
    expect(step.failed.map((q) => q.id)).toEqual([rent.id]);
    expect(step.household.balance).toBe(createHousehold().balance);
  });

  it('is still open on its due day', () => {
    expect(
      questStatus(rent, createQuestState(), context({ clock: createClock(rent.dueDay, 23) })),
    ).toBe('open');
  });

  it('shows the most urgent open quest on the card', () => {
    const picked = activeQuest(createQuestState(), context());
    const earliest = [...QUESTS].sort((a, b) => a.dueDay - b.dueDay || a.order - b.order)[0];
    expect(picked?.id).toBe(earliest?.id);
  });

  it('moves on to the next quest once one is done', () => {
    const state = { completed: ['meet-the-roommates'], failed: [] };
    expect(activeQuest(state, context())?.id).not.toBe('meet-the-roommates');
  });

  it('scores each kind of condition off the right number', () => {
    const chores = QUESTS.find((q) => q.id === 'pull-your-weight');
    const clean = QUESTS.find((q) => q.id === 'clean-the-flat');
    const fed = QUESTS.find((q) => q.id === 'eat-like-an-adult');
    const met = QUESTS.find((q) => q.id === 'meet-the-roommates');
    if (!chores || !clean || !fed || !met) return;

    const house: HouseholdState = {
      ...createHousehold(),
      choresDone: chores.target,
      cleanliness: 100,
    };
    const ctx = context({ household: house, daysFed: fed.target, roommatesMet: met.target });
    expect(questStatus(chores, createQuestState(), ctx)).toBe('done');
    expect(questStatus(clean, createQuestState(), ctx)).toBe('done');
    expect(questStatus(fed, createQuestState(), ctx)).toBe('done');
    expect(questStatus(met, createQuestState(), ctx)).toBe('done');
  });

  it('writes every quest with a short title, condition and deadline', () => {
    for (const def of QUESTS) {
      expect(def.condition.split(' ').length).toBeLessThanOrEqual(12);
      expect(def.title.length).toBeGreaterThan(0);
      expect(def.dueDay).toBeGreaterThan(0);
      expect(def.reward).toBeGreaterThan(0);
    }
  });
});

describe('a quest cannot ask for roommates the flat has not got', () => {
  const meet = QUESTS.find((q) => q.kind === 'roommates-met');
  if (!meet) throw new Error('no roommates-met quest to test');

  it('keeps the written target when the caller does not say', () => {
    const ctx = context({ roommatesMet: 0 });
    expect(questTarget(meet, ctx)).toBe(meet.target);
  });

  it('asks only for the roommates that exist', () => {
    const ctx = context({ roommatesMet: 0, roommatesTotal: 2 });
    expect(questTarget(meet, ctx)).toBe(2);
  });

  it('completes once every roommate in the flat has been met', () => {
    const ctx = context({ roommatesMet: 2, roommatesTotal: 2 });
    expect(questStatus(meet, createQuestState(), ctx)).toBe('done');
    expect(questProgress(meet, ctx)).toBe(1);
  });

  it('asks for every roommate the flat runs, not a fixed two', () => {
    const ctx = context({ roommatesMet: 2, roommatesTotal: 3 });
    expect(questTarget(meet, ctx)).toBe(3);
    expect(questStatus(meet, createQuestState(), ctx)).not.toBe('done');
  });

  it('targets the cast the flat draws beside a player', () => {
    for (const playerId of [undefined, 'boss', 'nightowl'] as const) {
      const cast = flatCast(FLAT_3B.sleeps, 7, playerId).length;
      expect(questTarget(meet, context({ roommatesTotal: cast }))).toBe(cast);
    }
    /* The written target is the cast a player from outside meets. */
    const outsider = PLAYABLE_CHARACTERS.find((c) => !ROOMMATES.some((mate) => mate.id === c.id));
    if (outsider === undefined) throw new Error('no raccoon from outside the flat to test');
    expect(meet.target).toBe(flatCast(FLAT_3B.sleeps, 7, outsider.id).length);
  });

  it('leaves other quests alone', () => {
    const fed = QUESTS.find((q) => q.kind === 'days-fed');
    if (!fed) throw new Error('no days-fed quest to test');
    const ctx = context({ roommatesMet: 0, roommatesTotal: 1 });
    expect(questTarget(fed, ctx)).toBe(fed.target);
  });
});
