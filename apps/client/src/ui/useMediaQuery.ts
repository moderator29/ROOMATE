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
 * A short screen: a phone held sideways. 390 pixels of height is less than
 * half what an upright phone has, so the shell answers it by moving the navigation off the
 * bottom edge and onto a side rail, tightening the type scale, and turning
 * every sheet into a side sheet.
 *
 * Height rather than width, because height is what ran out, and landscape
 * said out loud: a small phone held upright inside a browser's own bars is
 * under 560 pixels tall too, and it is not this. The same 560px
 * is written in styles/tokens.css, Screen.module.css, TabBar.module.css and
 * Sheet.module.css, each pointing back at this line.
 */
export const SHORT_QUERY = '(max-height: 560px) and (orientation: landscape)';

export function useIsShort(): boolean {
  return useMediaQuery(SHORT_QUERY);
}

/**
 * Taller than it is wide: a phone or a tablet held upright, the main way the
 * game is played. The stylesheets write the same query out, for the HUD's
 * arc (`hud/hud.module.css`) and for every sheet that stands on the bottom
 * edge there (`ui/SheetHandle.tsx`).
 */
export const UPRIGHT_QUERY = '(orientation: portrait)';

export function useIsUpright(): boolean {
  return useMediaQuery(UPRIGHT_QUERY);
}

/**
 * A small phone held upright. Its screen is the smallest the game is played
 * on, so the HUD draws its arc a size down and folds the reactions into the
 * actions wheel. The same query is in `styles/tokens.css`,
 * `hud/hud.module.css` and `ui/QuestCard.module.css`.
 */
export const SMALL_UPRIGHT_QUERY = '(orientation: portrait) and (max-width: 379px)';

export function useIsSmallUpright(): boolean {
  return useMediaQuery(SMALL_UPRIGHT_QUERY);
}

/**
 * The same small phone, turned by whoever holds it: the reactions fold into the
 * wheel here too. The same query is in `ui/QuestCard.module.css`.
 */
export const SMALL_SIDEWAYS_QUERY = '(orientation: landscape) and (max-height: 379px)';

export function useIsSmallSideways(): boolean {
  return useMediaQuery(SMALL_SIDEWAYS_QUERY);
}
