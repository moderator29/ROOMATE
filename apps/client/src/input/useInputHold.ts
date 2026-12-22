/**
 * Hold the controls at rest while a full-screen card is up (`lifecycle.ts`).
 * For anything that covers the game without being a `Sheet` or a `Modal`,
 * which already do this through the dismiss stack.
 */

import { useEffect } from 'react';
import { holdInput } from './lifecycle.ts';

export function useInputHold(open: boolean): void {
  useEffect(() => (open ? holdInput() : undefined), [open]);
}
