/**
 * The voice-over holds together: every line is a bubble the films really
 * show, every pick names a take that exists and is on disk, every take
 * says the bubble's words, and every raccoon's voice is recorded in full.
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { KITCHEN_3AM, STREET_SCENE, VOICEOVER_VOICES } from '../../packages/content/src/index.ts';
import { EXTRAS, LINES, takeOf } from './script.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const picks = JSON.parse(readFileSync(join(ROOT, 'tools/voiceover/picks.json'), 'utf8')) as Record<
  string,
  { take: number; why: string }
>;

/** The words a take says, with its delivery tags taken off. */
function spoken(text: string): string {
  return text
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\.\.\./g, '')
    .replace(/[^a-z ]/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

describe('the voice-over script', () => {
  it('voices the apartment lines the film shows, and every one of them', () => {
    const shown = KITCHEN_3AM.lines.map((line) => line.text);
    const voiced = LINES.filter((line) => line.film === 'apartment').map((line) => line.bubble);
    expect([...voiced].sort()).toEqual([...shown].sort());
  });

  it('voices the street story with the words its bubbles carry', () => {
    const beats = JSON.stringify(STREET_SCENE.beats);
    for (const line of LINES.filter((one) => one.film === 'city')) {
      expect(beats).toContain(JSON.stringify(line.bubble).slice(1, -1));
    }
  });

  it("says the bubble's words in every take, whatever the delivery", () => {
    for (const line of LINES) {
      const words = spoken(line.bubble.replace('3am', 'three AM'));
      for (const take of line.takes) expect(spoken(takeOf(take).text)).toBe(words);
    }
  });

  it('has a pick for every line and extra, of a take that exists, on disk', () => {
    for (const job of [...LINES, ...EXTRAS]) {
      const pick = picks[job.id];
      expect(pick, job.id).toBeDefined();
      expect(pick?.take).toBeGreaterThanOrEqual(1);
      expect(pick?.take).toBeLessThanOrEqual(job.takes.length);
      expect(pick?.why.length).toBeGreaterThan(10);
      expect(existsSync(join(ROOT, 'assets/library/voiceover', `${job.id}.mp3`)), job.id).toBe(
        true,
      );
    }
  });
});

describe("the raccoons' voices", () => {
  it('records each voice in full, inside the agreed settings', () => {
    for (const voice of Object.values(VOICEOVER_VOICES)) {
      expect(voice.voiceId).toMatch(/^[A-Za-z0-9]{20}$/);
      expect(voice.name).toMatch(/^ROOMATE /);
      expect(voice.design.previewText.length).toBeGreaterThanOrEqual(100);
      expect(voice.settings.stability).toBeGreaterThanOrEqual(0.35);
      expect(voice.settings.stability).toBeLessThanOrEqual(0.45);
      expect(voice.settings.similarity_boost).toBe(0.75);
      expect(voice.settings.use_speaker_boost).toBe(true);
    }
    expect(VOICEOVER_VOICES.freeloader.settings.speed).toBe(0.9);
    expect(VOICEOVER_VOICES.gymbro.settings.speed).toBe(1.05);
  });

  it('logs every character the job spent, inside its budget', () => {
    const runs = JSON.parse(readFileSync(join(ROOT, 'tools/voiceover/runs.json'), 'utf8')) as {
      budget: number;
      accountAtStart: number;
      runs: { charactersAfter: number }[];
    };
    const last = Math.max(...runs.runs.map((run) => run.charactersAfter));
    expect(last - runs.accountAtStart).toBeLessThan(runs.budget);
  });
});
