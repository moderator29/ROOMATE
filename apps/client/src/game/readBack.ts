/** Things that are read: what they say, and what has nothing new to say yet. */

import { READ_AGAIN_MINUTES, READ_BACK } from '@roomate/content';
import { pick, type Interactable, type RngState } from '@roomate/sim';

/** Interaction id to the sim minute it was last read. */
export type ReadAt = ReadonlyMap<string, number>;

/** The line he reads, or null for a thing with nothing written on it. */
export function readLine(
  rng: RngState,
  interactionId: string,
): { readonly rng: RngState; readonly line: string } | null {
  const rolled = pick(rng, READ_BACK[interactionId] ?? []);
  return rolled.value === undefined ? null : { rng: rolled.state, line: rolled.value };
}

/** What is still worth offering: nothing he has only just read. */
export function unread(
  found: readonly Interactable[],
  readAt: ReadAt,
  minute: number,
): readonly Interactable[] {
  if (readAt.size === 0) return found;
  return found.flatMap((item) => {
    const interactions = item.interactions.filter(
      ({ id }) => minute - (readAt.get(id) ?? Number.NEGATIVE_INFINITY) >= READ_AGAIN_MINUTES,
    );
    if (interactions.length === item.interactions.length) return [item];
    return interactions.length === 0 ? [] : [{ ...item, interactions }];
  });
}
