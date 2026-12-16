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
 * Lying down is left as the sim placed it: nobody has read the `lie` clip
 * off the rig yet (`REST.lieLift`), so there is no measurement to fit to.
 */

import { REST } from '@roomate/content';
import type { RestFrame } from '@roomate/sim';

/** How far under a seat's surface the origin of a body `heightM` tall goes. */
export function sitDropFor(heightM: number): number {
  return Math.max(0, heightM * REST.sitHipShare - REST.sitHipOverSeatM);
}

/** `frame`, with its origin moved for a body `heightM` tall. */
export function fitRestFrame(frame: RestFrame, heightM: number): RestFrame {
  if (frame.pose !== 'sit' || frame.exact === true) return frame;
  const y = frame.origin.y + REST.sitSink - sitDropFor(heightM);
  return { ...frame, origin: { ...frame.origin, y: Math.max(0, y) } };
}

/** Where a lying-down body is drawn on one frame of getting into bed. */
export interface LieStage {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Radians, as the mover reports facing. */
  readonly facing: number;
  /** 0 upright, 1 flat on the back: the tip about the feet. */
  readonly tip: number;
  /** The clip under it: sitting on the edge, then the body laid out. */
  readonly pose: 'sit' | 'idle';
}

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

function turnTowards(a: number, b: number, k: number): number {
  return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
}

/**
 * One frame of getting into bed, `k` from 0 (standing where he stopped)
 * to 1 (asleep on his back). Played with `k` falling, it is getting up.
 *
 * Stage one walks the last step and sits on the edge of the bed, beside
 * its middle and facing out the way he came. Stage two turns him along
 * the bed and lies him back, his feet towards the foot and his head on
 * the pillow (`frame.head`), lifted by the depth of his back so he lies
 * on the quilt rather than in it.
 */
export function lieStage(
  frame: RestFrame,
  from: { readonly x: number; readonly z: number; readonly facing: number },
  k: number,
  heightM: number,
): LieStage {
  const ahead = { x: Math.sin(frame.facing), z: Math.cos(frame.facing) };
  const reach = heightM * REST.lieHeadShare;
  const feet = { x: frame.head.x + ahead.x * reach, z: frame.head.z + ahead.z * reach };
  const middle = { x: (frame.head.x + feet.x) / 2, z: (frame.head.z + feet.z) / 2 };
  /* Out towards where he came from, square to the bed. */
  const side = (from.x - middle.x) * ahead.z - (from.z - middle.z) * ahead.x >= 0 ? 1 : -1;
  const out = { x: ahead.z * side, z: -ahead.x * side };
  const edge = { x: middle.x + out.x * REST.lieEdgeM, z: middle.z + out.z * REST.lieEdgeM };
  const surface = frame.origin.y - REST.lieLift;
  const edgeY = Math.max(0, surface - sitDropFor(heightM));
  const outFacing = Math.atan2(out.x, out.z);
  const lyingY = surface + REST.lieLift + heightM * REST.lieBackShare;

  const toEdge = smooth(0, REST.lieEdgeShare, k);
  const down = smooth(REST.lieEdgeShare, 1, k);
  if (down <= 0) {
    return {
      x: from.x + (edge.x - from.x) * toEdge,
      y: edgeY * toEdge,
      z: from.z + (edge.z - from.z) * toEdge,
      facing: turnTowards(from.facing, outFacing, toEdge),
      tip: 0,
      pose: toEdge > 0.5 ? 'sit' : 'idle',
    };
  }
  return {
    x: edge.x + (feet.x - edge.x) * down,
    y: edgeY + (lyingY - edgeY) * down,
    z: edge.z + (feet.z - edge.z) * down,
    facing: turnTowards(outFacing, frame.facing, smooth(0, 0.6, down)),
    tip: smooth(0.25, 1, down),
    pose: down < 0.45 ? 'sit' : 'idle',
  };
}
