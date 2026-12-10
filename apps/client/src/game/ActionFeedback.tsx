/**
 * The flat answering the player back.
 *
 * Every interaction has to land (CLAUDE.md section 13), and an action is now
 * four beats long rather than one: the tap, the walk, the clip, the finish.
 * The tap already answers itself in the button. This answers the three the
 * flat decides, and it answers them when the flat says they happened — not
 * when a button was pressed, so a chore the player walked away from sounds
 * cancelled and one that completed sounds finished.
 *
 * It draws nothing. The sound set and the buzz table are the game's own; this
 * only names what happened.
 */

import { useEffect, useRef } from 'react';
import { feedback, type FeedbackKind } from '../ui/index.ts';
import { useGameStore, type ActionEvent } from './store.ts';

/**
 * What each beat sounds like.
 *
 * `approach` is deliberately silent: the walk is the player's own press
 * carrying on, and the raccoon's footsteps already answer it.
 *
 * The names here are feedback classes, not sound files. Since the founder's
 * ruling of 9 December a control class is a buzz and no sound at all
 * (`ui/feedback.ts`), so what a chore is heard in is the voice of the thing
 * it was done to (`audio/VerbSounds.tsx`).
 */
const VOICE: Readonly<Record<ActionEvent['kind'], FeedbackKind>> = {
  approach: 'none',
  start: 'select',
  finish: 'confirm',
  cancel: 'cancel',
  refuse: 'error',
};

export function ActionFeedback(): null {
  const event = useGameStore((s) => s.actionEvent);
  const spoken = useRef(0);

  useEffect(() => {
    if (!event || event.at === spoken.current) return;
    spoken.current = event.at;
    feedback(VOICE[event.kind]);
  }, [event]);

  return null;
}
