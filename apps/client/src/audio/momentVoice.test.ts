/**
 * Nothing that happens in the game may be silent, and the kitchen may not
 * have two voices.
 *
 * The second rule is the one worth a test: a portion eaten from the Larder
 * list and a portion eaten at the cooker are the same act, and the day they
 * sound different is the day the flat stops being one place.
 */

import { describe, expect, it } from 'vitest';
import { SOUND_IDS } from './sounds.ts';
import { MOMENT_VOICE, WORLD_MOMENTS, momentVoice, playMoment } from './momentVoice.ts';
import { VERB_SOUND } from './verbVoice.ts';

describe('every world moment has a voice', () => {
  it('names only sounds the set can play', () => {
    for (const [moment, voice] of Object.entries(MOMENT_VOICE)) {
      expect(SOUND_IDS, `${moment} starts with a sound that does not exist`).toContain(voice.start);
      if (voice.finish !== undefined) {
        expect(SOUND_IDS, `${moment} ends with a sound that does not exist`).toContain(
          voice.finish,
        );
      }
      if (voice.loop !== undefined) {
        expect(SOUND_IDS, `${moment} loops a sound that does not exist`).toContain(voice.loop);
      }
    }
  });

  it('speaks the flat’s own voice for the things the flat can also do', () => {
    expect(momentVoice('food-eaten')).toBe(VERB_SOUND.eat);
    expect(momentVoice('food-chilled')).toBe(VERB_SOUND.raid);
    expect(momentVoice('food-shelved')).toBe(VERB_SOUND.check);
    expect(momentVoice('meal-cooked')).toBe(VERB_SOUND.cook);
  });

  it('leaves no moment out of the table', () => {
    expect(WORLD_MOMENTS.length).toBe(Object.keys(MOMENT_VOICE).length);
    for (const moment of WORLD_MOMENTS) expect(MOMENT_VOICE[moment]).toBeDefined();
  });

  it('stays quiet rather than throwing before the audio is unlocked', () => {
    expect(() => {
      playMoment('pay-taken');
    }).not.toThrow();
  });
});
