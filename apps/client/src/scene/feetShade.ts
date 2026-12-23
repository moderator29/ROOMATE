/**
 * How dark the soft shade under everybody's feet is where they are.
 *
 * Out of doors and in a sunlit room a light throws his shadow as well, and
 * the shade only joins him to it (`REST.seat.feet.shadow`). A home lit by its
 * own lamps has no other shadow of him, so it asks for a darker one. It used
 * to lay that itself, one patch for each body, before the body was drawn: it
 * lay where he had been a frame ago (23 December).
 */

import { useEffect } from 'react';
import { REST } from '@roomate/content';

export const feetShade: { dark: number } = { dark: REST.seat.feet.shadow.opacity };

/** Makes the shade under everybody's feet this dark for as long as the home that asks is up. */
export function useFeetShade(dark: number): void {
  useEffect(() => {
    const before = feetShade.dark;
    feetShade.dark = dark;
    return () => {
      feetShade.dark = before;
    };
  }, [dark]);
}
