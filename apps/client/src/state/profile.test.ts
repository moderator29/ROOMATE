import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_BUILD, PURSE, getShopItem } from '@roomate/content';
import { parseProfile, useProfile } from './profile.ts';

const NOODLES = 'instant-noodles';
const CHAIN = 'gold-chain';

describe('the purse and the shop', () => {
  beforeEach(() => {
    useProfile.getState().reset();
  });

  it('starts a new player with the purse the economy sets', () => {
    expect(useProfile.getState().coinsMinor).toBe(PURSE.start);
  });

  it('buys something affordable and takes the price out of the purse', () => {
    const item = getShopItem(NOODLES);
    expect(item).toBeDefined();
    const price = item?.price ?? 0;
    expect(useProfile.getState().buy(NOODLES)).toBe(true);
    expect(useProfile.getState().coinsMinor).toBe(PURSE.start - price);
    expect(useProfile.getState().owned[NOODLES]).toBe(1);
  });

  it('refuses what the player cannot afford and changes nothing', () => {
    expect(useProfile.getState().buy(CHAIN)).toBe(false);
    expect(useProfile.getState().coinsMinor).toBe(PURSE.start);
    expect(useProfile.getState().owned[CHAIN]).toBeUndefined();
  });

  it('refuses an item that is not in the shop', () => {
    expect(useProfile.getState().buy('a-flat-of-ones-own')).toBe(false);
  });

  it('stacks a second helping of the same food', () => {
    useProfile.getState().buy(NOODLES);
    useProfile.getState().buy(NOODLES);
    expect(useProfile.getState().owned[NOODLES]).toBe(2);
  });

  it('uses one up, and drops the entry when the last one goes', () => {
    useProfile.getState().buy(NOODLES);
    useProfile.getState().buy(NOODLES);
    useProfile.getState().consume(NOODLES);
    expect(useProfile.getState().owned[NOODLES]).toBe(1);
    useProfile.getState().consume(NOODLES);
    expect(useProfile.getState().owned[NOODLES]).toBeUndefined();
  });

  it('ignores using something the player does not have', () => {
    useProfile.getState().consume(NOODLES);
    expect(useProfile.getState().owned[NOODLES]).toBeUndefined();
  });

  it('adds up the lifetime counters the stats screen reads', () => {
    useProfile.getState().addStats({ daysSurvived: 1, choresDone: 3 });
    useProfile.getState().addStats({ daysSurvived: 1, rentPaid: 1 });
    const stats = useProfile.getState().stats;
    expect(stats).toEqual({ daysSurvived: 2, choresDone: 3, rentPaid: 1, snacksStolen: 0 });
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
    owned: { 'instant-noodles': 2 },
    build: { height: 1, girth: 1 },
  };

  it('keeps the whole profile when one field is out of range', () => {
    const profile = parseProfile({ ...GOOD, build: { height: 0.5, girth: 0.5 } });
    expect(profile.name).toBe('Pebble');
    expect(profile.coinsMinor).toBe(54000);
    expect(profile.build).toEqual(DEFAULT_BUILD);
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

  it('fills in a field an older build never wrote', () => {
    const { owned, ...older } = GOOD;
    expect(owned).toBeDefined();
    const profile = parseProfile(older);
    expect(profile.owned).toEqual({});
    expect(profile.name).toBe('Pebble');
  });

  it('falls back completely when the save is not an object at all', () => {
    expect(parseProfile('not a profile').name).toBe('');
    expect(parseProfile(null).coinsMinor).toBe(PURSE.start);
  });
});
