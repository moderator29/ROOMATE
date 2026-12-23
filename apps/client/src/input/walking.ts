/**
 * Whether he is being walked right now, for a card that would open over it.
 *
 * A question can land at any moment, along the edge the stick stands on. One
 * that opened there took the stick out from under a walking thumb, and the
 * next push was an answer; a held key it stopped dead. So it waits: until
 * the thumb has lifted and the keys are up, and a beat longer, because a
 * walk is many pushes and not one.
 */

import { create } from 'zustand';

/** What can be held to walk with. */
export type WalksWith = 'stick' | 'keys';

/** How long after letting go it still counts as walking, in milliseconds. */
export const WALK_REST_MS = 400;

export const useWalking = create<{ readonly walking: boolean }>(() => ({ walking: false }));

const holding = new Set<WalksWith>();
let resting: ReturnType<typeof setTimeout> | null = null;

/** Said by the stick and by the keys, whenever they are taken or let go. */
export function heldToWalk(by: WalksWith, held: boolean): void {
  if (held) holding.add(by);
  else holding.delete(by);
  const { walking } = useWalking.getState();
  if (holding.size > 0) {
    if (resting !== null) clearTimeout(resting);
    resting = null;
    if (!walking) useWalking.setState({ walking: true });
    return;
  }
  if (!walking || resting !== null) return;
  resting = setTimeout(() => {
    resting = null;
    useWalking.setState({ walking: false });
  }, WALK_REST_MS);
}
