/**
 * Whether the objective stands open. Something new, a job or a step of one
 * done, opens it once; it folds by itself, and the player may open it again.
 */

import { useEffect, useState } from 'react';

/** How long news stands open before it folds to its line. */
export const NEWS_MS = 4000;

/** When each piece of news was first shown on this visit. */
const firstShown = new Map<string, number>();

/**
 * Timed from when the news was first shown and never from this mount: a card
 * drawn again part-way (another route and back, a strict double mount) starts
 * a fresh timer for what is left, and one drawn again later stays folded.
 */
export function useNewsOpen(
  news: string | null,
): [open: boolean, setOpen: React.Dispatch<React.SetStateAction<boolean>>] {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (news === null) {
      setOpen(false);
      return;
    }
    const now = performance.now();
    const since = firstShown.get(news) ?? now;
    firstShown.set(news, since);
    const left = since + NEWS_MS - now;
    if (left <= 0) {
      setOpen(false);
      return;
    }
    setOpen(true);
    const timer = setTimeout(() => {
      setOpen(false);
    }, left);
    return () => {
      clearTimeout(timer);
    };
  }, [news]);
  return [open, setOpen];
}
