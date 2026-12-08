/**
 * Stop rendering a canvas while the tab is hidden, and start again on return.
 *
 * `CLAUDE.md` section 3 asks for three things on a phone: the pixel ratio
 * capped at 2, lowered when the frame rate drops, and rendering paused when
 * the tab is hidden. `AdaptiveQuality` does all three, but it only lives in
 * the three big canvases — the flat, the street and the network harness.
 * The smaller player-facing canvases (the character studio, the kerbside
 * car, the block cutaway) had the cap and not the pause, so a phone left on
 * one of those screens kept drawing a scene nobody was looking at and kept
 * spending battery on it.
 *
 * This is the pause on its own, for a canvas that has no quality ladder to
 * climb: one component, mounted inside the canvas, with nothing else in it.
 *
 * It does not fight a canvas that drives its own frame loop: `resting` is
 * the mode to return to, so a `demand` canvas goes back to `demand` rather
 * than being woken into `always`.
 */

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';

export interface PauseWhenHiddenProps {
  /**
   * The frame loop to restore when the tab comes back. Pass the same value
   * the canvas was given: `demand` for a still card, `always` for a scene
   * that animates on its own.
   */
  readonly resting?: 'always' | 'demand';
}

export function PauseWhenHidden({ resting = 'always' }: PauseWhenHiddenProps): null {
  const setFrameloop = useThree((state) => state.setFrameloop);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const onVisibility = (): void => {
      if (document.visibilityState === 'hidden') {
        setFrameloop('never');
        return;
      }
      setFrameloop(resting);
      // A `demand` canvas needs one frame asked for, or it comes back blank
      // until something else happens to invalidate it.
      invalidate();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      setFrameloop(resting);
    };
  }, [setFrameloop, invalidate, resting]);

  return null;
}
