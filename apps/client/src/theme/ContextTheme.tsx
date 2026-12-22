/**
 * Writes the live context theme on the document, so every stylesheet can
 * blend to it: `html[data-theme]`, with the blend's
 * length from content. Mounted once, inside the game. It renders nothing.
 */

import { useEffect } from 'react';
import { THEME_BLEND_MS } from '@roomate/content';
import { useResting } from '../ui/leaving.ts';
import { prefersReducedMotion } from '../ui/useReducedMotion.ts';
import { useContextTheme } from './contextTheme.ts';

export function ContextTheme(): null {
  const theme = useContextTheme();
  const resting = useResting();

  useEffect(() => {
    if (resting) return;
    const root = document.documentElement;
    const blend = prefersReducedMotion() ? 0 : THEME_BLEND_MS;
    root.style.setProperty('--theme-blend', `${String(blend)}ms`);
    root.dataset.theme = theme;
  }, [theme, resting]);

  useEffect(
    () => () => {
      const root = document.documentElement;
      delete root.dataset.theme;
      root.style.removeProperty('--theme-blend');
    },
    [resting],
  );

  return null;
}
