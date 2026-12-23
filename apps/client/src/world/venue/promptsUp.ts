/** How many of a place's own pills are up: a counter, a desk, a bed. The room's key steps aside for them. */

import { useEffect } from 'react';
import { create } from 'zustand';

export const usePrompts = create<{ readonly up: number }>(() => ({ up: 0 }));

/** Counts the pill calling this for as long as it is on the screen. */
export function useCountedPrompt(): void {
  useEffect(() => {
    usePrompts.setState(({ up }) => ({ up: up + 1 }));
    return () => {
      usePrompts.setState(({ up }) => ({ up: up - 1 }));
    };
  }, []);
}
