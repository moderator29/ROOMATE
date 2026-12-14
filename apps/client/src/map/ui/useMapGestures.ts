/**
 * Drag to pan, pinch or wheel to zoom: touch first, mouse on top.
 *
 * One pointer pans; two pinch about their midpoint, which stays under the
 * fingers. A press that moves less than a few pixels is a tap and reaches the
 * marker underneath; one that moves more is a drag and the click after it is
 * swallowed, so panning never opens a place by accident.
 */

import { useEffect, useRef } from 'react';
import type { CityPoint } from '@roomate/sim';

const TAP_SLOP_PX = 6;

export interface GestureHandlers {
  readonly pan: (dx: number, dz: number) => void;
  readonly zoom: (factor: number, at: CityPoint) => void;
  /** Any gesture began: a running camera animation should stop. */
  readonly interrupt: () => void;
}

export function useMapGestures(
  target: React.RefObject<HTMLElement | null>,
  handlers: GestureHandlers,
): void {
  const latest = useRef(handlers);
  latest.current = handlers;

  useEffect(() => {
    const element = target.current;
    if (element === null) return;
    const pointers = new Map<number, CityPoint>();
    let travelled = 0;
    let pinchGap = 0;

    const local = (event: PointerEvent | WheelEvent): CityPoint => {
      const box = element.getBoundingClientRect();
      return { x: event.clientX - box.left, z: event.clientY - box.top };
    };

    const down = (event: PointerEvent): void => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      if ((event.target as HTMLElement | null)?.closest('[data-map-ui]') !== null) return;
      pointers.set(event.pointerId, local(event));
      if (pointers.size === 1) travelled = 0;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        if (a !== undefined && b !== undefined) pinchGap = Math.hypot(a.x - b.x, a.z - b.z);
      }
      latest.current.interrupt();
    };

    const move = (event: PointerEvent): void => {
      const before = pointers.get(event.pointerId);
      if (before === undefined) return;
      const now = local(event);
      pointers.set(event.pointerId, now);
      if (pointers.size === 1) {
        const dx = now.x - before.x;
        const dz = now.z - before.z;
        travelled += Math.hypot(dx, dz);
        if (travelled > TAP_SLOP_PX) {
          if (!element.hasPointerCapture(event.pointerId))
            element.setPointerCapture(event.pointerId);
          latest.current.pan(dx, dz);
        }
        return;
      }
      const [a, b] = [...pointers.values()];
      if (a === undefined || b === undefined) return;
      const gap = Math.hypot(a.x - b.x, a.z - b.z);
      travelled += TAP_SLOP_PX + 1;
      if (pinchGap > 0 && gap > 0)
        latest.current.zoom(gap / pinchGap, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
      pinchGap = gap;
    };

    const up = (event: PointerEvent): void => {
      pointers.delete(event.pointerId);
      if (element.hasPointerCapture(event.pointerId))
        element.releasePointerCapture(event.pointerId);
      pinchGap = 0;
    };

    const click = (event: MouseEvent): void => {
      if (travelled > TAP_SLOP_PX) {
        event.stopPropagation();
        event.preventDefault();
        travelled = 0;
      }
    };

    const wheel = (event: WheelEvent): void => {
      event.preventDefault();
      latest.current.interrupt();
      latest.current.zoom(Math.exp(-event.deltaY * 0.0015), local(event));
    };

    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    element.addEventListener('click', click, true);
    element.addEventListener('wheel', wheel, { passive: false });
    return () => {
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      element.removeEventListener('click', click, true);
      element.removeEventListener('wheel', wheel);
    };
  }, [target]);
}
