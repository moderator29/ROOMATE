/**
 * Who he may say hello to, held for a beat after they have walked by.
 *
 * A flatmate on his way past is in reach for a second or two. The key said
 * "Say hello" until he was a centimetre too far, so a press already on its
 * way down landed on nothing, or on another key: a hello could be missed, and
 * the slower the phone the more often. The pair chips have always been held
 * like this (`PAIR.lingerMs`).
 */

import { PAIR, type CharacterId } from '@roomate/content';

export interface Strangers {
  /** Who the key may offer now: in reach first, then those held. */
  readonly offered: readonly CharacterId[];
  /** When each was last in reach, on the page's clock. */
  readonly seenAt: ReadonlyMap<CharacterId, number>;
}

export const NO_STRANGERS: Strangers = { offered: [], seenAt: new Map() };

export function strangersNow(
  last: Strangers,
  inReach: readonly CharacterId[],
  met: ReadonlySet<CharacterId>,
  nowMs: number,
): Strangers {
  const held = [...last.seenAt].filter(
    ([id, at]) => !inReach.includes(id) && !met.has(id) && nowMs - at < PAIR.lingerMs,
  );
  return {
    offered: [...inReach, ...held.map(([id]) => id)],
    seenAt: new Map([...inReach.map((id) => [id, nowMs] as const), ...held]),
  };
}
