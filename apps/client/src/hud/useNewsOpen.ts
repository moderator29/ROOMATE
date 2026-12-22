/**
 * Whether the objective stands open. Something new, a job or a step of one
 * done, opens it once; it folds by itself, and the player may open it again.
 */

import { useEffect, useState } from 'react';
import { create } from 'zustand';

/** How long news stands open before it folds to its line. */
export const NEWS_MS = 4000;

/** How long one the player opened himself stands before it folds too. */
const READ_MS = 8000;

/** The one piece of news standing now: the next waits until it has folded. */
const useFloor = create<{ readonly news: string | null }>(() => ({ news: null }));

function leaveFloor(news: string): void {
  if (useFloor.getState().news === news) useFloor.setState({ news: null });
}

/** When each piece of news was first shown on this visit. */
const firstShown = new Map<string, number>();

/**
 * Timed from when the news was first shown and never from this mount: a card
 * drawn again part-way (another route and back, a strict double mount) starts
 * a fresh timer for what is left, and one drawn again later stays folded.
 */
export function useNewsOpen(
  news: string | null,
  newsMs = NEWS_MS,
): [open: boolean, setOpen: React.Dispatch<React.SetStateAction<boolean>>] {
  const [open, setOpen] = useState(false);
  const taken = useFloor((s) => s.news !== null && s.news !== news);
  useEffect(() => {
    if (news === null) {
      setOpen(false);
      return;
    }
    /* Read again here: another piece may have taken the floor in this very draw. */
    const standing = useFloor.getState().news;
    if (standing !== null && standing !== news) return;
    const now = performance.now();
    const since = firstShown.get(news) ?? now;
    firstShown.set(news, since);
    const left = since + newsMs - now;
    if (left <= 0) {
      setOpen(false);
      return;
    }
    useFloor.setState({ news });
    setOpen(true);
    const timer = setTimeout(() => {
      setOpen(false);
      leaveFloor(news);
    }, left);
    return () => {
      clearTimeout(timer);
      leaveFloor(news);
    };
  }, [news, newsMs, taken]);

  /* Never left standing over the room: whoever opened it, it folds. */
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      setOpen(false);
    }, READ_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [open]);
  return [open, setOpen];
}
