/**
 * Player settings the HUD's stylesheet needs, reflected onto the document.
 *
 * Two things so far. Which thumb holds the stick: it is placed by
 * the input layer from `settings.stickSide`, and the action cluster has to
 * move out of its way — a left-handed player gets the stick bottom right and
 * the actions bottom left. CSS cannot read a store, so the choice is written
 * as `data-stick` on the document and `hud.module.css` mirrors from there.
 *
 * And which contextual control the flat is drawing. The panel is deeper than
 * the action button it stands in for, so on a tablet and on a desktop the
 * two rungs above it — the actions wheel and the ways out — move up to make
 * room. Those two live in two other stylesheets, so the choice is written
 * here as `data-panel` and both mirror from it.
 *
 * It renders nothing.
 */

import { useEffect } from 'react';
import { useResting } from '../ui/leaving.ts';
import { useProfile } from '../state/profile.ts';

export interface HudFlagsProps {
  /** True while the contextual panel holds the bottom rung. */
  readonly panel: boolean;
}

export function HudFlags({ panel }: HudFlagsProps): null {
  const resting = useResting();
  useEffect(() => {
    if (resting) return;
    if (panel) document.documentElement.dataset.panel = 'on';
    return () => {
      delete document.documentElement.dataset.panel;
    };
  }, [panel, resting]);

  return null;
}

/**
 * Which side the stick is on, as `data-stick`. It goes with the stick, not
 * with the flat's HUD: out of doors there is no HUD, and the keys and pills
 * there still have to keep to the other thumb.
 */
export function StickFlag(): null {
  const stickSide = useProfile((state) => state.settings.stickSide);

  const resting = useResting();
  useEffect(() => {
    if (resting) return;
    document.documentElement.dataset.stick = stickSide;
    return () => {
      delete document.documentElement.dataset.stick;
    };
  }, [stickSide, resting]);

  return null;
}
