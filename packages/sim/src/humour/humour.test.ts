import { describe, expect, it } from 'vitest';
import { HUMOUR_LINES, HUMOUR_TUNING } from '@roomate/content';
import { createRng, type RngState } from '../core/rng.js';
import { linesFor, pickHumour, type HumourMemory } from './humour.js';

/** Speak every time, so a test is about choosing rather than about silence. */
function spoken(
  seed: number,
  history: readonly HumourMemory[] = [],
  nowMinute = 0,
  context = { occasion: 'fridge-empty' as const },
): ReturnType<typeof pickHumour> {
  let rng: RngState = createRng(seed);
  for (let tries = 0; tries < 400; tries += 1) {
    const got = pickHumour(rng, context, history, nowMinute);
    if (got.line !== undefined) return got;
    rng = got.rng;
  }
  throw new Error('never spoke in four hundred tries');
}

describe('choosing what the game says', () => {
  it('says the same thing from the same seed, so two clients agree', () => {
    const a = pickHumour(createRng(7), { occasion: 'broke' });
    const b = pickHumour(createRng(7), { occasion: 'broke' });
    expect(a.line?.id).toBe(b.line?.id);
    expect(a.rng).toEqual(b.rng);
  });

  it('stays quiet most of the time, because comedy needs contrast', () => {
    let rng: RngState = createRng(11);
    let quiet = 0;
    const runs = 600;
    for (let i = 0; i < runs; i += 1) {
      const got = pickHumour(rng, { occasion: 'chore-dodged' });
      if (got.line === undefined) quiet += 1;
      rng = got.rng;
    }
    /* Around `silence`, with slack for a seeded run of six hundred. */
    expect(quiet / runs).toBeGreaterThan(HUMOUR_TUNING.silence - 0.08);
    expect(quiet / runs).toBeLessThan(HUMOUR_TUNING.silence + 0.08);
  });

  it('never repeats the last thing said, which is what a player notices', () => {
    const history: HumourMemory[] = [{ id: 'fridge.1', atMinute: 0 }];
    for (let seed = 1; seed <= 40; seed += 1) {
      /* Far past the cooldown, so only the no-repeat rule can be at work. */
      const got = spoken(seed, history, HUMOUR_TUNING.cooldownMinutes * 10);
      expect(got.line?.id).not.toBe('fridge.1');
    }
  });

  it('will not say a line again inside its cooldown', () => {
    const history: HumourMemory[] = [
      { id: 'fridge.2', atMinute: 100 },
      { id: 'fridge.3', atMinute: 100 },
    ];
    const now = 100 + HUMOUR_TUNING.cooldownMinutes - 1;
    for (let seed = 1; seed <= 40; seed += 1) {
      const got = spoken(seed, history, now);
      expect(['fridge.2', 'fridge.3']).not.toContain(got.line?.id);
    }
  });

  it('lets a line back once its cooldown has passed', () => {
    /*
     * `fridge.3` sits after it so the no-repeat rule is not what is being
     * measured: that rule only ever excludes the *last* thing said, and a
     * one-entry history would make the cooled-down line the last one too.
     */
    const history: HumourMemory[] = [
      { id: 'fridge.2', atMinute: 0 },
      { id: 'fridge.3', atMinute: 0 },
    ];
    const now = HUMOUR_TUNING.cooldownMinutes;
    const heard = new Set<string>();
    for (let seed = 1; seed <= 80; seed += 1) heard.add(spoken(seed, history, now).line?.id ?? '');
    expect(heard.has('fridge.2')).toBe(true);
  });

  it('falls silent rather than repeat, when everything is on cooldown', () => {
    const history: HumourMemory[] = HUMOUR_LINES.filter((line) => line.occasion === 'broke').map(
      (line) => ({ id: line.id, atMinute: 0 }),
    );
    let rng: RngState = createRng(5);
    for (let i = 0; i < 80; i += 1) {
      const got = pickHumour(rng, { occasion: 'broke' }, history, 1);
      expect(got.line).toBeUndefined();
      rng = got.rng;
    }
  });

  it('keeps the history bounded, so a long session cannot grow it forever', () => {
    let rng: RngState = createRng(3);
    let history: readonly HumourMemory[] = [];
    for (let minute = 0; minute < 4000; minute += 5) {
      const got = pickHumour(rng, { occasion: 'street-walk', scene: 'street' }, history, minute);
      rng = got.rng;
      history = got.history;
    }
    expect(history.length).toBeLessThanOrEqual(HUMOUR_TUNING.historyLength);
  });

  it('leaves the history alone when it says nothing', () => {
    const history: HumourMemory[] = [{ id: 'broke.1', atMinute: 0 }];
    let rng: RngState = createRng(2);
    for (let i = 0; i < 200; i += 1) {
      const got = pickHumour(rng, { occasion: 'broke' }, history, 10);
      if (got.line === undefined) expect(got.history).toBe(history);
      rng = got.rng;
    }
  });
});

describe('what fits a moment', () => {
  it('offers a personality their own lines and nobody else theirs', () => {
    const hustler = linesFor({ occasion: 'rent-looming', personality: 'hustler' });
    const chill = linesFor({ occasion: 'rent-looming', personality: 'chill' });
    expect(hustler.map((line) => line.id)).toContain('rent.4');
    expect(chill.map((line) => line.id)).not.toContain('rent.4');
  });

  it('offers the general lines to everybody, including a player with no personality', () => {
    const nobody = linesFor({ occasion: 'rent-looming' });
    expect(nobody.length).toBeGreaterThanOrEqual(3);
    expect(nobody.every((line) => line.personality === undefined)).toBe(true);
  });

  it('keeps the lines of a scene to that scene', () => {
    expect(linesFor({ occasion: 'shopping', scene: 'market' }).length).toBeGreaterThan(0);
    expect(linesFor({ occasion: 'shopping', scene: 'flat' })).toEqual([]);
  });

  it('honours an hour window that wraps midnight', () => {
    const atOne = linesFor({ occasion: 'late-night', minuteOfDay: 60 });
    const atMidnight = linesFor({ occasion: 'late-night', minuteOfDay: 23 * 60 + 30 });
    const atNoon = linesFor({ occasion: 'late-night', minuteOfDay: 12 * 60 });
    expect(atOne.length).toBeGreaterThan(0);
    expect(atMidnight.length).toBeGreaterThan(0);
    expect(atNoon).toEqual([]);
  });

  it('still offers the general lines in a scene nobody wrote for', () => {
    /*
     * The opposite of what you might expect, and it is the right way
     * round: a line with no scene fits anywhere, so walking into a venue
     * after a good meal is not silence. Only a line that *names* a scene
     * is held to it. Without this the flat would go quiet in every room
     * nobody had written a joke for, which is a worse failure than a
     * slightly generic line.
     */
    const anywhere = linesFor({ occasion: 'ate-well', scene: 'venue' });
    expect(anywhere.length).toBeGreaterThanOrEqual(3);
    expect(anywhere.every((line) => line.scene === undefined)).toBe(true);
  });

  it('says nothing at all when the table has nothing for the occasion', () => {
    expect(linesFor({ occasion: 'ate-well' }, [])).toEqual([]);
  });
});
