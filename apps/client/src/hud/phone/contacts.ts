/**
 * Who the phone can message, and whether they are there.
 *
 * The founder, 14 December: "I should see when a friend in online", and the
 * rule that comes with it: *do not display fake live status*. So presence is
 * read where it is decided and nowhere else:
 *
 * - **Players** come from the game server's own list of who is in this flat.
 *   Connected is online; still in the flat but with the connection dropped is
 *   away; not in the flat at all is offline. A phone cannot see a player in
 *   another flat yet, so it does not pretend to.
 * - **The cast** come from the running flat: a roommate the simulation has
 *   asleep is asleep, and reads your message when the simulation wakes him.
 *
 * Pure, so the rules are tested without a server or a flat.
 */

import { CHARACTERS, GOAL_LABEL, type CharacterId } from '@roomate/content';
import { contactKind, type ContactKey, type PhoneThread } from '@roomate/sim';

export type Presence = 'online' | 'away' | 'asleep' | 'offline';

export interface Contact {
  readonly key: ContactKey;
  readonly name: string;
  /** The raccoon to draw, when the phone knows it. */
  readonly characterId: CharacterId | null;
  readonly presence: Presence;
  /** What a roommate is doing right now, from the flat. Null for players. */
  readonly doing: string | null;
}

export interface CastFact {
  readonly id: CharacterId;
  readonly name: string;
  readonly doing: string;
}

export interface PlayerFact {
  readonly sessionId: string;
  readonly name: string;
  readonly characterId: CharacterId;
  readonly connected: boolean;
  readonly isYou: boolean;
}

/** Presence of one roommate, off what the flat says he is doing. */
export function castPresence(doing: string): Presence {
  /* The flat says what, then where: "Asleep · Bedroom". */
  return doing.startsWith(GOAL_LABEL.sleep) ? 'asleep' : 'online';
}

/**
 * Everyone the phone knows: the cast in the flat, the players here, and
 * anybody an old thread is with who is no longer around (offline).
 */
export function buildContacts(
  cast: readonly CastFact[],
  players: readonly PlayerFact[],
  threads: readonly PhoneThread[],
  names: Readonly<Record<string, string>>,
): readonly Contact[] {
  const out = new Map<ContactKey, Contact>();
  for (const mate of cast) {
    const key: ContactKey = `cast:${mate.id}`;
    out.set(key, {
      key,
      name: mate.name,
      characterId: mate.id,
      presence: castPresence(mate.doing),
      doing: castPresence(mate.doing) === 'asleep' ? null : mate.doing,
    });
  }
  for (const player of players) {
    if (player.isYou) continue;
    const key: ContactKey = `player:${player.sessionId}`;
    out.set(key, {
      key,
      name: player.name,
      characterId: player.characterId,
      presence: player.connected ? 'online' : 'away',
      doing: null,
    });
  }
  for (const thread of threads) {
    for (const key of thread.members) {
      if (out.has(key)) continue;
      out.set(key, {
        key,
        name: names[key] ?? fallbackName(key),
        characterId: contactKind(key) === 'cast' ? knownCharacter(key.slice(5)) : null,
        presence: 'offline',
        doing: null,
      });
    }
  }
  return [...out.values()];
}

function knownCharacter(id: string): CharacterId | null {
  return CHARACTERS.find((character) => character.id === id)?.id ?? null;
}

function fallbackName(key: ContactKey): string {
  if (contactKind(key) === 'player') return 'A player';
  return CHARACTERS.find((character) => character.id === key.slice(5))?.name ?? 'A roommate';
}

/** Whether a message to this contact can reach them now. */
export function canReach(contact: Contact): boolean {
  if (contactKind(contact.key) === 'cast') return contact.presence !== 'offline';
  return contact.presence === 'online';
}
