import { useEffect, useState } from 'react';

/** Subscribe to a media query. Re-renders when it starts or stops matching. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const list = window.matchMedia(query);
    const update = (): void => {
      setMatches(list.matches);
    };
    update();
    list.addEventListener('change', update);
    return () => {
      list.removeEventListener('change', update);
    };
  }, [query]);

  return matches;
}

/** The one breakpoint the shell switches layout on: phone below, room above. */
export const WIDE_QUERY = '(min-width: 768px)';

export function useIsWide(): boolean {
  return useMediaQuery(WIDE_QUERY);
}

/**
 * The second step of the same scale: a tablet turned sideways or a laptop.
 * Past here the shell stops being a column with a thumb bar under it and
 * becomes a side rail with two columns of content beside it.
 *
 * Media queries cannot read a custom property, so this width is written out
 * in both places it is needed and nowhere else: here, and once in
 * Screen.module.css and TabBar.module.css, each pointing back at this line.
 */
export const ROOM_QUERY = '(min-width: 1000px)';

export function useIsRoomy(): boolean {
  return useMediaQuery(ROOM_QUERY);
}
