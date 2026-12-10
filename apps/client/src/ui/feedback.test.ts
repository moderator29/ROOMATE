/**
 * The founder's ruling of 9 December, held to the table that decides it:
 * *"No sound for button click or anything. Game sound, different kind of
 * sound."*
 *
 * `tests/e2e/sound.spec.ts` presses buttons in a browser and listens, which
 * is the right idea and a weak guard: it can only catch a button somebody
 * remembered to press, and most of the sound ids it forbids have since been
 * deleted, so most of what it asserts cannot fail by construction.
 *
 * This asks the question where the answer actually lives. Every class of
 * feedback that is a *control* answering a thumb must have no sound at all.
 * A new class added with a sound fails here on the first run, without a
 * browser and without anyone having thought to press it.
 */

import { describe, expect, it } from 'vitest';
import { FEEDBACK, type FeedbackKind } from './feedback.ts';

/** The classes that are a thumb pressing something, rather than the game. */
const CONTROLS: readonly FeedbackKind[] = [
  'tap',
  'select',
  'confirm',
  'cancel',
  'error',
  'warning',
  'open',
  'close',
  'toast',
  'none',
];

/**
 * The two the ruling allows, because neither is a button: coins arriving and
 * a goal landing happen in the game, and the money is the one number a
 * player counts.
 */
const IN_THE_GAME: readonly FeedbackKind[] = ['coin', 'goal'];

describe('the interface buzzes, it does not beep', () => {
  for (const kind of CONTROLS) {
    it(`"${kind}" makes no sound`, () => {
      expect(FEEDBACK[kind].sound, `"${kind}" is a control and must be silent`).toBeNull();
    });
  }

  for (const kind of IN_THE_GAME) {
    it(`"${kind}" keeps its sound, because it is the game and not a button`, () => {
      expect(FEEDBACK[kind].sound).not.toBeNull();
    });
  }

  it('covers every class, so a new one cannot slip past unlisted', () => {
    const judged = [...CONTROLS, ...IN_THE_GAME].sort();
    expect(Object.keys(FEEDBACK).sort()).toEqual(judged);
  });
});
