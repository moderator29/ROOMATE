/**
 * Who an actor id is: the player or somebody else, and their name in words.
 * The engine hands the screens ids only: `local` for the player in a solo
 * flat, his session id in a shared one, a character id for a flatmate.
 */

import { CHARACTERS, t } from '@roomate/content';
import { useGameStore } from '../game/store.ts';
import { useNetStore } from '../net/store.ts';
import { SOLO_PLAYER } from '../game/soloComedy.ts';

export function isSelf(actorId: string): boolean {
  if (actorId === SOLO_PLAYER) return true;
  const online = useNetStore.getState().selfId;
  return online !== '' && actorId === online;
}

export function actorName(actorId: string): string {
  if (isSelf(actorId)) return t('comedy.you');
  const mate = useGameStore.getState().roommates.find((one) => one.id === actorId);
  if (mate !== undefined) return mate.name;
  return CHARACTERS.find((one) => one.id === actorId)?.name ?? '';
}
