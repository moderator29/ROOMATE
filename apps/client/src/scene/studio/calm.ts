import { useState } from 'react';
import { prefersReducedMotion } from '../../ui/useReducedMotion.ts';

/**
 * True for a player who has asked for less motion, on the phone or in
 * Settings: a stage then holds still. Read once as the stage opens, so
 * nothing is asked of the page inside the render loop.
 */
export function useCalm(): boolean {
  const [calm] = useState(prefersReducedMotion);
  return calm;
}
