/**
 * Behind `?debug=1` only: `playerlate=2500` brings the player's raccoon in
 * that many milliseconds after the place he stands in. The camera then
 * mounts first and draws without him, as it does on a slow line, so what
 * must not depend on who mounted first can be checked. Otherwise his
 * raccoon, and nothing else.
 */

import { useEffect, useState, type ReactNode } from 'react';
import { debugEnabled } from './stats.ts';

const LATE_MS =
  typeof window !== 'undefined' && debugEnabled()
    ? Number(new URLSearchParams(window.location.search).get('playerlate') ?? '0')
    : 0;

export function LatePlayer({ children }: { readonly children: ReactNode }): ReactNode {
  const [here, setHere] = useState(!(LATE_MS > 0));
  useEffect(() => {
    if (here) return;
    const timer = window.setTimeout(() => {
      setHere(true);
    }, LATE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [here]);
  return here ? children : null;
}
