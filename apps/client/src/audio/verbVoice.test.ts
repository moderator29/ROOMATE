/**
 * Nothing a raccoon can do may be silent.
 *
 * The verbs are the game, and the one way this table goes wrong is a verb
 * added to `packages/content` and never given a voice. The type catches
 * that at build time; this catches the other half — a voice pointing at a
 * sound that is not in the set.
 */

import { describe, expect, it } from 'vitest';
import { INTERACTIONS } from '@roomate/content';
import { SOUND_IDS } from './sounds.ts';
import { soundForVerb, VERB_SOUND } from './verbVoice.ts';

describe('every verb has a voice', () => {
  it('covers every verb the flat offers', () => {
    const verbs = new Set(INTERACTIONS.map((interaction) => interaction.verb));
    const silent = [...verbs].filter((verb) => soundForVerb(verb) === undefined);
    expect(silent, `these verbs make no sound: ${silent.join(', ')}`).toEqual([]);
  });

  it('names only sounds the set can play', () => {
    for (const [verb, voice] of Object.entries(VERB_SOUND)) {
      expect(SOUND_IDS, `${verb} starts with a sound that does not exist`).toContain(voice.start);
      if (voice.finish !== undefined) {
        expect(SOUND_IDS, `${verb} ends with a sound that does not exist`).toContain(voice.finish);
      }
      if (voice.loop !== undefined) {
        expect(SOUND_IDS, `${verb} loops a sound that does not exist`).toContain(voice.loop);
      }
    }
  });

  it('sizzles a pan for cooking and keeps the kettle for brewing', () => {
    expect(soundForVerb('cook')?.loop).toBe('griddleSizzle');
    expect(soundForVerb('brew')?.loop).toBe('kettle');
  });

  it('knows nothing about a verb the flat does not have', () => {
    expect(soundForVerb('juggle')).toBeUndefined();
  });
});
