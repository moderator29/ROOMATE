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

/**
 * A short screen: a phone held sideways, which is the game's main target.
 * 390 pixels of height is less than half what the portrait layouts were
 * drawn against, so the shell answers it by moving the navigation off the
 * bottom edge and onto a side rail, tightening the type scale, and turning
 * every sheet into a side sheet.
 *
 * Height rather than width, because height is what ran out. The same 560px
 * is written in styles/tokens.css, Screen.module.css, TabBar.module.css and
 * Sheet.module.css, each pointing back at this line.
 */
export const SHORT_QUERY = '(max-height: 560px)';

export function useIsShort(): boolean {
  return useMediaQuery(SHORT_QUERY);
}

/**
 * The phone is upright. True only on a screen narrow enough to be a phone or
 * a small tablet: a desktop window dragged tall is not a phone to be turned.
 */
export const UPRIGHT_QUERY = '(orientation: portrait) and (max-width: 860px)';

export function useIsUpright(): boolean {
  return useMediaQuery(UPRIGHT_QUERY);
}
