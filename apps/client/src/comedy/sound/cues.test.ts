/**
 * The one cue table has to be true of the game: every file it names is on
 * disk, every clip and sting it maps to plays a sound it defines, and every
 * raccoon has a voice.
 */

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  CHARACTERS,
  CLIP_CUES,
  CUE_SOUND_IDS,
  CUE_SOUNDS,
  FILM_BEDS,
  GESTURE_CUES,
  PROP_CUES,
  SCENE_STEP_SOUND,
  STING_CUES,
  VOICES,
  type CueHit,
} from '@roomate/content';
import { cueUrl } from './player.ts';

const PUBLIC = fileURLToPath(new URL('../../../public', import.meta.url));

function onDisk(url: string): boolean {
  return existsSync(join(PUBLIC, url));
}

describe('the cue table', () => {
  it('names only files the game ships, every take of them', () => {
    for (const id of CUE_SOUND_IDS) {
      const def = CUE_SOUNDS[id];
      if (!('file' in def)) continue;
      for (let take = 0; take < (def.takes ?? 1); take += 1) {
        expect(onDisk(cueUrl(def.file, def.takes, take)), `${id} take ${String(take)}`).toBe(true);
      }
    }
  });

  it('beds the films on files the game ships', () => {
    for (const bed of Object.values(FILM_BEDS)) {
      for (const layer of bed.ambience) {
        if (layer.file !== undefined) expect(onDisk(`/assets/audio/${layer.file}.mp3`)).toBe(true);
      }
    }
  });

  it('maps every clip, gesture, sting, prop and floor to a sound it defines', () => {
    const lists: (readonly CueHit[] | undefined)[] = [
      ...Object.values(CLIP_CUES),
      ...Object.values(GESTURE_CUES),
      ...Object.values(STING_CUES),
      ...Object.values(PROP_CUES),
    ];
    for (const list of lists) {
      for (const hit of list ?? []) {
        expect(CUE_SOUND_IDS).toContain(hit.sound);
        expect(hit.at).toBeGreaterThanOrEqual(0);
      }
    }
    for (const sound of Object.values(SCENE_STEP_SOUND)) expect(CUE_SOUND_IDS).toContain(sound);
  });

  it('gives the brief its sounds: the fall, the facepalm, the high-five', () => {
    const sounds = (list: readonly CueHit[] | undefined): string[] =>
      (list ?? []).map((hit) => hit.sound);
    expect(sounds(CLIP_CUES['slip-fall'])).toEqual(['whoosh', 'thud', 'snowPuff']);
    expect(sounds(CLIP_CUES.facepalm)).toEqual(['slap']);
    expect(sounds(CLIP_CUES['high-five'])).toEqual(['clap']);
    expect(sounds(CLIP_CUES['fake-call'])).toEqual(['phoneBuzz']);
  });
});

describe('the voices', () => {
  it('gives every raccoon his own voice', () => {
    for (const character of CHARACTERS) expect(VOICES[character.id]).toBeDefined();
    const pitches = new Set(CHARACTERS.map((character) => VOICES[character.id].pitchHz));
    expect(pitches.size).toBeGreaterThan(CHARACTERS.length / 2);
  });

  it('puts the Gym Bro below the Freeloader, and quicker', () => {
    expect(VOICES.gymbro.pitchHz).toBeLessThan(VOICES.freeloader.pitchHz);
    expect(VOICES.gymbro.pace).toBeGreaterThan(VOICES.freeloader.pace);
  });
});
