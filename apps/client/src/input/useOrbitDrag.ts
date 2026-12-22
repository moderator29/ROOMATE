/**
 * Listens for drag-to-orbit on the canvas (`orbitGesture.ts`). Pointer
 * events, so a mouse and a finger work the same way. A second finger down
 * hands the gesture to the pinch.
 */

import { useEffect, useRef } from 'react';
import { isDrag, orbitBy, playerTurn, rebased, type Orbit } from './orbitGesture.ts';
import { onRest } from './lifecycle.ts';

export function useOrbitDrag(
  element: HTMLElement | null,
  range: () => number,
  enabled = true,
): { readonly current: Orbit } {
  const orbit = useRef<Orbit>({ yaw: 0, tilt: 0, movedAt: 0 });

  useEffect(() => {
    if (element === null || !enabled) return;
    const state = orbit.current;
    const down = new Map<number, { x: number; y: number }>();
    let dragging = false;
    let start = { x: 0, y: 0, yaw: 0, tilt: 0 };
    /* What this drag last left the turn at: anything else there now, the rig has written. */
    let left = { yaw: 0, tilt: 0 };

    const onDown = (event: PointerEvent): void => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      down.set(event.pointerId, { x: event.clientX, y: event.clientY });
      dragging = false;
      start = { x: event.clientX, y: event.clientY, yaw: state.yaw, tilt: state.tilt };
      left = { yaw: state.yaw, tilt: state.tilt };
    };
    const onMove = (event: PointerEvent): void => {
      const before = down.get(event.pointerId);
      if (before === undefined) return;
      down.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (down.size !== 1) return;
      start = rebased(start, left, state, dragging ? before : start);
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (!dragging && !isDrag(dx, dy)) return;
      dragging = true;
      state.held = true;
      const next = orbitBy(start, dx, dy, range());
      playerTurn.degrees += next.yaw - state.yaw;
      state.yaw = next.yaw;
      state.tilt = next.tilt;
      left = next;
      state.movedAt = performance.now();
    };
    const onUp = (event: PointerEvent): void => {
      down.delete(event.pointerId);
      dragging = false;
      state.held = false;
      /* Out of a pinch with one finger still down: a fresh drag from where it is. */
      const other = [...down.values()][0];
      if (other !== undefined) start = { ...other, yaw: state.yaw, tilt: state.tilt };
      left = { yaw: state.yaw, tilt: state.tilt };
    };

    /* Any end the canvas was not told about: no finger is turning the camera. */
    const stopRest = onRest(() => {
      down.clear();
      dragging = false;
      state.held = false;
    });

    element.addEventListener('pointerdown', onDown);
    element.addEventListener('pointermove', onMove);
    element.addEventListener('pointerup', onUp);
    element.addEventListener('pointercancel', onUp);
    element.addEventListener('pointerleave', onUp);
    return () => {
      stopRest();
      element.removeEventListener('pointerdown', onDown);
      element.removeEventListener('pointermove', onMove);
      element.removeEventListener('pointerup', onUp);
      element.removeEventListener('pointercancel', onUp);
      element.removeEventListener('pointerleave', onUp);
    };
  }, [element, enabled, range]);

  return orbit;
}
