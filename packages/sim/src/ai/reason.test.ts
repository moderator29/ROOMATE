/**
 * The reason layer, and the thing it would have exposed.
 *
 * The last test in the first block is the one that matters most: if every
 * raccoon's reason read the same, this layer would have put the flatness of
 * a personality on screen rather than fixed it. So it asserts that four
 * personalities given the same goal, the same meters and the same day
 * produce four different sentences.
 */

import { describe, expect, it } from 'vitest';
import { GOAL_IDS, NEEDS, REASON, REASONS, REASON_CAUSES, PERSONALITIES } from '@roomate/content';
import { createNeeds } from '../needs/needs.js';
import { reasonCause, reasonFor } from './reason.js';
import type { Grievance } from './types.js';

const PLATE: Grievance = { aboutId: 'player', kind: 'left-dishes', objectId: 'sink', day: 3 };

function at(over: Parameters<typeof reasonFor>[0]) {
  return reasonFor(over);
}

describe('a motive, not a mechanic', () => {
  it('reads an empty stomach as the only reason there is', () => {
    const reason = at({
      goal: 'eat',
      personality: 'hustler',
      needs: createNeeds({ hunger: NEEDS.criticalBelow - 1 }),
      grievances: [],
      day: 3,
      company: 0,
    });
    expect(reason.cause).toBe('critical');
    expect(reason.line).toBe('Hungry is slow. I cannot afford slow.');
  });

  it('puts a grudge ahead of a middling meter', () => {
    expect(
      reasonCause({
        goal: 'tidy',
        personality: 'chill',
        needs: createNeeds(),
        grievances: [PLATE],
        day: 3,
        company: 0,
        housePressed: true,
      }),
    ).toBe('grudge');
  });

  it('forgets the grudge once it has decayed, and falls back', () => {
    expect(
      reasonCause({
        goal: 'tidy',
        personality: 'chill',
        needs: createNeeds(),
        grievances: [PLATE],
        day: 40,
        company: 0,
      }),
    ).toBe('habit');
  });

  it('explains sitting down by the company rather than by the meter', () => {
    expect(
      reasonCause({
        goal: 'social',
        personality: 'nightowl',
        needs: createNeeds({ social: 90 }),
        grievances: [],
        day: 3,
        company: 2,
      }),
    ).toBe('company');
  });

  it('reads the flat itself for the goals with no meter', () => {
    const pressed = {
      goal: 'tidy',
      personality: 'chill',
      needs: createNeeds(),
      grievances: [],
      day: 3,
      company: 0,
    } as const;
    expect(reasonCause({ ...pressed, housePressed: true })).toBe('low');
    expect(reasonCause(pressed)).toBe('habit');
  });

  it('always has a motive, for every goal and every personality', () => {
    for (const goal of GOAL_IDS) {
      for (const person of PERSONALITIES) {
        const reason = at({
          goal,
          personality: person.id,
          needs: createNeeds(),
          grievances: [],
          day: 3,
          company: 0,
        });
        expect(reason.line.length).toBeGreaterThan(0);
      }
    }
  });

  it('gives four personalities four different sentences for one state', () => {
    const lines = PERSONALITIES.map(
      (person) =>
        at({
          goal: 'eat',
          personality: person.id,
          needs: createNeeds({ hunger: REASON.lowAtOrUnder }),
          grievances: [],
          day: 3,
          company: 0,
        }).line,
    );
    expect(new Set(lines).size).toBe(PERSONALITIES.length);
  });

  it('says the same thing twice: no dice, no clock', () => {
    const state = {
      goal: 'sleep',
      personality: 'messy',
      needs: createNeeds({ energy: 10 }),
      grievances: [],
      day: 3,
      company: 0,
    } as const;
    expect(at(state).line).toBe(at(state).line);
  });
});

describe('the written reasons themselves', () => {
  it('writes a voice for every personality on every phrasing it has', () => {
    for (const goal of GOAL_IDS) {
      for (const cause of REASON_CAUSES) {
        const lines = REASONS[goal][cause];
        if (lines === undefined) continue;
        expect(lines).toHaveLength(PERSONALITIES.length);
        expect(new Set(lines).size).toBe(PERSONALITIES.length);
      }
    }
  });

  it('keeps every line inside the copy rule, with no emoji', () => {
    for (const goal of GOAL_IDS) {
      for (const cause of REASON_CAUSES) {
        for (const line of REASONS[goal][cause] ?? []) {
          expect(line.split(' ').length).toBeLessThanOrEqual(REASON.maxWords);
          expect(line).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
        }
      }
    }
  });

  it('gives every goal a habit line, so nothing can fall through', () => {
    for (const goal of GOAL_IDS) expect(REASONS[goal].habit.length).toBeGreaterThan(0);
  });
});
