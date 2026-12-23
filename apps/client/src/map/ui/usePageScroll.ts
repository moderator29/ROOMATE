/**
 * Where a body that shows one page after another is scrolled to. A new page
 * opens at its top; the one page gone back to is found where it was left.
 * Without it the place he picked at the end of a long list opened with its
 * picture already scrolled away.
 */

import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';

export interface PageScroll {
  readonly body: RefObject<HTMLDivElement | null>;
  readonly onScroll: () => void;
}

/** `page` names what is shown; `home` is the page whose place is kept. */
export function usePageScroll(page: string, home: string): PageScroll {
  const body = useRef<HTMLDivElement | null>(null);
  const shown = useRef(page);
  const left = useRef(0);
  useLayoutEffect(() => {
    if (shown.current === page) return;
    shown.current = page;
    if (body.current !== null) body.current.scrollTop = page === home ? left.current : 0;
  }, [page, home]);
  const onScroll = useCallback(() => {
    if (shown.current === home && body.current !== null) left.current = body.current.scrollTop;
  }, [home]);
  return { body, onScroll };
}
