/**
 * A rest frame, fitted to the size of the body that uses it.
 *
 * `restFrame` in the sim drops a seated raccoon's origin `REST.sitSink`
 * under the seat: right for one body. Since 14 December people come in
 * several sizes (`CHARACTER_SIZE`), and a smaller body drawn at that origin
 * sinks into the cushion, a bigger one perches on it. So the drop is worked
 * out again here from where this body's hips really are
 * (`REST.sitHipShare` of its height) less the backside under them. The sim
 * stays one frame per anchor; only the drawing knows the build.
 *
 * Lying down is solved from the drawn bones instead: see `bedStage.ts`.
 */

import { REST } from '@roomate/content';
import type { RestFrame } from '@roomate/sim';

/** How far under a seat's surface the origin of a body `heightM` tall goes. */
export function sitDropFor(heightM: number): number {
  return Math.max(0, heightM * REST.sitHipShare - REST.sitHipOverSeatM);
}

/** Where the drawn hips are, off his origin the way he faces, and how long his thigh is. */
export interface DrawnHip {
  readonly over: number;
  readonly ahead: number;
  /** To his left: some clips put his weight on one hip. */
  readonly aside: number;
  readonly thigh: number;
}

/** What the seat and the skeleton tell each other about one sitter. */
export interface SitDrawing {
  /** 0 on his feet, 1 sat. */
  weight: number;
  /** The floor under his feet, in the world. */
  floorY: number;
  hip: DrawnHip | null;
}

export interface SeatedAt {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Where the origin of a body goes for its hips to be on the seat: the bone
 * its backside's depth over the cushion, and far enough forward that a short
 * thigh still puts the knee past the front edge.
 */
export function seatOrigin(frame: RestFrame, hip: DrawnHip): SeatedAt {
  const front = frame.front ?? REST.seat.frontM;
  const forward = front === 'along' ? 0 : Math.max(0, front + REST.seat.kneeClearM - hip.thigh);
  const ahead = forward - hip.ahead;
  const sin = Math.sin(frame.facing);
  const cos = Math.cos(frame.facing);
  return {
    x: frame.head.x + sin * ahead - cos * hip.aside,
    y: frame.origin.y + REST.sitSink + REST.sitHipOverSeatM - hip.over,
    z: frame.head.z + cos * ahead + sin * hip.aside,
  };
}

/** `frame`, with its origin moved for a body `heightM` tall. */
export function fitRestFrame(frame: RestFrame, heightM: number): RestFrame {
  if (frame.pose !== 'sit' || frame.exact === true) return frame;
  const y = frame.origin.y + REST.sitSink - sitDropFor(heightM);
  return { ...frame, origin: { ...frame.origin, y: Math.max(0, y) } };
}
