/**
 * Play the sound of something that happened (`GAME_EVENT_SOUNDS`).
 *
 * Lanes call this from the place the event is known to be real (a server
 * event, a world timer, a confirmed transaction), never from a button's
 * handler: controls stay silent and buzz instead (`ui/feedback.ts`). The
 * table in content decides the sound and its level; coins, goals and the
 * day's grade duck the music for a moment (`ACCENT_SOUNDS`).
 */

import { GAME_EVENT_SOUNDS, type GameEvent } from '@roomate/content';
import { playSound } from './bus.ts';

export function playEvent(event: GameEvent): void {
  const { sound, gain } = GAME_EVENT_SOUNDS[event];
  playSound(sound, { gain });
}
