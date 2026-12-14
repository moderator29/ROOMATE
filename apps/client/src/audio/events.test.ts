/**
 * Events may sound; controls may not.
 *
 * The table of event sounds must name real sounds, must not name any of the
 * interface's control classes, and must leave the control table silent: a
 * tap, a choice, a panel and a toast still answer with a buzz only.
 */

import { describe, expect, it } from 'vitest';
import { GAME_EVENTS, GAME_EVENT_SOUNDS } from '@roomate/content';
import { FEEDBACK, type FeedbackKind } from '../ui/feedback.ts';
import { SOUND_IDS } from './sounds.ts';

const CONTROLS: readonly FeedbackKind[] = [
  'tap',
  'select',
  'confirm',
  'cancel',
  'open',
  'close',
  'toast',
  'warning',
  'error',
];

describe('event sounds', () => {
  it('names only sounds the set can play', () => {
    for (const event of GAME_EVENTS) {
      const { sound, gain } = GAME_EVENT_SOUNDS[event];
      expect((SOUND_IDS as readonly string[]).includes(sound), event).toBe(true);
      expect(gain).toBeGreaterThan(0);
      expect(gain).toBeLessThanOrEqual(1);
    }
  });

  it('is never a control: no event is named after a press', () => {
    for (const event of GAME_EVENTS) {
      expect(CONTROLS as readonly string[]).not.toContain(event);
    }
  });

  it('leaves every control silent', () => {
    for (const kind of CONTROLS) expect(FEEDBACK[kind].sound, kind).toBeNull();
  });
});
