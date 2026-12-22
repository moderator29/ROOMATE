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

import { REST, SPINE_HEIGHTS_M } from '@roomate/content';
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
  /** How far his seat and the small of his back reach behind his hips. */
  readonly back: number;
}

/** What the seat and the skeleton tell each other about one sitter. */
export interface SitDrawing {
  /** 0 on his feet, 1 sat. */
  weight: number;
  /** The floor under his feet, in the world. */
  floorY: number;
  hip: DrawnHip | null;
  /** How far he leans back on what is behind him, radians (`reclineFor`). */
  recline: number;
  /** How far his paws are in his lap while he is on his way down. */
  lap: number;
  /** Puts him on the seat, called when his clip is on his bones; null where nothing stages him. */
  land: (() => void) | null;
}

export interface SeatedAt {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** His backrest is measured this far over the cushion (`REST.seat.backShareOf`). */
const BACK_READ_AT_M = 0.15;

/** How far ahead of the seat's anchor his hip bone goes. */
export function seatForward(frame: RestFrame, hip: Pick<DrawnHip, 'back' | 'thigh'>): number {
  const front = frame.front ?? REST.seat.frontM;
  if (front === 'along') return 0;
  /* The backrest where the small of his back is: it slopes, and is read further up. */
  const over = (frame.hipOver ?? REST.sitHipOverSeatM) - BACK_READ_AT_M;
  const leaning =
    frame.back === undefined ? 0 : hip.back - frame.back - over * (frame.backSlope ?? 0);
  const past = frame.hipOver === undefined ? REST.seat.kneeClearM : REST.seat.kneeClearSoftM;
  return Math.max(0, leaning, front + past - hip.thigh);
}

const DEG = Math.PI / 180;

/**
 * How far his pelvis rolls back for his back to meet the backrest, radians.
 * `spine` is his own back (`SeatBody.spine`), `hipAhead` how far his hip bone
 * is in front of the seat's anchor. Tried a degree at a time up to what the
 * seat allows: the first at which any of him touches the drawn slope.
 */
export function reclineFor(
  frame: RestFrame,
  hipAhead: number,
  spine: readonly number[],
  scale: number,
): number {
  if (frame.back === undefined || frame.backTop === undefined) return 0;
  const hipOver = frame.hipOver ?? REST.sitHipOverSeatM;
  const { softLeast, softMost, hardMost } = REST.seat.recline;
  const soft = frame.hipOver !== undefined;
  const most = soft ? softMost : hardMost;
  for (let lean = soft ? softLeast : 0; lean < most; lean += 1) {
    const sin = Math.sin(lean * DEG);
    const cos = Math.cos(lean * DEG);
    for (let i = 0; i < spine.length; i += 1) {
      const up = SPINE_HEIGHTS_M[i] ?? 0;
      const out = spine[i] ?? 0;
      const over = hipOver + (up * cos - out * sin) * scale;
      if (over < 0 || over > frame.backTop) continue;
      const face = hipAhead + frame.back + (over - BACK_READ_AT_M) * (frame.backSlope ?? 0);
      if ((out * cos + up * sin) * scale >= face) return lean * DEG;
    }
  }
  return most * DEG;
}

/**
 * Where the origin of a body goes for its hips to be on the seat: the bone
 * its backside's depth over the cushion, his back against the backrest, and
 * further forward only when the seat is too deep for his thigh, so his knee
 * still passes the front edge.
 */
export function seatOrigin(frame: RestFrame, hip: DrawnHip): SeatedAt {
  const forward = seatForward(frame, hip);
  const ahead = forward - hip.ahead;
  const sin = Math.sin(frame.facing);
  const cos = Math.cos(frame.facing);
  return {
    x: frame.head.x + sin * ahead - cos * hip.aside,
    y: frame.origin.y + REST.sitSink + (frame.hipOver ?? REST.sitHipOverSeatM) - hip.over,
    z: frame.head.z + cos * ahead + sin * hip.aside,
  };
}

/** `frame`, with its origin moved for a body `heightM` tall. */
export function fitRestFrame(frame: RestFrame, heightM: number): RestFrame {
  if (frame.pose !== 'sit' || frame.exact === true) return frame;
  const y = frame.origin.y + REST.sitSink - sitDropFor(heightM);
  return { ...frame, origin: { ...frame.origin, y: Math.max(0, y) } };
}
