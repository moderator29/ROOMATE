/**
 * Who said it, in words. Read at the moment of drawing, so a player who
 * renames or leaves is shown as they are now.
 */

import { tc } from '@roomate/content';
import { useNetStore } from '../../net/store.ts';

/** The name to put on a line: theirs, or "You". */
export function nameOf(sessionId: string): string {
  const state = useNetStore.getState();
  if (sessionId === state.selfId) return tc('chat.you');
  return state.roommates.find((mate) => mate.sessionId === sessionId)?.name ?? '';
}

/** The words a voice note is shown with: how long it runs. */
export function voiceLabel(durationMs: number): string {
  return tc('chat.voice.line', { seconds: Math.max(1, Math.round(durationMs / 1000)) });
}
