/**
 * Light, and what decides it.
 *
 * The Den offers three answers and only two of them are a colour: `day` and
 * `night` pin the interface, and `flat` follows the flat. Following the flat
 * means the sim clock, not the device: the game's own evening is when the
 * lamps go on in Flat 3B, and an interface that went dark because the
 * player's phone said so would disagree with the room behind it.
 *
 * The resolved value is written to the document element, where
 * `styles/theme.css` swaps the tokens. Nothing else reads it.
 */

import { useEffect } from 'react';
import { clockPhase, type SimClock } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { useProfile, type ThemeChoice } from './profile.ts';

/** What the interface actually is, once the question has been answered. */
export type Theme = 'day' | 'night';

/**
 * The theme a choice resolves to on this sim clock.
 *
 * Evening counts as night: that is the hour the lamps come on, which is the
 * promise the Den's hint makes.
 */
export function themeFor(choice: ThemeChoice, clock: SimClock): Theme {
  if (choice === 'day') return 'day';
  if (choice === 'night') return 'night';
  const phase = clockPhase(clock);
  return phase === 'evening' || phase === 'night' ? 'night' : 'day';
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset['theme'] = theme;
}

/**
 * Keeps the document in step with the choice and the clock.
 *
 * The selector returns the resolved theme rather than the clock, so a store
 * that pushes a new minute many times a second only wakes this hook on the
 * two minutes of the day where the answer changes.
 */
export function useThemeEffect(): void {
  const choice = useProfile((s) => s.settings.theme);
  const theme = useGameStore((s) => themeFor(choice, s.clock));
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);
}
