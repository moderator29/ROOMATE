/**
 * The save file, abused on purpose.
 *
 * A player's profile and their week live in localStorage, where anything can
 * happen to them: a half-written string when the tab was killed, a value a
 * later build writes, a hand edit, or a browser that refuses storage at all.
 * None of those may be a white screen; the game starts, and the worst case is
 * a fresh raccoon.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { PURSE } from '@roomate/content';
import { levelFor } from '@roomate/sim';
import type * as ProfileModule from './profile.ts';
import type * as RecapModule from './dayRecap.ts';
import type * as HealthModule from './saveHealth.ts';

const PROFILE_KEY = 'roomate.profile.v2';
const DAYS_KEY = 'roomate.days.v1';

/** The smallest localStorage that behaves like one. */
function storage(initial: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    clear: () => {
      map.clear();
    },
    getItem: (key: string) => map.get(key) ?? null,
    key: (index: number) => [...map.keys()][index] ?? null,
    removeItem: (key: string) => {
      map.delete(key);
    },
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

/** Boots the stores fresh against one localStorage. */
async function boot(store: Storage): Promise<{
  profile: typeof ProfileModule;
  recap: typeof RecapModule;
  health: typeof HealthModule;
}> {
  vi.resetModules();
  vi.stubGlobal('window', { localStorage: store });
  const profile = await import('./profile.ts');
  const recap = await import('./dayRecap.ts');
  const health = await import('./saveHealth.ts');
  return { profile, recap, health };
}

/** A storage that is there but will not take anything new. */
function fullStorage(): Storage {
  const real = storage();
  return {
    ...real,
    get length() {
      return real.length;
    },
    getItem: (key: string) => real.getItem(key),
    key: (index: number) => real.key(index),
    removeItem: (key: string) => {
      real.removeItem(key);
    },
    clear: () => {
      real.clear();
    },
    setItem: () => {
      throw new DOMException('quota', 'QuotaExceededError');
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('a profile that cannot be read', () => {
  it('starts a fresh raccoon when the file is half written', async () => {
    const { profile } = await boot(storage({ [PROFILE_KEY]: '{"name":"Maple","coinsMi' }));
    expect(profile.useProfile.getState().created).toBe(false);
    expect(profile.useProfile.getState().coinsMinor).toBe(PURSE.start);
  });

  it('starts a fresh raccoon when the file is not an object', async () => {
    const { profile } = await boot(storage({ [PROFILE_KEY]: '"a string"' }));
    expect(profile.useProfile.getState().name).toBe('');
  });

  it('keeps the rest when one field is nonsense', async () => {
    const saved = JSON.stringify({
      name: 'Maple',
      characterId: 'boss',
      personality: 'chill',
      created: true,
      coinsMinor: 4200,
      xp: 0,
      settings: { masterVolume: 9 },
      stats: { daysSurvived: -4, choresDone: 7, rentPaid: 1, snacksStolen: 0 },
    });
    const { profile } = await boot(storage({ [PROFILE_KEY]: saved }));
    const state = profile.useProfile.getState();
    expect(state.name).toBe('Maple');
    expect(state.coinsMinor).toBe(4200);
    expect(levelFor(state.xp)).toBe(1);
    expect(state.settings.masterVolume).toBe(0.9);
    expect(state.stats.daysSurvived).toBe(0);
    expect(state.stats.choresDone).toBe(7);
  });

  it('survives a file written by a later build', async () => {
    const saved = JSON.stringify({
      version: 9,
      name: 'Maple',
      characterId: 'boss',
      personality: 'chill',
      created: true,
      coinsMinor: 100,
      level: 2,
      xp: 10,
      settings: { masterVolume: 0.5, somethingNew: true },
      stats: { daysSurvived: 1, choresDone: 1, rentPaid: 0, snacksStolen: 0 },
      newFieldNobodyKnows: { deep: [1, 2, 3] },
    });
    const { profile } = await boot(storage({ [PROFILE_KEY]: saved }));
    expect(profile.useProfile.getState().name).toBe('Maple');
    expect(profile.useProfile.getState().settings.masterVolume).toBe(0.5);
  });

  it('plays on when the browser refuses storage', async () => {
    const refusing = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    } as unknown as Storage;
    const { profile } = await boot(refusing);
    expect(profile.useProfile.getState().coinsMinor).toBe(PURSE.start);
    expect(() => {
      profile.useProfile.getState().addCoins(10);
    }).not.toThrow();
  });
});

describe('a week that cannot be read', () => {
  it('loses only the days that are broken', async () => {
    const good = {
      day: 3,
      score: 70,
      grade: 'B',
      line: 'Fine.',
      choresDone: 4,
      cleanliness: 60,
      balanceStart: 100,
      balanceEnd: 200,
      purseEarned: 100,
      rentPaid: false,
      daysUntilRent: 4,
      lowestNeed: 'social',
      lowestNeedValue: 30,
      mates: [],
      ledger: [],
    };
    const { recap } = await boot(
      storage({ [DAYS_KEY]: JSON.stringify([good, { day: 'nope' }, null, { ...good, day: 4 }]) }),
    );
    const history = recap.useDayRecap.getState().history;
    expect(history).toHaveLength(2);
    expect(history.map((d) => d.day)).toEqual([3, 4]);
  });

  it('starts empty when the week is not even a list', async () => {
    const { recap } = await boot(storage({ [DAYS_KEY]: '{"day":1}' }));
    expect(recap.useDayRecap.getState().history).toEqual([]);
  });

  it('starts empty when the week is half written', async () => {
    const { recap } = await boot(storage({ [DAYS_KEY]: '[{"day":3,' }));
    expect(recap.useDayRecap.getState().history).toEqual([]);
  });
});

describe('the player is told when the game cannot remember', () => {
  it('says so when the browser refuses storage', async () => {
    const refusing = storage();
    const blocked: Storage = {
      ...refusing,
      getItem: () => {
        throw new DOMException('denied', 'SecurityError');
      },
    };
    const { health } = await boot(blocked);
    expect([...health.useSaveHealth.getState().issues]).toContain('blocked');
  });

  it('says so when a save exists and cannot be read', async () => {
    const { health } = await boot(storage({ [PROFILE_KEY]: 'not json at all {{{' }));
    expect([...health.useSaveHealth.getState().issues]).toContain('unreadable');
  });

  it('says so when part of the week is dropped', async () => {
    const good = {
      day: 2,
      score: 50,
      grade: 'B',
      line: 'A day',
      choresDone: 1,
      cleanliness: 50,
      balanceStart: 0,
      balanceEnd: 0,
      purseEarned: 0,
      rentPaid: false,
      daysUntilRent: 3,
      lowestNeed: 'social',
      lowestNeedValue: 10,
      mates: [],
      ledger: [],
    };
    const { recap, health } = await boot(
      storage({ [DAYS_KEY]: JSON.stringify([{ day: 1 }, good]) }),
    );
    // The day that survived is kept, and the one that did not is admitted to.
    expect(recap.useDayRecap.getState().history).toHaveLength(1);
    expect([...health.useSaveHealth.getState().issues]).toContain('partial');
  });

  it('says nothing at all when the save is fine', async () => {
    const { health } = await boot(storage());
    expect([...health.useSaveHealth.getState().issues]).toEqual([]);
  });

  it('says so when a write is refused, and keeps the coins for this session', async () => {
    const { profile, health } = await boot(fullStorage());
    const before = profile.useProfile.getState().coinsMinor;
    profile.useProfile.getState().addCoins(PURSE.start);
    expect(profile.useProfile.getState().coinsMinor).toBe(before + PURSE.start);
    expect([...health.useSaveHealth.getState().issues]).toContain('blocked');
  });

  it('tells each problem once, however many times it is reported', async () => {
    const { health } = await boot(storage({ [PROFILE_KEY]: 'broken' }));
    const store = health.useSaveHealth.getState();
    store.report('blocked');
    store.report('blocked');
    expect([...health.useSaveHealth.getState().takeUntold()].sort()).toEqual([
      'blocked',
      'unreadable',
    ]);
    expect(health.useSaveHealth.getState().takeUntold()).toEqual([]);
  });
});
