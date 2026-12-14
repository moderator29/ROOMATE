/**
 * Writes the live context theme on the document, so every stylesheet can
 * blend to it: `html[data-theme]` and `html[data-choice]`, with the blend's
 * length from content. Mounted once, inside the game. It renders nothing.
 */

import { useEffect } from 'react';
import { CHOICE_STYLE, THEME_BLEND_MS } from '@roomate/content';
import { prefersReducedMotion } from '../ui/useReducedMotion.ts';
import { useContextTheme } from './contextTheme.ts';

export function ContextTheme(): null {
  const theme = useContextTheme();

  useEffect(() => {
    const root = document.documentElement;
    const blend = prefersReducedMotion() ? 0 : THEME_BLEND_MS;
    root.style.setProperty('--theme-blend', `${String(blend)}ms`);
    root.dataset.theme = theme;
    root.dataset.choice = CHOICE_STYLE[theme];
  }, [theme]);

  useEffect(
    () => () => {
      const root = document.documentElement;
      delete root.dataset.theme;
      delete root.dataset.choice;
      root.style.removeProperty('--theme-blend');
    },
    [],
  );

  return null;
}
