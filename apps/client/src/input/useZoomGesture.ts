/**
 * Listens for the zoom gesture on the canvas and keeps a multiplier in a ref.
 *
 * A ref, not state: the camera reads it every frame, and a pinch would
 * otherwise re-render the whole scene sixty times a second.
 *
 * The listeners sit on the canvas itself, so a thumb on the joystick — which
 * is a DOM overlay beside the canvas, not inside it — is never seen here. A
 * single touch on the canvas is ignored too: only two fingers are a pinch.
 */

import { useEffect, useRef } from 'react';
import { scaleFromPinch, scaleFromWheel, touchSpan } from './zoomGesture.ts';

/** The live multiplier on the camera's distance. 1 is the framing as given. */
export type ZoomScaleRef = { readonly current: number };

export function useZoomGesture(element: HTMLElement | null, enabled = true): ZoomScaleRef {
  const scale = useRef(1);

  useEffect(() => {
    if (element === null || !enabled) return;

    /** The span and the multiplier the pinch in flight started from. */
    let startSpan = 0;
    let startScale = 1;

    const onWheel = (event: WheelEvent): void => {
      // The game screen never scrolls or page-zooms (CLAUDE.md section 3).
      event.preventDefault();
      scale.current = scaleFromWheel(scale.current, event.deltaY, event.ctrlKey);
    };

    const onTouchStart = (event: TouchEvent): void => {
      if (event.touches.length !== 2) {
        startSpan = 0;
        return;
      }
      startSpan = touchSpan([...event.touches]);
      startScale = scale.current;
    };

    const onTouchMove = (event: TouchEvent): void => {
      if (event.touches.length !== 2 || startSpan === 0) return;
      event.preventDefault();
      scale.current = scaleFromPinch(startScale, startSpan, touchSpan([...event.touches]));
    };

    const onTouchEnd = (): void => {
      startSpan = 0;
    };

    element.addEventListener('wheel', onWheel, { passive: false });
    element.addEventListener('touchstart', onTouchStart, { passive: true });
    element.addEventListener('touchmove', onTouchMove, { passive: false });
    element.addEventListener('touchend', onTouchEnd, { passive: true });
    element.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      element.removeEventListener('wheel', onWheel);
      element.removeEventListener('touchstart', onTouchStart);
      element.removeEventListener('touchmove', onTouchMove);
      element.removeEventListener('touchend', onTouchEnd);
      element.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [element, enabled]);

  return scale;
}
