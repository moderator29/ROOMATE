/**
 * What time the street's traffic lights keep, lent to the guide.
 *
 * The street runs its own clock for the poles and the cars, so nobody outside
 * it can work the time out: `useSignalClock(signalClock)` beside that ref lends
 * it. Until somebody does, the guide does not say cross or wait at a light.
 */

import { useEffect } from 'react';

type SecondsRef = { readonly current: number };

let lent: SecondsRef | null = null;

/** Lends the clock; the function given back takes it away again. */
export function lendSignalClock(seconds: SecondsRef): () => void {
  lent = seconds;
  return () => {
    if (lent === seconds) lent = null;
  };
}

export function useSignalClock(seconds: SecondsRef): void {
  useEffect(() => lendSignalClock(seconds), [seconds]);
}

/** Signal seconds now, or null when no street has said. */
export function signalNow(): number | null {
  return lent?.current ?? null;
}
