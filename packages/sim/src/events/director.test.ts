import { describe, expect, it } from 'vitest';
import { HOUSE_EVENTS } from '@roomate/content';
import { createRng } from '../core/rng.js';
import { createClock } from '../clock/clock.js';
import { DIRECTOR, createDirector, resolveChoice, rollEvent } from './director.js';

function runWeek(seed: number): string[] {
  let state = createDirector(createRng(seed));
  const fired: string[] = [];
  for (let day = 1; day <= 7; day += 1) {
    for (const hour of [8, 14, 19, 23]) {
      const step = rollEvent(state, createClock(day, hour), 0.6);
      state = step.state;
      if (step.fired) fired.push(`${day}:${step.fired.defId}`);
    }
  }
  return fired;
}

describe('the incident director', () => {
  it('lives the same week twice from the same seed', () => {
    expect(runWeek(2024)).toEqual(runWeek(2024));
  });

  it('lives a different week from a different seed', () => {
    expect(runWeek(2024)).not.toEqual(runWeek(99));
  });

  it('fires something over a week at a high probability', () => {
    expect(runWeek(2024).length).toBeGreaterThan(0);
  });

  it('never fires more than the daily cap', () => {
    let state = createDirector(createRng(7));
    let fired = 0;
    for (let i = 0; i < 20; i += 1) {
      const step = rollEvent(state, createClock(1, 9), 1);
      state = step.state;
      if (step.fired) fired += 1;
    }
    expect(fired).toBe(DIRECTOR.maxPerDay);
  });

  it('resets the daily cap when the day rolls over', () => {
    let state = createDirector(createRng(7));
    for (let i = 0; i < 5; i += 1) state = rollEvent(state, createClock(1, 9), 1).state;
    const nextDay = rollEvent(state, createClock(2, 9), 1);
    expect(nextDay.fired).toBeDefined();
  });

  it('never fires an event outside the phases it is written for', () => {
    const night = HOUSE_EVENTS.filter((def) => def.phases.includes('night'));
    let state = createDirector(createRng(3));
    for (let day = 1; day <= 30; day += 1) {
      const step = rollEvent(state, createClock(day, 2), 1, night);
      state = step.state;
      if (step.fired) {
        const def = night.find((d) => d.id === step.fired?.defId);
        expect(def?.phases).toContain('night');
      }
    }
  });

  it('respects an event cooldown', () => {
    const only = HOUSE_EVENTS.filter((def) => def.id === 'leftovers-gone');
    const first = rollEvent(createDirector(createRng(5)), createClock(3, 19), 1, only);
    expect(first.fired?.defId).toBe('leftovers-gone');
    const sameDay = rollEvent(first.state, createClock(3, 20), 1, only);
    expect(sameDay.fired).toBeUndefined();
  });

  it('never fires at probability zero', () => {
    expect(rollEvent(createDirector(createRng(1)), createClock(1, 9), 0).fired).toBeUndefined();
  });

  it('gives every event at least two choices, each with written copy', () => {
    for (const def of HOUSE_EVENTS) {
      expect(def.choices.length).toBeGreaterThanOrEqual(2);
      for (const choice of def.choices) {
        expect(choice.label.split(' ').length).toBeLessThanOrEqual(12);
        expect(choice.outcome.length).toBeGreaterThan(0);
        if (choice.chance !== undefined) expect(choice.failure).toBeDefined();
      }
    }
  });
});

describe('resolving a choice', () => {
  it('applies a certain choice without touching the rng', () => {
    const def = HOUSE_EVENTS.find((e) => e.id === 'bins-full');
    const choice = def?.choices[0];
    expect(choice).toBeDefined();
    if (!choice) return;
    const rng = createRng(11);
    const outcome = resolveChoice(rng, choice);
    expect(outcome.rng).toEqual(rng);
    expect(outcome.succeeded).toBe(true);
    expect(outcome.cleanlinessDelta).toBeGreaterThan(0);
  });

  it('rolls a chancy choice the same way every time for a seed', () => {
    const def = HOUSE_EVENTS.find((e) => e.id === 'landlord-knock');
    const hide = def?.choices.find((c) => c.id === 'hide');
    expect(hide).toBeDefined();
    if (!hide) return;
    const a = resolveChoice(createRng(42), hide);
    const b = resolveChoice(createRng(42), hide);
    expect(a).toEqual(b);
  });

  it('falls back to the failure copy when the roll goes against you', () => {
    const def = HOUSE_EVENTS.find((e) => e.id === 'landlord-knock');
    const hide = def?.choices.find((c) => c.id === 'hide');
    if (!hide) return;
    let seed = 1;
    let failed = resolveChoice(createRng(seed), hide);
    while (failed.succeeded && seed < 50) {
      seed += 1;
      failed = resolveChoice(createRng(seed), hide);
    }
    expect(failed.succeeded).toBe(false);
    expect(failed.outcome).toBe(hide.failure?.outcome);
  });
});
