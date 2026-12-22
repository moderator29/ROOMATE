/** Which life this is: a new raccoon has a mark, and one from before lives were counted has none. */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as ProfileModule from './profile.ts';
import type * as ThisLifeModule from './thisLife.ts';

const KEY = 'roomate.thislife.v1';
const MARK = /^[a-f0-9]{16}$/;
const saved = new Map<string, string>();

/** A page load: the profile first, as the game does, then the mark it was given. */
async function load(): Promise<typeof ThisLifeModule & { profile: typeof ProfileModule }> {
  vi.resetModules();
  const profile = await import('./profile.ts');
  return { ...(await import('./thisLife.ts')), profile };
}

beforeEach(() => {
  saved.clear();
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
      removeItem: (key: string) => saved.delete(key),
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the mark of a life', () => {
  it('is made on a first visit, before the profile is written, and kept', async () => {
    const first = await load();
    const mark = first.lifeMark();
    expect(mark).toMatch(MARK);
    first.profile.useProfile.getState().addXp(10);
    expect((await load()).lifeMark()).toBe(mark);
  });

  it('is not given to a raccoon who was here before: they are the purse’s first life', async () => {
    saved.set('roomate.profile.v2', '{}');
    expect((await load()).lifeMark()).toBeNull();
    expect(saved.has(KEY)).toBe(false);
  });

  it('is a new one each time he starts over', async () => {
    saved.set('roomate.profile.v2', '{}');
    const { useThisLife, lifeMark } = await load();
    useThisLife.getState().startOver();
    const second = lifeMark();
    useThisLife.getState().startOver();
    expect(second).toMatch(MARK);
    expect(lifeMark()).not.toBe(second);
    expect((await load()).lifeMark()).toBe(lifeMark());
  });

  it('a browser that keeps nothing still has one', async () => {
    const refuse = (): never => {
      throw new Error('blocked');
    };
    vi.stubGlobal('window', { localStorage: { getItem: refuse, setItem: refuse } });
    expect((await load()).lifeMark()).toMatch(MARK);
  });
});
