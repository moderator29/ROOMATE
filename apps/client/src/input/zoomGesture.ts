/**
 * The player's own zoom: a two-finger pinch on a phone, the wheel or a
 * trackpad pinch on a desktop.
 *
 * Everything here works in ladder space. A position of 0 is the character
 * stop, where an expression and the beats of a clip read; 1 is the room the
 * game rests at; 2 is the whole flat; and above those are the neighbourhood
 * and the city, in `CAMERA_LADDER`. Position is a float, so the pinch moves
 * through the ladder continuously; the stops are only where it settles when
 * the fingers come off.
 *
 * The maths lives here, apart from the listeners, so it can be tested
 * without a browser. Two fingers are the camera; one finger is the joystick,
 * and nothing in this file reacts to a single touch.
 */

import { CAMERA_FEEL } from '@roomate/content';

/** Holds a ladder position between the detail range and the world's ceiling. */
export function clampPosition(position: number, top: number): number {
  if (!Number.isFinite(position)) return 0;
  return Math.min(Math.max(position, 0), Math.max(top, 0));
}

/**
 * The position after one wheel event. Scrolling down climbs the ladder,
 * which is what every map does. A trackpad pinch arrives as a ctrl-wheel
 * with much smaller deltas, so it gets its own sensitivity.
 */
export function positionFromWheel(
  position: number,
  deltaY: number,
  pinch: boolean,
  top: number,
): number {
  const per = pinch ? CAMERA_FEEL.pinchWheelPerLevel : CAMERA_FEEL.wheelPerLevel;
  return clampPosition(position + deltaY * per, top);
}

/**
 * The position for a pinch in flight: fingers spreading apart come down the
 * ladder. The gesture is measured against the span the fingers started at,
 * not the previous frame, so a pinch cannot drift, and the span is read in
 * log space, so the same spread moves the same distance wherever it starts.
 */
export function positionFromPinch(
  startPosition: number,
  startSpan: number,
  span: number,
  top: number,
): number {
  if (startSpan < CAMERA_FEEL.minPinchSpan || span < CAMERA_FEEL.minPinchSpan) {
    return clampPosition(startPosition, top);
  }
  const levels = Math.log(startSpan / span) / Math.log(CAMERA_FEEL.pinchSpanPerLevel);
  return clampPosition(startPosition + levels, top);
}

/** Where a position settles once the fingers come off: the nearest stop. */
export function settleAt(position: number, top: number): number {
  return Math.min(Math.round(clampPosition(position, top)), Math.max(top, 0));
}

/**
 * Where the camera rests once the fingers are off.
 *
 * Up to `freeUpTo` (the room stop) it rests exactly where the player left
 * it: he chose that zoom, and a camera that then eases to a stop he did not
 * choose is a camera zooming by itself. Above it the stops are different
 * cameras (the roof comes off, the walls stop fading), and half way between
 * two of them is half of each, so there it still comes to the nearest whole
 * stop.
 */
export function restAt(position: number, top: number, freeUpTo: number): number {
  const held = clampPosition(position, top);
  return held <= freeUpTo ? held : Math.max(settleAt(position, Math.floor(top)), freeUpTo);
}

/** The distance in pixels between the first two touches of an event. */
export function touchSpan(touches: readonly { clientX: number; clientY: number }[]): number {
  const [a, b] = touches;
  if (a === undefined || b === undefined) return 0;
  return Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
}

/**
 * The two fingers of a pinch, or null when this is not one. `onCanvas` is
 * the event's `targetTouches`: the fingers that landed on the canvas. A
 * thumb on the stick or a button is on the glass but is no part of a pinch.
 */
export function pinchFingers<T>(onCanvas: readonly T[]): readonly [T, T] | null {
  const [a, b] = onCanvas;
  if (onCanvas.length !== 2 || a === undefined || b === undefined) return null;
  return [a, b];
}
