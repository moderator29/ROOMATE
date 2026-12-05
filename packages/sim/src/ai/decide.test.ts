import { describe, expect, it } from 'vitest';
import { FLAT_3B, getRoommate } from '@roomate/content';
import { createRng } from '../core/rng.js';
import { createClock } from '../clock/clock.js';
import { createHousehold } from '../economy/household.js';
import { createNeeds } from '../needs/needs.js';
import { createAgents } from './agents.js';
import { decide, needPressure, scoreGoals, targetFor, type AiWorld } from './decide.js';
import { NO_RESERVATIONS, reserve } from './reservations.js';
import type { Agent } from './types.js';

function house(hour: number, overrides: Partial<AiWorld> = {}): AiWorld {
  return {
    apartment: FLAT_3B,
    clock: createClock(1, hour),
    household: createHousehold(),
    messes: [],
    occupants: [],
    ...overrides,
  };
}

function agentNamed(
  id: 'boss' | 'billpayer' | 'freeloader',
  needs: Partial<Record<string, number>> = {},
): Agent {
  const found = createAgents(FLAT_3B, createRng(1)).agents.find((a) => a.id === id);
  if (!found) throw new Error('missing agent');
  return { ...found, needs: createNeeds(needs) };
}

describe('need pressure', () => {
  it('rises gently above the complaint band and steeply below it', () => {
    expect(needPressure(100)).toBe(0);
    expect(needPressure(60)).toBeLessThan(0.25);
    expect(needPressure(24)).toBeGreaterThan(0.35);
    expect(needPressure(0)).toBe(1);
    expect(needPressure(5)).toBeGreaterThan(needPressure(20));
  });
});

describe('scoring', () => {
  it('sends a starving raccoon to the kitchen whatever the hour', () => {
    const agent = agentNamed('boss', { hunger: 3 });
    const scored = scoreGoals(getRoommate('boss'), agent, house(10), NO_RESERVATIONS);
    expect(scored[0]?.goal).toBe('eat');
  });

  it('gives three personalities in the same state three different leaders', () => {
    const needs = { hunger: 55, energy: 55, hygiene: 55, social: 55, sanity: 55 };
    const leaders = (['boss', 'billpayer', 'freeloader'] as const).map((id) => {
      const scored = scoreGoals(getRoommate(id), agentNamed(id, needs), house(21), NO_RESERVATIONS);
      return scored[0]?.goal;
    });
    expect(new Set(leaders).size).toBeGreaterThan(1);
  });

  it('prefers a raccoon its own bed over a nearer one', () => {
    const agent = agentNamed('billpayer', { energy: 5 });
    const target = targetFor(agent, 'sleep', house(23), NO_RESERVATIONS, 'bed-b');
    expect(target?.objectId).toBe('bed-b');
  });

  it('treats a reserved object as unavailable', () => {
    const agent = agentNamed('billpayer', { energy: 5 });
    const held = reserve(NO_RESERVATIONS, 'bed-b', 'boss');
    const target = targetFor(agent, 'sleep', house(23), held, 'bed-b');
    expect(target?.objectId).not.toBe('bed-b');
  });

  it('is deterministic: the same seed decides the same thing', () => {
    const agent = agentNamed('freeloader', { hunger: 40, sanity: 40, social: 40 });
    const one = decide(getRoommate('freeloader'), agent, house(20), NO_RESERVATIONS, createRng(77));
    const two = decide(getRoommate('freeloader'), agent, house(20), NO_RESERVATIONS, createRng(77));
    expect(one.choice).toEqual(two.choice);
  });

  it('does not always take the maximum, so three raccoons do not do one thing', () => {
    const agent = agentNamed('boss', {
      hunger: 45,
      energy: 45,
      hygiene: 45,
      social: 45,
      sanity: 45,
    });
    const picks = new Set<string>();
    for (let seed = 1; seed <= 40; seed += 1) {
      const chosen = decide(
        getRoommate('boss'),
        agent,
        house(19),
        NO_RESERVATIONS,
        createRng(seed),
      );
      if (chosen.choice) picks.add(chosen.choice.goal);
    }
    expect(picks.size).toBeGreaterThan(1);
  });
});
