/**
 * Whether a card is asking the player something: a scene's choice, one of
 * the flat's own events, what came of it, or a finished clip. While one is, the keys rest,
 * the room's controls step aside and the picture frames him clear of it.
 *
 * Nothing is asked of him while he walks: the card opens where the stick is, so
 * it waits until the stick has been let go (`input/walking.ts`).
 */

import { useGameStore } from '../game/store.ts';
import { useWalking } from '../input/walking.ts';
import { useComedyView, type ClipState } from './useComedyView.ts';

/** The states of a clip that stand on a card. */
const SHOWN: ReadonlySet<ClipState['kind']> = new Set(['ready', 'failed']);

export function cardOwed(): boolean {
  if (useWalking.getState().walking) return false;
  const { pendingEvent, eventOutcome } = useGameStore.getState();
  const { choice, clip } = useComedyView.getState();
  return choice !== null || SHOWN.has(clip.kind) || pendingEvent !== null || eventOutcome !== null;
}

export function useCardOwed(): boolean {
  const comedy = useComedyView((s) => s.choice !== null || SHOWN.has(s.clip.kind));
  const event = useGameStore((s) => s.pendingEvent !== null || s.eventOutcome !== null);
  const walking = useWalking((s) => s.walking);
  return !walking && (comedy || event);
}
