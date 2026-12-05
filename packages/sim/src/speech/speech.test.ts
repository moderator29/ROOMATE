import { describe, expect, it } from 'vitest';
import { SPEECH } from '@roomate/content';
import { createRng } from '../core/rng.js';
import { pickLine } from './speech.js';

describe('speech lines', () => {
  it('picks the same line from the same seed', () => {
    expect(pickLine(createRng(4), 'need-low', 'hunger').line).toBe(
      pickLine(createRng(4), 'need-low', 'hunger').line,
    );
  });

  it('picks a line written for that need', () => {
    const set = SPEECH.find((s) => s.trigger === 'need-critical' && s.need === 'hygiene');
    const picked = pickLine(createRng(9), 'need-critical', 'hygiene');
    expect(set?.lines).toContain(picked.line);
  });

  it('falls back to the general set when a need has no lines of its own', () => {
    const picked = pickLine(createRng(1), 'food-taken', 'sanity');
    const set = SPEECH.find((s) => s.trigger === 'food-taken');
    expect(set?.lines).toContain(picked.line);
  });

  it('moves the rng on, so a raccoon does not repeat itself', () => {
    const first = pickLine(createRng(3), 'idle');
    const second = pickLine(first.rng, 'idle');
    expect(second.rng).not.toEqual(first.rng);
  });

  it('writes at least three lines of twelve words or fewer for every trigger', () => {
    for (const set of SPEECH) {
      expect(set.lines.length).toBeGreaterThanOrEqual(3);
      for (const line of set.lines) {
        expect(line.split(' ').length).toBeLessThanOrEqual(12);
        expect(line.trim()).toBe(line);
      }
    }
  });
});
