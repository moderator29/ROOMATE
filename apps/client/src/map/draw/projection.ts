/**
 * How a city point lands on a screen: one turned, tilted, parallel view.
 *
 * Parallel and not in perspective, for three reasons. A pan is then exactly a
 * slide and a zoom exactly a scale, so a finished picture of the city can be
 * moved under a finger without being painted again. A building stands the same
 * size wherever it is, which is what makes a map readable. And the way back,
 * from a finger to the ground, is plain arithmetic.
 *
 * Pure: no canvas, no React.
 */

import type { CityPoint } from '@roomate/sim';

export interface MapView {
  /** The city point in the middle of the free part of the screen. */
  readonly cx: number;
  readonly cz: number;
  /** Screen pixels per metre, along the ground's level lines. */
  readonly scale: number;
  /** Radians the map is turned. 0 puts north at the top; more turns the city clockwise. */
  readonly bearing: number;
  /** Radians the view leans back from straight down: 0 is a plan. */
  readonly tilt: number;
}

/** The free part of the screen, in pixels: what no sheet or bar covers. */
export interface MapFrame {
  readonly width: number;
  readonly height: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

/** A projection worked out once a frame, then used for thousands of points. */
export interface Projector {
  readonly view: MapView;
  readonly ox: number;
  readonly oy: number;
  /** Screen x and y for one metre east, and one metre south. */
  readonly ax: number;
  readonly ay: number;
  readonly bx: number;
  readonly by: number;
  /** Screen pixels up for one metre of height. */
  readonly rise: number;
  readonly sin: number;
  readonly cos: number;
}

export const plainFrame = (width: number, height: number): MapFrame => ({
  width,
  height,
  left: 0,
  right: 0,
  top: 0,
  bottom: 0,
});

export function projectorOf(view: MapView, frame: MapFrame): Projector {
  const sin = Math.sin(view.bearing);
  const cos = Math.cos(view.bearing);
  const squash = Math.cos(view.tilt);
  const { scale } = view;
  const ax = cos * scale;
  const ay = sin * scale * squash;
  const bx = -sin * scale;
  const by = cos * scale * squash;
  const midX = frame.left + (frame.width - frame.left - frame.right) / 2;
  const midY = frame.top + (frame.height - frame.top - frame.bottom) / 2;
  return {
    view,
    ax,
    ay,
    bx,
    by,
    ox: midX - view.cx * ax - view.cz * bx,
    oy: midY - view.cx * ay - view.cz * by,
    rise: scale * Math.sin(view.tilt),
    sin,
    cos,
  };
}

export const screenX = (p: Projector, x: number, z: number): number => p.ox + x * p.ax + z * p.bx;
export const screenY = (p: Projector, x: number, z: number, up = 0): number =>
  p.oy + x * p.ay + z * p.by - up * p.rise;

export function toScreen(p: Projector, point: CityPoint, up = 0): ScreenPoint {
  return { x: screenX(p, point.x, point.z), y: screenY(p, point.x, point.z, up) };
}

/** The point of the ground under a screen point. */
export function toGround(p: Projector, at: ScreenPoint): CityPoint {
  const dx = at.x - p.ox;
  const dy = at.y - p.oy;
  const det = p.ax * p.by - p.bx * p.ay;
  return { x: (dx * p.by - dy * p.bx) / det, z: (dy * p.ax - dx * p.ay) / det };
}

/** How near the viewer a ground point is: bigger is nearer, so it is painted later. */
export const nearness = (p: Projector, x: number, z: number): number => x * p.sin + z * p.cos;

/** The heading of a vehicle on screen, radians clockwise from straight up. */
export function screenHeading(p: Projector, heading: number): number {
  const dx = Math.sin(heading);
  const dz = Math.cos(heading);
  return Math.atan2(dx * p.ax + dz * p.bx, -(dx * p.ay + dz * p.by));
}
