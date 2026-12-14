/**
 * The contact list off the running game: the flat's cast from the game
 * store, the players here from the server's list, old threads from the
 * phone. `contacts.ts` decides; this only reads.
 */

import { useEffect, useMemo } from 'react';
import { useGameStore } from '../../game/store.ts';
import { useNetStore } from '../../net/store.ts';
import { usePhoneBook } from '../../state/phoneBook.ts';
import { buildContacts, type Contact } from './contacts.ts';

export function useContacts(): readonly Contact[] {
  const cast = useGameStore((s) => s.roommates);
  const players = useNetStore((s) => s.roommates);
  const threads = usePhoneBook((s) => s.book.threads);
  const names = usePhoneBook((s) => s.names);
  const rememberName = usePhoneBook((s) => s.rememberName);

  /* A player's name is kept with the thread, so it still says who it was after they leave. */
  useEffect(() => {
    for (const player of players) {
      if (!player.isYou) rememberName(`player:${player.sessionId}`, player.name);
    }
  }, [players, rememberName]);

  return useMemo(
    () =>
      buildContacts(
        cast.map((mate) => ({ id: mate.id, name: mate.name, doing: mate.doing })),
        players.map((player) => ({
          sessionId: player.sessionId,
          name: player.name,
          characterId: player.characterId,
          connected: player.connected,
          isYou: player.isYou,
        })),
        threads,
        names,
      ),
    [cast, players, threads, names],
  );
}
