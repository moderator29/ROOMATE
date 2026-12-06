/**
 * Player settings the HUD's stylesheet needs, reflected onto the document.
 *
 * One setting so far: which thumb holds the stick. The stick is placed by
 * the input layer from `settings.stickSide`, and the action cluster has to
 * move out of its way — a left-handed player gets the stick bottom right and
 * the actions bottom left. CSS cannot read a store, so the choice is written
 * as `data-stick` on the document and `hud.module.css` mirrors from there.
 *
 * It renders nothing.
 */

import { useEffect } from 'react';
import { useProfile } from '../state/profile.ts';

export function HudFlags(): null {
  const stickSide = useProfile((state) => state.settings.stickSide);

  useEffect(() => {
    document.documentElement.dataset.stick = stickSide;
    return () => {
      delete document.documentElement.dataset.stick;
    };
  }, [stickSide]);

  return null;
}
