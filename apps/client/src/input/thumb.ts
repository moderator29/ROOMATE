/**
 * Whether a thumb is on the stick, for a card that would open under it.
 *
 * A question can land at any moment, along the edge the stick stands on. One
 * that opened there took the stick out from under a walking thumb, and the
 * next push was an answer. So it waits: until the thumb has lifted, and a
 * beat longer, because a walk is many pushes and not one.
 */

import { create } from 'zustand';

/** How long after a lift the thumb still counts as walking, in milliseconds. */
export const THUMB_REST_MS = 400;

export const useThumb = create<{ readonly walking: boolean }>(() => ({ walking: false }));

let resting: ReturnType<typeof setTimeout> | null = null;

/** Said by the stick, whenever it is taken or let go. */
export function thumbOnStick(held: boolean): void {
  const { walking } = useThumb.getState();
  if (held) {
    if (resting !== null) clearTimeout(resting);
    resting = null;
    if (!walking) useThumb.setState({ walking: true });
    return;
  }
  if (!walking || resting !== null) return;
  resting = setTimeout(() => {
    resting = null;
    useThumb.setState({ walking: false });
  }, THUMB_REST_MS);
}
