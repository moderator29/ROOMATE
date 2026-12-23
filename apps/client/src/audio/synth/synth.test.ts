/**
 * The sounds built in code: the same every time, never clipping, and the
 * voices the length of their bubbles.
 */

import { describe, expect, it } from 'vitest';
import { SYNTH_SOUNDS, VOICES, type VoiceDef } from '@roomate/content';
import { renderSynth } from './fx.ts';
import { renderMusic } from './music.ts';
import type { VoiceLine } from './syllables.ts';
import { renderVoice } from './voice.ts';

const RATE = 24000;

function peak(samples: Float32Array): number {
  let top = 0;
  for (const s of samples) top = Math.max(top, Math.abs(s));
  return top;
}

function rms(samples: Float32Array): number {
  let sum = 0;
  for (const s of samples) sum += s * s;
  return Math.sqrt(sum / Math.max(1, samples.length));
}

function line(text: string, voice: VoiceDef, extra: Partial<VoiceLine> = {}): VoiceLine {
  return { text, tone: 'say', voice, mood: 'neutral', maxSeconds: 3, speaker: 'gymbro', ...extra };
}

describe('the synthesized cues', () => {
  it.each(SYNTH_SOUNDS)('%s is heard, never clips and is the same twice', (id) => {
    const a = renderSynth(id, RATE, 1);
    const b = renderSynth(id, RATE, 1);
    expect(a.length).toBeGreaterThan(RATE * 0.05);
    expect(a.length).toBeLessThan(RATE * 3);
    expect(peak(a)).toBeGreaterThan(0.05);
    expect(peak(a)).toBeLessThanOrEqual(0.95);
    expect(b).toEqual(a);
  });

  it('gives each take its own sound, so a repeat never machine-guns', () => {
    expect(renderSynth('clap', RATE, 0)).not.toEqual(renderSynth('clap', RATE, 1));
  });
});

describe('the voices', () => {
  it('never runs past its bubble', () => {
    const long = 'This is a very long line that would take a raccoon a while to say out loud.';
    const out = renderVoice(line(long, VOICES.freeloader, { maxSeconds: 1.5 }), RATE);
    expect(out.length / RATE).toBeLessThanOrEqual(1.5 + 0.3);
  });

  it('grows with the words', () => {
    const short = renderVoice(line('Hey.', VOICES.gymbro), RATE);
    const long = renderVoice(line('Who keeps eating my last slice?', VOICES.gymbro), RATE);
    expect(long.length).toBeGreaterThan(short.length);
  });

  it('is the same line twice, but two raccoons never sound alike', () => {
    const text = 'Not my pizza.';
    const a = renderVoice(line(text, VOICES.gymbro), RATE);
    expect(renderVoice(line(text, VOICES.gymbro), RATE)).toEqual(a);
    const b = renderVoice(line(text, VOICES.freeloader, { speaker: 'freeloader' }), RATE);
    expect(b).not.toEqual(a);
    expect(peak(a)).toBeLessThanOrEqual(1);
  });

  it('shouts louder than it whispers, and thinks quietly', () => {
    const text = 'Put it back right now';
    const shout = rms(renderVoice(line(text, VOICES.billpayer, { tone: 'shout' }), RATE));
    const whisper = rms(renderVoice(line(text, VOICES.billpayer, { tone: 'whisper' }), RATE));
    const think = rms(renderVoice(line(text, VOICES.billpayer, { tone: 'think' }), RATE));
    expect(shout).toBeGreaterThan(whisper * 1.5);
    expect(think).toBeLessThan(shout);
  });
});

describe('the music', () => {
  it.each(['night', 'winter'] as const)(
    '%s fills the time asked and stays under full scale',
    (kind) => {
      const { left, right } = renderMusic(kind, 6, 8000);
      expect(left.length).toBe(48000);
      expect(right.length).toBe(48000);
      expect(peak(left)).toBeGreaterThan(0.05);
      expect(peak(left)).toBeLessThanOrEqual(1);
    },
  );
});
