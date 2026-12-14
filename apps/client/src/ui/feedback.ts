import { useEffect, useRef } from 'react';
import { playSound, type SoundId } from '../audio/index.ts';
import { haptic, type HapticKind } from './haptics.ts';

/**
 * One call for "answer the player back".
 *
 * Every interaction in the game belongs to one of these classes, and the
 * class decides both the sound and the buzz. Call sites name what happened,
 * never which file to play or how long to vibrate, so the whole game can be
 * re-voiced from this one table.
 *
 * Sound is silent until the Play button unlocks the audio context, which is
 * what Safari on iPhone requires, so a call before then is a no-op rather
 * than an error. Haptics are a no-op wherever `navigator.vibrate` is absent.
 */
export type FeedbackKind =
  /** A control acknowledging a touch. The default for a button. */
  | 'tap'
  /** A choice landing: a tile, a toggle, a segment. */
  | 'select'
  /** Something good completed. */
  | 'confirm'
  /** Backing out of something. */
  | 'cancel'
  /** Refused, or broken. */
  | 'error'
  /** Worth noticing, not wrong. */
  | 'warning'
  /** Coins arriving. */
  | 'coin'
  /** A goal, a level, a reward. */
  | 'goal'
  | 'open'
  | 'close'
  /** A toast arriving. */
  | 'toast'
  /** Deliberately nothing: a control inside an already-noisy interaction. */
  | 'none';

interface FeedbackDef {
  readonly sound: SoundId | null;
  readonly haptic: HapticKind | null;
}

/**
 * The interface buzzes; it does not beep.
 *
 * The founder's instruction of 9 December, in his own words: *"No sound for
 * button click or anything. Game sound, different kind of sound."* So every
 * class that is a *control* answering a thumb — a tap, a choice, a panel
 * sliding, a toast arriving, a dialog refusing — now has a haptic and no
 * sound at all. A phone still answers the thumb; the speaker is left for
 * the game.
 *
 * Two classes keep a sound, because neither is a button: coins arriving and
 * a goal landing are things that happen *in the game*, and the money is the
 * one number a player is counting. They are allowed by the same instruction
 * — "coins on a buy are fine".
 *
 * What replaced the rest is not silence. A chore now answers in the voice of
 * the thing it was done to (`audio/VerbSounds.tsx`), and the flat, the
 * street and the market have beds and scattered life of their own
 * (the sound engine's zones, `audio/engine/`). That is a louder game than the one with
 * clicking buttons, not a quieter one.
 */
/** Exported so `feedback.test.ts` can hold the founder's ruling to the table. */
export const FEEDBACK: Readonly<Record<FeedbackKind, FeedbackDef>> = {
  tap: { sound: null, haptic: 'tap' },
  select: { sound: null, haptic: 'select' },
  confirm: { sound: null, haptic: 'confirm' },
  cancel: { sound: null, haptic: 'cancel' },
  error: { sound: null, haptic: 'error' },
  warning: { sound: null, haptic: 'warning' },
  coin: { sound: 'coin', haptic: 'coin' },
  goal: { sound: 'goal', haptic: 'goal' },
  open: { sound: null, haptic: 'open' },
  close: { sound: null, haptic: 'close' },
  toast: { sound: null, haptic: null },
  none: { sound: null, haptic: null },
};

export function feedback(kind: FeedbackKind): void {
  const def = FEEDBACK[kind];
  if (def.sound !== null) playSound(def.sound);
  if (def.haptic !== null) haptic(def.haptic);
}

/**
 * The sound and buzz a panel makes as it opens and closes.
 *
 * Every dialog in the kit wants exactly this, and nothing else should have to
 * remember that the first render of a closed panel is not a close.
 */
export function useOpenCloseFeedback(open: boolean): void {
  const was = useRef(open);
  useEffect(() => {
    if (was.current === open) return;
    was.current = open;
    feedback(open ? 'open' : 'close');
  }, [open]);
}
