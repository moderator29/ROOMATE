import { beforeEach, describe, expect, it } from 'vitest';
import { PURSE, clampBuild } from '@roomate/content';
import { parseProfile, useProfile } from './profile.ts';

describe('the purse and the shop', () => {
  beforeEach(() => {
    useProfile.getState().reset();
  });

  it('starts a new player with the purse the economy sets', () => {
    expect(useProfile.getState().coinsMinor).toBe(PURSE.start);
  });

  /*
   * Buying, using, wearing and selling moved to `state/things.ts`, which
   * holds the line-based inventory and calls the one purchase path in
   * `packages/sim`. Those rules are tested in `things.test.ts`; what is left
   * here is what the profile still owns: the purse, the counters and the
   * save file.
   */
  it('adds up the lifetime counters the stats screen reads', () => {
    useProfile.getState().addStats({ daysSurvived: 1, choresDone: 3 });
    useProfile.getState().addStats({ daysSurvived: 1, rentPaid: 1, coinsEarnedMinor: 4500 });
    useProfile.getState().addStats({ coinsEarnedMinor: 500 });
    const stats = useProfile.getState().stats;
    expect(stats).toEqual({
      daysSurvived: 2,
      choresDone: 3,
      rentPaid: 1,
      snacksStolen: 0,
      coinsEarnedMinor: 5000,
    });
  });

  it('never lets the purse go negative', () => {
    useProfile.getState().addCoins(-PURSE.start * 10);
    expect(useProfile.getState().coinsMinor).toBe(0);
  });
});

describe('reading an older or damaged save', () => {
  const GOOD = {
    name: 'Pebble',
    characterId: 'boss',
    personality: 'messy',
    created: true,
    coinsMinor: 54000,
    level: 3,
    xp: 2400,
    settings: {
      masterVolume: 0.9,
      soundVolume: 0.8,
      musicVolume: 0.5,
      muted: false,
      quality: 'auto',
      reducedMotion: false,
      haptics: true,
      textSize: 'regular',
      highContrast: false,
    },
    stats: { daysSurvived: 3, choresDone: 9, rentPaid: 1, snacksStolen: 4 },
    welcome: { done: [], skipped: true },
    build: { height: 1, girth: 1 },
  };

  it('counts the nights of an old save from the largest it holds, never fewer than it showed', () => {
    const nights = (over: object): number => parseProfile({ ...GOOD, ...over }).nights.count;
    expect(nights({ streak: { days: 2, best: 6, lastDay: 40 } })).toBe(6);
    expect(nights({ streak: { days: 5, best: 5, lastDay: 40 } })).toBe(5);
    /* More days recorded than any run remembers. */
    expect(
      nights({
        streak: { days: 1, best: 4, lastDay: 9 },
        stats: { ...GOOD.stats, daysSurvived: 31 },
      }),
    ).toBe(31);
    expect(nights({})).toBe(3);
    expect(nights({ streak: 'nonsense' })).toBe(3);
    /* Once it is a count it is left alone, and the rest of the save with it. */
    const now = parseProfile({ ...GOOD, nights: { count: 12, lastDay: 3 } });
    expect(now.nights).toEqual({ count: 12, lastDay: 3 });
    expect(now.name).toBe('Pebble');
  });

  it('keeps the whole profile when one field is out of range', () => {
    const profile = parseProfile({ ...GOOD, build: { height: 0.5, girth: 0.5 } });
    expect(profile.name).toBe('Pebble');
    expect(profile.coinsMinor).toBe(54000);
    /* Clamped, not reset: a Tall from before 14 December stays the tallest there is. */
    expect(profile.build).toEqual(clampBuild({ height: 0.5, girth: 0.5 }));
  });

  it('keeps the player when a setting is nonsense', () => {
    const profile = parseProfile({
      ...GOOD,
      settings: { ...GOOD.settings, quality: 'ultra', textSize: 42 },
    });
    expect(profile.name).toBe('Pebble');
    expect(profile.settings.quality).toBe('auto');
    expect(profile.settings.textSize).toBe('regular');
    expect(profile.settings.soundVolume).toBe(0.8);
  });

  it('keeps the player when a stat has been edited by hand', () => {
    const profile = parseProfile({ ...GOOD, stats: { ...GOOD.stats, choresDone: -4 } });
    expect(profile.stats.choresDone).toBe(0);
    expect(profile.stats.daysSurvived).toBe(3);
  });

  it('gives a player from before the stick had settings one that follows his thumb', () => {
    expect(GOOD.settings).not.toHaveProperty('stickMode');
    expect(parseProfile(GOOD).settings).toMatchObject({
      stickMode: 'move',
      stickSize: 'medium',
      stickLook: 'clear',
      stickFeel: 'even',
    });
    const odd = { ...GOOD, settings: { ...GOOD.settings, stickMode: 'sideways' } };
    expect(parseProfile(odd).settings.stickMode).toBe('move');
  });

  it('fills in a field an older build never wrote', () => {
    const { welcome, ...older } = GOOD;
    expect(welcome).toBeDefined();
    const profile = parseProfile(older);
    expect(profile.welcome).toEqual({ done: [], skipped: false });
    expect(profile.name).toBe('Pebble');
  });

  it('falls back completely when the save is not an object at all', () => {
    expect(parseProfile('not a profile').name).toBe('');
    expect(parseProfile(null).coinsMinor).toBe(PURSE.start);
  });
});
