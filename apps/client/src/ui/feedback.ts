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

const FEEDBACK: Readonly<Record<FeedbackKind, FeedbackDef>> = {
  tap: { sound: 'tap', haptic: 'tap' },
  select: { sound: 'tap', haptic: 'select' },
  confirm: { sound: 'confirm', haptic: 'confirm' },
  cancel: { sound: 'cancel', haptic: 'cancel' },
  error: { sound: 'error', haptic: 'error' },
  // No sound of its own: a warning arrives with a card or a toast that has one.
  warning: { sound: 'toast', haptic: 'warning' },
  coin: { sound: 'coin', haptic: 'coin' },
  goal: { sound: 'goal', haptic: 'goal' },
  open: { sound: 'sheetOpen', haptic: 'open' },
  close: { sound: 'sheetClose', haptic: 'close' },
  toast: { sound: 'toast', haptic: null },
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
