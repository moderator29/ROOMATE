import { describe, expect, it } from 'vitest';
import { CLOCK, SIGNAL_TIMING } from '@roomate/content';
import {
  approachGroups,
  crossingSignalAt,
  junctionCycle,
  signalAt,
  signalSeconds,
} from './signal.js';

describe('junction signals', () => {
  it('never shows green to both groups, and never green with a walk', () => {
    for (let s = 0; s < junctionCycle() * 3; s += 0.25) {
      const state = signalAt('jn-test', s);
      expect(state.groups[0] === 'green' && state.groups[1] === 'green').toBe(false);
      if (state.walk !== 'wait') expect(state.groups).toEqual(['red', 'red']);
      expect(state.secondsToChange).toBeGreaterThan(0);
    }
  });

  it('runs every stage once a cycle, for its full time', () => {
    let greenA = 0;
    let greenB = 0;
    let walk = 0;
    const step = 0.05;
    for (let s = 0; s < junctionCycle(); s += step) {
      const state = signalAt('jn-cycle', s);
      if (state.groups[0] === 'green') greenA += step;
      if (state.groups[1] === 'green') greenB += step;
      if (state.walk === 'walk') walk += step;
    }
    expect(greenA).toBeCloseTo(SIGNAL_TIMING.green, 0);
    expect(greenB).toBeCloseTo(SIGNAL_TIMING.green, 0);
    expect(walk).toBeCloseTo(SIGNAL_TIMING.walk, 0);
  });

  it('is the same state for the same junction and time, and offset between junctions', () => {
    expect(signalAt('a', 123.4)).toEqual(signalAt('a', 123.4));
    const differ = [0, 7, 13, 29, 41].some(
      (s) => JSON.stringify(signalAt('north', s)) !== JSON.stringify(signalAt('south', s)),
    );
    expect(differ).toBe(true);
  });

  it('turns the sim clock into signal seconds at the sim speed', () => {
    expect(signalSeconds(1, 60) - signalSeconds(1, 0)).toBe(CLOCK.secondsPerSimHour);
    expect(signalSeconds(2, 0)).toBe(24 * CLOCK.secondsPerSimHour);
  });
});

describe('approach groups', () => {
  it('puts a crossroads in two pairs', () => {
    const groups = approachGroups([0, Math.PI / 2, Math.PI, -Math.PI / 2]);
    expect(groups[0]).toBe(groups[2]);
    expect(groups[1]).toBe(groups[3]);
    expect(groups[0]).not.toBe(groups[1]);
  });

  it('makes the through road of a T one group and the side road the other', () => {
    expect(approachGroups([0, Math.PI, Math.PI / 2])).toEqual([0, 0, 1]);
  });
});

describe('push-button crossing', () => {
  it('stays green until asked, then holds traffic for the walk', () => {
    expect(crossingSignalAt(100, null, 0).traffic).toBe('green');
    expect(crossingSignalAt(101, 100, 0).traffic).toBe('amber');
    expect(crossingSignalAt(105, 100, 0)).toEqual({ traffic: 'red', walk: 'walk' });
    expect(crossingSignalAt(200, 100, 0).traffic).toBe('green');
  });

  it('keeps traffic moving for its minimum after the last walk', () => {
    expect(crossingSignalAt(105, 100, 95).traffic).toBe('green');
  });
});
