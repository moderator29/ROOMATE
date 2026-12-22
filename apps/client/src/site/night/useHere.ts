/**
 * Whether a scene is close enough to fetch, which it stays, and whether it
 * is on the screen this minute, which is when it may move.
 */

import { useEffect, useRef, useState, type RefObject } from 'react';

export interface Here<T extends Element> {
  readonly ref: RefObject<T | null>;
  readonly near: boolean;
  readonly here: boolean;
}

export function useHere<T extends Element>(): Here<T> {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  const [here, setHere] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (node === null) return undefined;
    const soon = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setNear(true);
        soon.disconnect();
      },
      { rootMargin: '100% 0px' },
    );
    const now = new IntersectionObserver((entries) => {
      setHere(entries.at(-1)?.isIntersecting ?? false);
    });
    soon.observe(node);
    now.observe(node);
    return () => {
      soon.disconnect();
      now.disconnect();
    };
  }, []);
  return { ref, near, here };
}
