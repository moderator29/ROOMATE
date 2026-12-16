/**
 * Whether an element has come into view, once. Sections use it to start
 * their entrance the first time they are reached; it never un-reveals, so
 * scrolling back up does not replay a film the reader has seen.
 */

import { useEffect, useRef, useState, type RefObject } from 'react';

export function useInView<T extends Element>(
  margin = '0px 0px -12% 0px',
): readonly [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (node === null || seen) return;
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const watcher = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          watcher.disconnect();
        }
      },
      { rootMargin: margin },
    );
    watcher.observe(node);
    return () => {
      watcher.disconnect();
    };
  }, [margin, seen]);
  return [ref, seen] as const;
}
