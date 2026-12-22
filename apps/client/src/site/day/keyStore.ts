/**
 * Whether the last section's own Play key is on the screen. The dock's one
 * steps back while it is, so there is never more than one gold key.
 */

import { create } from 'zustand';

export const useLastKey = create<{ readonly shown: boolean }>(() => ({ shown: false }));

export function setLastKey(shown: boolean): void {
  if (useLastKey.getState().shown !== shown) useLastKey.setState({ shown });
}
