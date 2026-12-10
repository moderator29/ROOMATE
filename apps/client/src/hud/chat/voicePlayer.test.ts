/**
 * Audit 2026-12-09, finding 18: a voice note that is stopped left its blob
 * URL and its settings listener behind, its cut timer then started the next
 * clip while one was already playing, and the queue had no end.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHAT_GUARD } from '@roomate/content';
import { CHAT_WIRE } from '@roomate/shared';
import { playVoice, stopAllVoice } from './voicePlayer.ts';

/** Every blob URL handed out, and whether it has been given back. */
const urls = new Map<string, boolean>();
let made = 0;

/** The audio elements built, in order, with their listeners. */
interface FakeAudio {
  readonly src: string;
  volume: number;
  readonly events: Map<string, (() => void)[]>;
  paused: boolean;
}
const built: FakeAudio[] = [];

/** Fire one of an element's listeners, the way the browser would. */
function fire(audio: FakeAudio, event: string): void {
  for (const listener of audio.events.get(event) ?? []) listener();
}

const globals = globalThis as unknown as { Audio: unknown };

class StubAudio {
  volume = 1;
  paused = false;
  readonly events = new Map<string, (() => void)[]>();

  constructor(readonly src: string) {
    built.push(this);
  }

  addEventListener(event: string, listener: () => void): void {
    this.events.set(event, [...(this.events.get(event) ?? []), listener]);
  }

  pause(): void {
    this.paused = true;
  }

  play(): Promise<void> {
    return Promise.resolve();
  }
}

function clip(key: string): void {
  const data = new Uint8Array([1, 2, 3]);
  playVoice(key, 'audio/webm', data);
}

beforeEach(() => {
  vi.useFakeTimers();
  urls.clear();
  built.length = 0;
  made = 0;
  globals.Audio = StubAudio;
  URL.createObjectURL = (): string => {
    made += 1;
    const url = `blob:clip-${String(made)}`;
    urls.set(url, false);
    return url;
  };
  URL.revokeObjectURL = (url: string): void => {
    urls.set(url, true);
  };
});

afterEach(() => {
  stopAllVoice();
  vi.useRealTimers();
});

describe('stopping a voice note', () => {
  it('gives the blob URL back', () => {
    clip('one');
    expect([...urls.values()]).toEqual([false]);
    stopAllVoice();
    expect([...urls.values()]).toEqual([true]);
  });

  it('does not let the stopped clip’s own cut timer start a second one', () => {
    clip('one');
    stopAllVoice();
    // A few seconds pass, so this clip's cut is due before anything later.
    vi.advanceTimersByTime(5_000);

    // Somebody talks again: this one plays, and the next waits its turn.
    clip('two');
    clip('three');
    expect(built).toHaveLength(2);

    /*
     * The moment the first clip's cut was due. Its timer belonged to a clip
     * that is over, so it must do nothing: left running, it reached into the
     * queue and started "three" while "two" was still playing — two voices
     * out of one speaker.
     */
    vi.advanceTimersByTime(CHAT_WIRE.voiceMaxMs);
    expect(built).toHaveLength(2);
    expect(built.filter((audio) => !audio.paused)).toHaveLength(1);
  });
});

describe('the queue', () => {
  it('plays one at a time, in order, and has an end', () => {
    for (const key of ['one', 'two', 'three', 'four', 'five', 'six']) clip(key);
    // One playing, and no more than the cap waiting behind it.
    expect(built).toHaveLength(1);

    // Drain it: each clip ending starts the next, until the line runs out.
    for (let i = 0; i < 10; i += 1) {
      const playing = built[built.length - 1];
      if (playing === undefined) break;
      fire(playing, 'ended');
    }
    expect(built).toHaveLength(1 + CHAT_GUARD.voiceQueueMax);
    expect([...urls.values()].every((given) => given)).toBe(true);
  });
});

