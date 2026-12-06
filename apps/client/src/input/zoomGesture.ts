/**
 * The player's own zoom: a two-finger pinch on a phone, the wheel or a
 * trackpad pinch on a desktop.
 *
 * The maths lives here, apart from the listeners, so it can be tested
 * without a browser. Everything is a multiplier on the distance the viewport
 * already asked for, in log space, so a notch of the wheel changes the
 * framing by the same proportion whether the camera is close or wide.
 *
 * Two fingers are the camera; one finger is the joystick. Nothing in this
 * file reacts to a single touch, which is what keeps the two apart.
 */

import { CAMERA_FEEL } from '@roomate/content';

/** Keeps a zoom multiplier inside the bounds in `CAMERA_FEEL`. */
export function clampZoomScale(scale: number): number {
  if (!Number.isFinite(scale)) return 1;
  return Math.min(Math.max(scale, CAMERA_FEEL.zoomScaleMin), CAMERA_FEEL.zoomScaleMax);
}

/**
 * The multiplier after one wheel event. Scrolling down (positive `deltaY`)
 * pulls back, which is what every map and every editor does. A trackpad
 * pinch arrives as a ctrl-wheel with much smaller deltas, so it gets its own
 * sensitivity.
 */
export function scaleFromWheel(scale: number, deltaY: number, pinch: boolean): number {
  const per = pinch ? CAMERA_FEEL.pinchWheelPerPixel : CAMERA_FEEL.wheelPerPixel;
  return clampZoomScale(scale * Math.exp(deltaY * per));
}

/**
 * The multiplier for a pinch in flight: fingers spreading apart zoom in, so
 * the multiplier falls. The gesture is measured against the span the fingers
 * started at, not the previous frame, so a pinch cannot drift.
 */
export function scaleFromPinch(startScale: number, startSpan: number, span: number): number {
  if (startSpan < CAMERA_FEEL.minPinchSpan || span < CAMERA_FEEL.minPinchSpan) return startScale;
  return clampZoomScale((startScale * startSpan) / span);
}

/** The distance in pixels between the first two touches of an event. */
export function touchSpan(touches: readonly { clientX: number; clientY: number }[]): number {
  const [a, b] = touches;
  if (a === undefined || b === undefined) return 0;
  return Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
}
