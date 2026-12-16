/**
 * A night's sleep (the Sleep item in TODO): quick to sit through, paid as it
 * goes, and hunger charged once.
 */

import { describe, expect, it } from 'vitest';
import { CLOCK, INTERACTIONS, NEEDS } from '@roomate/content';
import { partialNeedDeltas } from './needs.js';
import { simMinutesFor, timeScaleFor } from '../clock/clock.js';

const SLEEP = INTERACTIONS.find((one) => one.id === 'bed-sleep');

describe('a night in bed', () => {
  it('passes in about a minute of real time, not ten', () => {
    if (SLEEP === undefined) throw new Error('no bed-sleep');
    const scale = timeScaleFor('sleep');
    const realSeconds = SLEEP.durationMinutes / (simMinutesFor(1) * scale);
    expect(realSeconds).toBeLessThanOrEqual(75);
    expect(timeScaleFor('work')).toBe(1);
    expect(timeScaleFor(null)).toBe(1);
    expect(scale).toBe(CLOCK.sleepTimeScale);
  });

  it('charges hunger and hygiene once: by the hour, not again on waking', () => {
    if (SLEEP === undefined) throw new Error('no bed-sleep');
    expect(SLEEP.needDeltas.hunger ?? 0).toBe(0);
    expect(SLEEP.needDeltas.hygiene ?? 0).toBe(0);
    expect(NEEDS.decayPerHour.hunger).toBeGreaterThan(0);
  });

  it('pays the rest done so far when a night is cut short', () => {
    const half = partialNeedDeltas({ energy: 100, sanity: 20 }, 0.5);
    expect(half).toEqual({ energy: 50, sanity: 10 });
    expect(partialNeedDeltas({ energy: 100 }, 1.4)).toEqual({ energy: 100 });
    expect(partialNeedDeltas({ energy: 100 }, -1)).toEqual({});
  });
});
