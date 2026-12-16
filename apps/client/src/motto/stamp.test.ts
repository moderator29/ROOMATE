import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MOTTO_TIMING } from '@roomate/content';

vi.stubGlobal('window', globalThis);

const { breakTheCalm, clearStamp, mayStamp, useMottoStamp } = await import('./stamp.ts');

describe('the "Never smooth." stamp', () => {
  afterEach(() => {
    clearStamp();
    vi.useRealTimers();
  });

  it('lands the first time the calm breaks', () => {
    expect(mayStamp([], 0)).toBe(true);
  });

  it('waits the gap before it lands again', () => {
    const gap = MOTTO_TIMING.stampGapMs;
    expect(mayStamp([1000], 1000 + gap - 1)).toBe(false);
    expect(mayStamp([1000], 1000 + gap)).toBe(true);
  });

  it('lands only so many times in one visit', () => {
    const gap = MOTTO_TIMING.stampGapMs;
    const earlier = Array.from({ length: MOTTO_TIMING.stampsPerVisit }, (_, i) => i * gap);
    expect(mayStamp(earlier, earlier.length * gap * 10)).toBe(false);
  });

  it('stamps, holds, eases out and leaves, and refuses a second inside the gap', () => {
    vi.useFakeTimers();
    expect(breakTheCalm(500)).toBe(true);
    expect(useMottoStamp.getState().stamp?.phase).toBe('in');
    expect(breakTheCalm(500)).toBe(false);
    vi.advanceTimersByTime(500);
    expect(useMottoStamp.getState().stamp?.phase).toBe('out');
    vi.advanceTimersByTime(1);
    expect(useMottoStamp.getState().stamp).toBeNull();
    expect(breakTheCalm(500)).toBe(false);
  });
});

describe('the motto makes no sound', () => {
  const here = fileURLToPath(new URL('.', import.meta.url));
  const sources = readdirSync(here).filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.'));

  it.each(sources)('%s plays nothing and buzzes nothing', (file) => {
    const source = readFileSync(join(here, file), 'utf8');
    expect(source).not.toMatch(
      /\b(?:playSound|playEvent|playCue|playSting|feedback|tap|haptic)\s*\(/,
    );
    expect(source).not.toMatch(/from '\.\.\/audio\//);
  });
});
