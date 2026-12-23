import { describe, expect, it } from 'vitest';
import { VOICES } from '@roomate/content';
import type { VoiceLine } from '../../audio/synth/syllables.ts';
import { LIP_RATE, mouthOf } from './lipFlap.ts';

const line = (text: string, extra: Partial<VoiceLine> = {}): VoiceLine => ({
  text,
  tone: 'say',
  voice: VOICES.gymbro,
  mood: 'neutral',
  maxSeconds: 3,
  speaker: 'gymbro',
  ...extra,
});

/** How many times the mouth opens from shut. */
const openings = ({ levels }: { readonly levels: Float32Array }): number =>
  [...levels].filter((level, f) => level > 0.3 && (levels[f - 1] ?? 0) <= 0.3).length;

describe('the mouth of somebody whose words are read', () => {
  it('is the same for the same line, and his own', () => {
    const text = 'Not my pizza.';
    expect(mouthOf(line(text))).toEqual(mouthOf(line(text)));
    expect(mouthOf(line(text, { speaker: 'rider' }))).not.toEqual(mouthOf(line(text)));
  });

  it('opens and shuts again, more often for more words', () => {
    const short = mouthOf(line('Hey.'));
    const long = mouthOf(line('Who keeps eating my last slice?'));
    expect(openings(short)).toBeGreaterThan(0);
    expect(openings(long)).toBeGreaterThan(openings(short));
    expect(Math.min(...long.levels)).toBe(0);
    expect(Math.max(...long.levels)).toBeLessThanOrEqual(1);
    expect(Math.max(...long.levels)).toBeGreaterThan(0.6);
  });

  it('is shut before the bubble goes', () => {
    const text = 'This is a very long line that would take a raccoon a while to say out loud.';
    const { levels } = mouthOf(line(text, { voice: VOICES.freeloader, maxSeconds: 1.5 }));
    expect(levels.length / LIP_RATE).toBeLessThanOrEqual(1.5 + 0.3);
    expect(levels.at(-1)).toBe(0);
  });

  it('only hums on a thought: open once', () => {
    expect(openings(mouthOf(line('Hm, whose sock is this?', { tone: 'think' })))).toBe(1);
  });
});
