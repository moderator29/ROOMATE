/** While the first scene of a new life plays the keys are away and the stick is at rest. */

import { useEffect } from 'react';
import { useInputHold } from '../input/useInputHold.ts';
import { useOpening } from '../state/opening.ts';
import { useHudHidden } from './hudHidden.ts';

export function useOpeningScene(): void {
  const running = useOpening((s) => s.running);
  useInputHold(running);
  useEffect(() => {
    if (!running) return;
    useHudHidden.setState({ hidden: true });
    return () => {
      useHudHidden.getState().show();
    };
  }, [running]);
}
