/**
 * Listens for the zoom gesture on the canvas and keeps the ladder position
 * in a ref.
 *
 * A ref, not state: the camera reads it every frame, and a pinch would
 * otherwise re-render the whole scene sixty times a second.
 *
 * The listeners sit on the canvas itself, so a thumb on the joystick — which
 * is a DOM overlay beside the canvas, not inside it — is never seen here. A
 * single touch on the canvas is ignored too: only two fingers are a pinch,
 * which is what keeps the camera and the stick out of each other's way.
 *
 * Desktop adds the wheel, a trackpad pinch, and the plus and minus keys,
 * which step a whole level at a time.
 */

import { useEffect, useRef } from 'react';
import {
  clampPosition,
  pinchFingers,
  positionFromPinch,
  positionFromWheel,
  touchSpan,
} from './zoomGesture.ts';
import { isTyping } from './typing.ts';
import { inputSuspended, onRest } from './lifecycle.ts';
import { oursToMove } from './oursToMove.ts';

/** Where the player has put the camera on the ladder, and whether they are moving it. */
export interface ZoomGesture {
  /** The live position: 0 is the close-up, 1 the whole flat, up from there. */
  position: number;
  /** True while fingers are down, so the rig knows not to settle yet. */
  gesturing: boolean;
  /** Bumped whenever the player moves it, so the rig can settle afterwards. */
  movedAt: number;
}

/**
 * @param element the canvas to listen on
 * @param topIndex how far up the ladder the world can currently be seen
 * @param enabled off for the dev views, which frame themselves
 */
export function useZoomGesture(
  element: HTMLElement | null,
  topIndex: () => number,
  enabled = true,
): { readonly current: ZoomGesture } {
  const gesture = useRef<ZoomGesture>({ position: 0, gesturing: false, movedAt: 0 });

  useEffect(() => {
    if (element === null || !enabled) return;
    const state = gesture.current;

    /** The span and the position the pinch in flight started from. */
    let startSpan = 0;
    let startPosition = 0;

    const moved = (position: number): void => {
      state.position = position;
      state.movedAt = performance.now();
    };

    const onWheel = (event: WheelEvent): void => {
      // The game screen never scrolls or page-zooms (CLAUDE.md section 3).
      event.preventDefault();
      moved(positionFromWheel(state.position, event.deltaY, event.ctrlKey, topIndex()));
    };

    /*
     * Only the fingers that landed on the canvas are counted. `touches` is
     * every finger on the glass, so a thumb on the stick and one finger
     * turning the camera were two touches, and the gap between them was read
     * as a pinch: the camera zoomed while the player walked and looked round.
     */
    const onTouchStart = (event: TouchEvent): void => {
      const fingers = pinchFingers([...event.targetTouches]);
      if (fingers === null) {
        startSpan = 0;
        state.gesturing = false;
        return;
      }
      startSpan = touchSpan(fingers);
      startPosition = state.position;
      state.gesturing = true;
    };

    const onTouchMove = (event: TouchEvent): void => {
      if (startSpan === 0) return;
      const fingers = pinchFingers([...event.targetTouches]);
      if (fingers === null) return;
      moved(positionFromPinch(startPosition, startSpan, touchSpan(fingers), topIndex()));
    };

    const onTouchEnd = (): void => {
      startSpan = 0;
      state.gesturing = false;
    };
    const stopRest = onRest(onTouchEnd);

    /** A whole level at a time, for a keyboard. */
    const onKey = (event: KeyboardEvent): void => {
      if (inputSuspended()) return;
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      const step = event.key === '+' || event.key === '=' ? -1 : event.key === '-' ? 1 : 0;
      if (step === 0) return;
      moved(clampPosition(Math.round(state.position) + step, topIndex()));
    };

    element.addEventListener('wheel', onWheel, { passive: false });
    element.addEventListener('touchstart', onTouchStart, { passive: true });
    element.addEventListener('touchmove', onTouchMove, { passive: true });
    const letGo = oursToMove(element);
    element.addEventListener('touchend', onTouchEnd, { passive: true });
    element.addEventListener('touchcancel', onTouchEnd, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      stopRest();
      letGo();
      element.removeEventListener('wheel', onWheel);
      element.removeEventListener('touchstart', onTouchStart);
      element.removeEventListener('touchmove', onTouchMove);
      element.removeEventListener('touchend', onTouchEnd);
      element.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('keydown', onKey);
    };
  }, [element, enabled, topIndex]);

  return gesture;
}
