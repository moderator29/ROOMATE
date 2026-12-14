/**
 * Which context theme is live: the place the player is in, unless an
 * activity has the screen (the phone out, a story beat, a counter).
 *
 * The place gives the base theme (`themeForPlace`, packages/content). An
 * activity pushes an override with `useActivityTheme` and takes it off
 * when it ends; the newest override wins. `ContextTheme.tsx` writes the
 * answer on the document, and the stylesheets blend to it.
 *
 * For other lanes: read the theme with `useContextTheme()` (for example to
 * pick a sign colour in the scene), and claim it for an activity with
 * `useActivityTheme('phone', open)`.
 */

import { useEffect, useId } from 'react';
import { create } from 'zustand';
import { CHOICE_STYLE, themeForPlace, type ChoiceStyle, type ContextThemeId } from '@roomate/content';
import { usePlace } from '../world/place/placeStore.ts';
import { purposeOfId } from '../map/placePurpose.ts';

interface Claim {
  readonly key: string;
  readonly theme: ContextThemeId;
}

interface ActivityThemes {
  readonly claims: readonly Claim[];
  readonly claim: (key: string, theme: ContextThemeId) => void;
  readonly release: (key: string) => void;
}

const useActivityThemes = create<ActivityThemes>((set) => ({
  claims: [],
  claim: (key, theme) => {
    set((state) => ({
      claims: [...state.claims.filter((c) => c.key !== key), { key, theme }],
    }));
  },
  release: (key) => {
    set((state) => ({ claims: state.claims.filter((c) => c.key !== key) }));
  },
}));

/** The theme of a place, by its id. */
export function themeOfPlace(placeId: string): ContextThemeId {
  return themeForPlace(placeId, purposeOfId(placeId));
}

/**
 * The live context theme. Outside the game (menus, the map) the shell has
 * no place mounted that means anything, so callers there pass `brand`.
 */
export function useContextTheme(): ContextThemeId {
  const place = usePlace((s) => s.place);
  const claims = useActivityThemes((s) => s.claims);
  const top = claims[claims.length - 1];
  return top === undefined ? themeOfPlace(place) : top.theme;
}

/** How a choice list should look in the live theme. */
export function useChoiceStyle(): ChoiceStyle {
  return CHOICE_STYLE[useContextTheme()];
}

/** While `active`, this activity's theme has the screen. */
export function useActivityTheme(theme: ContextThemeId, active: boolean): void {
  const key = useId();
  useEffect(() => {
    if (!active) return;
    const store = useActivityThemes.getState();
    store.claim(key, theme);
    return () => {
      useActivityThemes.getState().release(key);
    };
  }, [key, theme, active]);
}
