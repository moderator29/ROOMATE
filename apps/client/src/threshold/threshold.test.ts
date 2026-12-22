import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  HOME_UNIT,
  SEED_DISTRICT,
  THRESHOLD_PICTURE,
  THRESHOLDS,
  thresholdOf,
  thresholdPicture,
  type ThresholdId,
} from '@roomate/content';

const PUBLIC = new URL('../../public', import.meta.url).pathname;
const IDS = Object.keys(THRESHOLDS) as ThresholdId[];

describe('the doors a wait stands behind', () => {
  it.each(IDS)('%s has both pictures, each under 120 KB', (id) => {
    for (const shape of ['tall', 'wide'] as const) {
      const file = PUBLIC + thresholdPicture(id, shape);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeLessThan(120 * 1024);
    }
  });

  it.each(IDS)('%s shows its whole opening on a phone held upright', (id) => {
    const { x, y, width, height } = THRESHOLDS[id].opening;
    /* The narrowest phone played on is 360 by 780, and the picture fills its height. */
    const seen = 360 / 780 / THRESHOLD_PICTURE.ratio;
    expect(x).toBeGreaterThanOrEqual(0.5 - seen / 2);
    expect(x + width).toBeLessThanOrEqual(0.5 + seen / 2);
    /* And leaves the foot of the picture to the words. */
    expect(y + height).toBeLessThan(0.86);
  });

  it('knows home and the street, and says so when a place has none', () => {
    expect(thresholdOf(HOME_UNIT)).toBe('home');
    expect(thresholdOf(SEED_DISTRICT)).toBe('street');
    expect(thresholdOf('nowhere/at/all')).toBeNull();
  });

  it('is asked for in index.html by the name the first screen uses', () => {
    const page = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    expect(page).toContain("ask('/thresholds/home-' + shape + '.webp', 'image')");
  });
});
