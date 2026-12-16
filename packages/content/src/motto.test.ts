import { describe, expect, it } from 'vitest';
import { CALM_LINES, MOTTO, MOTTO_TIMING } from './motto.js';

const words = (line: string): number => line.trim().split(/\s+/).length;

describe('the motto', () => {
  it('is the founder line, word for word, in its two halves', () => {
    expect(`${MOTTO.calm} ${MOTTO.chaos}`).toBe(
      'Slow is smooth. Smooth is fast. But living with these raccoons is never smooth!',
    );
  });

  it('stamps its own last words', () => {
    const last = MOTTO.chaos.toLowerCase().replace(/[^a-z ]/g, '');
    expect(last.endsWith(MOTTO.stamp.toLowerCase().replace(/[^a-z ]/g, ''))).toBe(true);
  });

  it('keeps each half, and every calm line, inside twelve words', () => {
    for (const line of [MOTTO.calm, MOTTO.chaos, MOTTO.stamp, ...CALM_LINES]) {
      expect(words(line), line).toBeLessThanOrEqual(12);
    }
  });

  it('says nothing a global game cannot say', () => {
    for (const line of CALM_LINES) {
      expect(line, line).not.toMatch(/\d/);
      expect(line, line).not.toMatch(/\p{Sc}/u);
      expect(line, line).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });

  it('never repeats a calm line', () => {
    expect(new Set(CALM_LINES).size).toBe(CALM_LINES.length);
  });

  it('keeps the stamp rare', () => {
    expect(MOTTO_TIMING.stampGapMs).toBeGreaterThanOrEqual(60_000);
    expect(MOTTO_TIMING.stampsPerVisit).toBeLessThanOrEqual(5);
    expect(MOTTO_TIMING.stampHoldMs).toBeLessThan(MOTTO_TIMING.stampGapMs);
  });
});
