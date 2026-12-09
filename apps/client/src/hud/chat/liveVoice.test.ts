import { afterEach, describe, expect, it, vi } from 'vitest';
import { Howler } from 'howler';
import { LIVE_VOICE } from '@roomate/content';
import { LiveVoice } from './liveVoice.ts';

afterEach(() => {
  vi.useRealTimers();
});

describe('live voice before anybody has tapped', () => {
  it('follows the raccoons without touching an audio context that is not there', () => {
    vi.useFakeTimers();
    // Howler's own starting state: no context until the first Howl.
    expect(Howler.ctx).toBeNull();
    const speaking: (readonly string[])[] = [];
    const voice = new LiveVoice({
      send: () => undefined,
      spotOf: () => ({ x: 0, z: 0 }),
      onSpeaking: (ids) => speaking.push(ids),
    });
    expect(() => vi.advanceTimersByTime(LIVE_VOICE.gainUpdateMs * 5)).not.toThrow();
    expect(speaking.length).toBeGreaterThan(0);
    expect(Howler.ctx).toBeNull();
    voice.dispose();
  });
});
