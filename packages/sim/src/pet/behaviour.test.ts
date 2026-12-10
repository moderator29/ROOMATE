/**
 * Eligibility and the roll: the two halves of what the cat decides to do.
 */

import { describe, expect, it } from 'vitest';
import { CAT, CAT_POORLY_BEHAVIOUR, catBehaviour } from '@roomate/content';
import { createClock } from '../clock/clock.js';
import { createCat, type CatState, type CatView } from './cat.js';
import { chooseBehaviour, eligibleBehaviours, hourInRange, triggerPasses } from './behaviour.js';

const AT_HOME: CatView = {
  clock: createClock(1, 14),
  occupantsHome: 3,
  sleepersHome: 0,
  larderPortions: 20,
};

describe('an hour range', () => {
  it('reads an ordinary range as written', () => {
    expect(hourInRange(9, 8, 17)).toBe(true);
    expect(hourInRange(17, 8, 17)).toBe(false);
    expect(hourInRange(8, 8, 17)).toBe(true);
  });

  it('wraps past midnight', () => {
    /* Red if the wrap goes: the night yowl's window is 01:00 to 05:00 and
       a flat's night runs through midnight. */
    expect(hourInRange(23, 22, 5)).toBe(true);
    expect(hourInRange(2, 22, 5)).toBe(true);
    expect(hourInRange(12, 22, 5)).toBe(false);
  });
});

describe('a trigger', () => {
  const cat = createCat(1);

  it('passes when it asks for nothing', () => {
    expect(triggerPasses({}, cat, AT_HOME)).toBe(true);
  });

  it('reads the two meters the cat has', () => {
    expect(triggerPasses({ fedBelow: cat.fed }, cat, AT_HOME)).toBe(false);
    expect(triggerPasses({ fedBelow: cat.fed + 1 }, cat, AT_HOME)).toBe(true);
    expect(triggerPasses({ contentAtLeast: cat.content }, cat, AT_HOME)).toBe(true);
    expect(triggerPasses({ contentAtLeast: cat.content + 1 }, cat, AT_HOME)).toBe(false);
  });

  it('reads the flat', () => {
    const empty: CatView = { ...AT_HOME, occupantsHome: 0, sleepersHome: 0 };
    expect(triggerPasses({ someoneHome: true }, cat, AT_HOME)).toBe(true);
    expect(triggerPasses({ someoneHome: true }, cat, empty)).toBe(false);
    expect(triggerPasses({ someoneAsleep: true }, cat, AT_HOME)).toBe(false);
  });

  it('reads the larder, which is what stops a raid in an empty flat', () => {
    const bare: CatView = { ...AT_HOME, larderPortions: 0 };
    expect(triggerPasses({ larderAtLeast: 1 }, cat, AT_HOME)).toBe(true);
    expect(triggerPasses({ larderAtLeast: 1 }, cat, bare)).toBe(false);
  });

  it('reads the tray clock', () => {
    const waited: CatState = { ...cat, sinceTrayMinutes: CAT.tray.everyMinutes };
    expect(triggerPasses({ sinceTrayMinutes: CAT.tray.everyMinutes }, cat, AT_HOME)).toBe(false);
    expect(triggerPasses({ sinceTrayMinutes: CAT.tray.everyMinutes }, waited, AT_HOME)).toBe(true);
  });
});

describe('what the cat can choose from', () => {
  it('never offers the quiet state', () => {
    /* Red if `hiding` ever becomes something the cat picks for itself. */
    const ids = eligibleBehaviours(createCat(1), AT_HOME).map((def) => def.id);
    expect(ids).not.toContain(CAT_POORLY_BEHAVIOUR);
  });

  it('always has something, so there is never a silent fallback', () => {
    /* Red if `sleeping` or `loafing` grows a trigger: the cat would then
       have nothing to do in some corner of the state space. */
    const corners: readonly CatState[] = [
      { ...createCat(1), fed: 0, content: 0 },
      { ...createCat(1), fed: CAT.max, content: CAT.max },
    ];
    const views: readonly CatView[] = [
      AT_HOME,
      { ...AT_HOME, occupantsHome: 0, sleepersHome: 0, larderPortions: 0 },
      { ...AT_HOME, clock: createClock(1, 3), sleepersHome: 2 },
    ];
    for (const cat of corners) {
      for (const view of views) {
        expect(eligibleBehaviours(cat, view).length).toBeGreaterThan(0);
      }
    }
  });

  it('offers the raid only when there is something to raid', () => {
    const hungry: CatState = { ...createCat(1), fed: CAT.raidBelow - 1 };
    const bare: CatView = { ...AT_HOME, larderPortions: 0 };
    expect(eligibleBehaviours(hungry, AT_HOME).map((d) => d.id)).toContain('raiding');
    expect(eligibleBehaviours(hungry, bare).map((d) => d.id)).not.toContain('raiding');
  });
});

describe('the roll', () => {
  it('moves the generator on every choice', () => {
    /* Red if the chosen state stops being carried: a cat that reuses its
       seed makes the same choice for ever. */
    const cat = createCat(42);
    const first = chooseBehaviour(cat, AT_HOME);
    const second = chooseBehaviour({ ...cat, rng: first.rng }, AT_HOME);
    expect(second.rng).not.toEqual(first.rng);
  });

  it('spreads over the weights rather than picking one thing', () => {
    let cat = createCat(5);
    const seen = new Set<string>();
    for (let i = 0; i < 200; i += 1) {
      const picked = chooseBehaviour(cat, AT_HOME);
      seen.add(picked.behaviour.id);
      cat = { ...cat, rng: picked.rng };
    }
    expect(seen.size).toBeGreaterThan(2);
  });

  it('puts a behaviour at one of its own spots', () => {
    let cat: CatState = { ...createCat(6), content: 0 };
    for (let i = 0; i < 60; i += 1) {
      const picked = chooseBehaviour(cat, AT_HOME);
      const spots = picked.behaviour.spots;
      if (spots !== undefined && spots.length > 0) {
        expect(spots).toContain(picked.spot);
      }
      cat = { ...cat, rng: picked.rng };
    }
    expect(catBehaviour('asking').spots).toEqual(['bowl']);
  });
});
