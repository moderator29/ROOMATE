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

import { Vector3 } from 'three';
import { REST, SPINE_HEIGHTS_M } from '@roomate/content';
import type { RestFrame } from '@roomate/sim';
import { thighDropFor } from './seatedLegs.ts';
import type { PawsRest } from './seatedPaws.ts';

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
  /** From his knee to the floor he stands on; without it his thighs are taken as level. */
  readonly shin?: number;
  /** How far his seat and the small of his back reach behind his hips. */
  readonly back: number;
}

/** What the seat and the skeleton tell each other about one sitter. */
export interface SitDrawing {
  /** 0 on his feet, 1 sat. */
  weight: number;
  /** The floor under his feet, in the world. */
  floorY: number;
  /** His ankle over his soles, stood, at his model's own scale. */
  ankleM: number;
  hip: DrawnHip | null;
  /** How far he leans back on what is behind him, radians (`reclineFor`). */
  recline: number;
  /** How far his paws are in his lap while he is on his way down. */
  lap: number;
  /** Where the staging has him look, as a turn from where he faces; null to look where he likes. */
  look: { readonly yaw: number; readonly pitch: number } | null;
  /** How his paws rest on this seat, or null while he is not on one. */
  paws: PawsRest | null;
  /** Where that paw came down, in the world, or null. */
  paw: Vector3 | null;
  /** The middle of the seat's front edge, in the world, for a heel to rest on; null with none. */
  lip: Vector3 | null;
  /** That edge is upholstery down to the floor. */
  lipSoft: boolean;
  /** How far his feet hang off the floor, 0 with them on it to 1 (`seatedFeet.ts`). */
  hang: number;
  /** Puts him on the seat, called when his clip is on his bones; null where nothing stages him. */
  land: (() => void) | null;
}

export interface SeatedAt {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** How far ahead of the seat's anchor his hip bone goes. */
export function seatForward(
  frame: RestFrame,
  hip: Pick<DrawnHip, 'back' | 'thigh' | 'shin'>,
): number {
  const front = frame.front ?? REST.seat.frontM;
  if (front === 'along') return 0;
  /* The backrest where the small of his back is: it slopes, and is read further up. */
  const over = (frame.hipOver ?? REST.sitHipOverSeatM) - REST.seat.backReadAtM;
  const leaning =
    frame.back === undefined ? 0 : hip.back - frame.back - over * (frame.backSlope ?? 0);
  const past = frame.hipOver === undefined ? REST.seat.kneeClearM : REST.seat.kneeClearSoftM;
  return Math.max(0, leaning, front + past - hip.thigh, front - overEdgeM(frame, hip));
}

/** How high what his feet go on is: the floor, a stool's rail, or a chair's rung if his legs are too short for the floor. */
export function feetOnM(
  frame: RestFrame,
  { thigh, shin }: Pick<DrawnHip, 'thigh' | 'shin'>,
): number {
  const { origin, hipOver, feetM = 0, rungM } = frame;
  if (rungM === undefined || shin === undefined) return feetM;
  const joint = (hipOver ?? REST.sitHipOverSeatM) - REST.seat.feet.jointUnderM;
  const needM = origin.y + REST.sitSink + joint - feetM - shin;
  return needM > thigh * REST.seat.rung.slopeMost ? rungM : feetM;
}

/** How far behind the front edge his hip joint may be for a thigh sloping to the floor to clear it. */
function overEdgeM(frame: RestFrame, hip: Pick<DrawnHip, 'thigh' | 'shin'>): number {
  const { origin, hipOver } = frame;
  const { thigh, shin } = hip;
  if (shin === undefined) return thigh;
  const { overEdgeM: over, jointUnderM } = REST.seat.feet;
  const joint = (hipOver ?? REST.sitHipOverSeatM) - jointUnderM;
  const needM = origin.y + REST.sitSink + joint - feetOnM(frame, hip) - shin;
  const room = joint - (hipOver === undefined ? over.firm : over.soft);
  return room / Math.tan(thighDropFor(needM, thigh, Infinity));
}

/** The table he lays his arms on, in the room: its top, and a point on its near edge. */
export function tableEdge(frame: RestFrame, into = new Vector3()): PawsRest['table'] {
  if (frame.table === undefined || !REST.seat.table.armsOn) return null;
  const { topY, nearM } = frame.table;
  into.set(
    frame.head.x + Math.sin(frame.facing) * nearM,
    topY,
    frame.head.z + Math.cos(frame.facing) * nearM,
  );
  return { topY, edge: into };
}

/** A point on the line his knees stay in front of, by the seat's front edge; null where his legs lie along it. */
export function seatLip(frame: RestFrame, into = new Vector3()): Vector3 | null {
  const front = frame.front ?? REST.seat.frontM;
  if (front === 'along') return null;
  const { kneePastM } = REST.seat.feet.hang;
  const past = front + (frame.hipOver === undefined ? kneePastM.firm : kneePastM.soft);
  return into.set(
    frame.head.x + Math.sin(frame.facing) * past,
    frame.origin.y,
    frame.head.z + Math.cos(frame.facing) * past,
  );
}

const DEG = Math.PI / 180;

/** Where his spine bends, metres over his hip bone: each joint gives back its share of the lean. */
const SPINE_BENDS_M = [0.06, 0.16, 0.28] as const;

/** Whether any of his back is on the backrest with his pelvis rolled back `roll` radians. */
function backTouches(
  frame: RestFrame,
  back: number,
  top: number,
  hipAhead: number,
  spine: readonly number[],
  scale: number,
  roll: number,
): boolean {
  const hipOver = frame.hipOver ?? REST.sitHipOverSeatM;
  const give = (roll * REST.seat.recline.curl) / SPINE_BENDS_M.length;
  /* The bend he has reached: how high up him, and where the curl has carried it to. */
  let from = 0;
  let behind = 0;
  let over = hipOver;
  let angle = roll;
  let bend = 0;
  for (let i = 0; i < spine.length; i += 1) {
    const up = SPINE_HEIGHTS_M[i] ?? 0;
    const next = SPINE_BENDS_M[bend];
    if (next !== undefined && up > next) {
      behind += Math.sin(angle) * (next - from) * scale;
      over += Math.cos(angle) * (next - from) * scale;
      from = next;
      angle -= give;
      bend += 1;
    }
    const out = (spine[i] ?? 0) * scale;
    const height = over + Math.cos(angle) * (up - from) * scale - Math.sin(angle) * out;
    if (height < 0 || height > top) continue;
    const reach = behind + Math.sin(angle) * (up - from) * scale + Math.cos(angle) * out;
    const face = hipAhead + back + (height - REST.seat.backReadAtM) * (frame.backSlope ?? 0);
    if (reach >= face + (frame.hipOver === undefined ? 0 : REST.seat.recline.pressM)) return true;
  }
  return false;
}

/** How finely the lean is looked for: a whole degree is 6 mm at his shoulders. */
const LEAN_STEP_DEG = 0.25;
/** A hair at his back: under it his seat is the same one, however his bones were rounded this frame. */
const SAME_M = 1e-4;

/** What each back was last leaned for, and the answer: he sits for minutes, and was asked every frame. */
interface Leaned {
  readonly back: number;
  readonly top: number;
  readonly slope: number | undefined;
  readonly over: number | undefined;
  readonly ahead: number;
  readonly scale: number;
  readonly lean: number;
}
const leaned = new WeakMap<readonly number[], Leaned>();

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
  const { back, backTop: top, backSlope: slope, hipOver: over } = frame;
  if (back === undefined || top === undefined) return 0;
  const was = leaned.get(spine);
  if (
    was !== undefined &&
    was.back === back &&
    was.top === top &&
    was.slope === slope &&
    was.over === over &&
    was.scale === scale &&
    Math.abs(was.ahead - hipAhead) < SAME_M
  )
    return was.lean;
  const lean = leanFor(frame, back, top, hipAhead, spine, scale);
  leaned.set(spine, { back, top, slope, over, ahead: hipAhead, scale, lean });
  return lean;
}

function leanFor(
  frame: RestFrame,
  back: number,
  top: number,
  hipAhead: number,
  spine: readonly number[],
  scale: number,
): number {
  const { softLeast, softMost, hardMost } = REST.seat.recline;
  const soft = frame.hipOver !== undefined;
  const most = soft ? softMost : hardMost;
  for (let lean = soft ? softLeast : 0; lean < most; lean += LEAN_STEP_DEG) {
    if (backTouches(frame, back, top, hipAhead, spine, scale, lean * DEG)) return lean * DEG;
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
