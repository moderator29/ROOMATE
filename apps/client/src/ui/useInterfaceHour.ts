import { useEffect } from 'react';
import type { DayPhase } from '@roomate/content';
import { useResting } from './leaving.ts';

/**
 * The interface at night (IDENTITY.md §6).
 *
 * The world's hour is written on the document as `data-hour`, and
 * `styles/identity.css` redefines the neutral glass for the night: deeper,
 * cooler and more see-through, so the lit windows and street lamps of the
 * night scene show through the controls and the two read as one look. The
 * family's own state transitions carry the change, so dusk eases in rather
 * than switching.
 *
 * Mounted by the in-world HUDs, which already follow the sim clock. Off the
 * HUD (menus, the title) there is no hour, and the day look is the default.
 */
export function useInterfaceHour(phase: DayPhase): void {
  const resting = useResting();
  useEffect(() => {
    if (resting) return;
    document.documentElement.dataset.hour = phase;
    return () => {
      delete document.documentElement.dataset.hour;
    };
  }, [phase, resting]);
}
