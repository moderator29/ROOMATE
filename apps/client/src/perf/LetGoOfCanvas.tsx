/**
 * Goes in a world's canvas, once, and outside anything keyed by the place:
 * when the canvas is taken down, everything drawn lets go of its renderer
 * (`letGo.ts`). A layout effect, because it has to run before the renderer
 * itself is ended and before the next canvas has drawn anything.
 */

import { useLayoutEffect } from 'react';
import { letGoOfDrawn } from './letGo.ts';

export function LetGoOfCanvas(): null {
  useLayoutEffect(
    () => () => {
      letGoOfDrawn();
    },
    [],
  );
  return null;
}
