/**
 * Getting into bed, staged from the bed and solved from the body.
 *
 * `bed-in` (`packages/content/src/clips/bed.ts`) is the body's own acting:
 * back up, hop onto the edge, stretch, lean over onto the pillow, curl. This
 * file says where that body is while it does it. `bedPlan` reads the bed
 * (the contract's rest frame: pillow, facing, width, mattress height) and
 * where he came from. `bedMoment` gives, for how far in he is, which way the
 * body is turned and which point of it is held where: his hips on the edge
 * he sits on, then his head on the pillow. `bedShift` reads where his bones
 * really are this frame and gives the move that puts that point there and
 * rests whatever is lowest on what is under it: the floor, the mattress or
 * the pillow. So no body floats over a bed or sinks into one, whatever his
 * build and however high the bed.
 *
 * Pure numbers in and out; the rig (`CharacterRig.tsx`) applies them.
 */

import { Quaternion, Vector3 } from 'three';
import { BED_BEATS, REST, type SeatBody } from '@roomate/content';
import type { RestFrame } from '@roomate/sim';

export interface Spot {
  readonly x: number;
  readonly z: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** The bed as one sleeper uses it. Metres in the room; heights over the room's floor. */
export interface BedPlan {
  /** Radians: from his head to his feet. */
  readonly facing: number;
  /** +1 when he lies on his left side, facing the way he came in from. */
  readonly side: 1 | -1;
  /** Radians: out of the bed towards where he came from. */
  readonly outFacing: number;
  /** The frame the cover is drawn in: past his feet, on the mattress. */
  readonly anchor: Point;
  readonly pillow: Spot;
  /** Where his hips are while he stands with his back to the bed, and sat on its edge. */
  readonly edgeStand: Spot;
  readonly edgeSit: Spot;
  readonly mattressY: number;
  /** Half the mattress's width, across him. */
  readonly half: number;
  /** From `anchor` on to the foot of the mattress, or undefined where the bed does not say. */
  readonly foot: number | undefined;
  /** The pillow's top over the mattress, with his head's weight on it. */
  readonly pillowM: number;
}

/** Whether two frames are the same place to lie: a stage makes his anew every frame. */
export function sameBed(a: RestFrame, b: RestFrame): boolean {
  return a.head.x === b.head.x && a.head.z === b.head.z && a.facing === b.facing;
}

/** How he gets into it from where he stands: on the side he came to, or the one he has `kept`. */
export function bedPlan(
  frame: RestFrame,
  from: Spot,
  heightM: number,
  kept?: BedPlan['side'],
): BedPlan {
  const ahead = { x: Math.sin(frame.facing), z: Math.cos(frame.facing) };
  const reach = heightM * REST.lieHeadShare;
  const mattressY = frame.origin.y - REST.lieLift;
  /*
   * He sits about where his hips will lie, but nearer where he walked up
   * than that if he can: fewer steps along the bed's side to get there.
   */
  const hips = heightM * REST.bed.hipFromHeadShare;
  const came = (from.x - frame.head.x) * ahead.x + (from.z - frame.head.z) * ahead.z;
  const along = Math.min(Math.max(came, hips - REST.bed.sitSlackM), hips + REST.bed.sitSlackM);
  const middle = { x: frame.head.x + ahead.x * along, z: frame.head.z + ahead.z * along };
  const near = (from.x - middle.x) * ahead.z - (from.z - middle.z) * ahead.x >= 0 ? 1 : -1;
  const side = kept ?? near;
  const out = { x: ahead.z * side, z: -ahead.x * side };
  const half = frame.across === undefined ? REST.bed.halfAcrossM : frame.across / 2;
  const stand = half + REST.bed.standOffM;
  const sit = Math.max(0, half - REST.bed.edgeInM);
  return {
    facing: frame.facing,
    side,
    outFacing: Math.atan2(out.x, out.z),
    anchor: {
      x: frame.head.x + ahead.x * reach,
      y: mattressY,
      z: frame.head.z + ahead.z * reach,
    },
    /* A little towards the side he faces: his back and hips are the bulk behind his head. */
    pillow: {
      x: frame.head.x + out.x * REST.bed.faceShiftM,
      z: frame.head.z + out.z * REST.bed.faceShiftM,
    },
    edgeStand: { x: middle.x + out.x * stand, z: middle.z + out.z * stand },
    edgeSit: { x: middle.x + out.x * sit, z: middle.z + out.z * sit },
    mattressY,
    half,
    foot:
      typeof frame.front === 'number' ? (frame.mattress?.front ?? frame.front) - reach : undefined,
    pillowM:
      frame.pillowM === undefined || frame.pillowM <= 0
        ? REST.bed.pillowM
        : frame.pillowM * REST.bed.pillowSquash,
  };
}

/** One frame of getting in: written into, so no frame allocates. */
export interface BedMoment {
  /** Which way the whole body is turned, in the room. */
  readonly turn: Quaternion;
  /** The point held: 0 his hips, 1 the middle of his head. */
  pin: number;
  /** Where that point is held, on the floor plan. */
  x: number;
  z: number;
  /** 0 stood on the floor, 1 carried by the bed. */
  lift: number;
  /** The arc of the hop onto the edge, 0 to 1 and back. */
  hop: number;
  /** Metres his hips drop while he steps round, so a planted leg can reach. */
  dip: number;
  /** 0 upright, 1 lying. */
  lying: number;
  /** 0 with his legs hanging over the edge, 1 with them up on the mattress. */
  legsUp: number;
  /** How far up the cover is pulled. */
  cover: number;
}

export function createBedMoment(): BedMoment {
  return {
    turn: new Quaternion(),
    pin: 0,
    x: 0,
    z: 0,
    lift: 0,
    hop: 0,
    dip: 0,
    lying: 0,
    legsUp: 0,
    cover: 0,
  };
}

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

const UP = new Vector3(0, 1, 0);
const ACROSS = new Vector3(1, 0, 0);
const stood = new Quaternion();
const outward = new Quaternion();
const laid = new Quaternion();
const part = new Quaternion();

/** The body's turn once he lies in this bed: along it, on his side, facing out. */
export function lyingTurn(plan: BedPlan, into: Quaternion): Quaternion {
  into.setFromAxisAngle(UP, plan.facing);
  into.multiply(part.setFromAxisAngle(ACROSS, -Math.PI / 2));
  const roll = (plan.side * REST.bed.rollDegrees * Math.PI) / 180;
  return into.multiply(part.setFromAxisAngle(UP, roll));
}

/**
 * Where he is `k` of the way into bed (0 stood where he stopped, 1 asleep).
 * Played with `k` falling it is getting up.
 */
export function bedMoment(
  plan: BedPlan,
  from: Spot & { readonly facing: number },
  k: number,
  moment: BedMoment,
): BedMoment {
  const B = BED_BEATS;
  const backing = smooth(0, B.backed, k);
  const mounting = smooth(B.crouched, B.up, k);
  /* Half over onto his elbow, a beat on it, then down. */
  const onElbow = REST.bed.elbowLean;
  const lying =
    k <= B.elbow
      ? onElbow * smooth(B.sat, B.elbow, k)
      : k <= B.elbowHeld
        ? mix(onElbow, onElbow + 0.05, (k - B.elbow) / (B.elbowHeld - B.elbow))
        : mix(onElbow + 0.05, 1, smooth(B.elbowHeld, B.over, k));
  stood.setFromAxisAngle(UP, from.facing);
  outward.setFromAxisAngle(UP, plan.outFacing);
  lyingTurn(plan, laid);
  moment.turn.copy(stood).slerp(outward, backing);
  if (lying > 0) moment.turn.copy(outward).slerp(laid, lying);
  const standX = mix(from.x, plan.edgeStand.x, backing);
  const standZ = mix(from.z, plan.edgeStand.z, backing);
  const sitX = mix(standX, plan.edgeSit.x, mounting);
  const sitZ = mix(standZ, plan.edgeSit.z, mounting);
  moment.pin = lying;
  moment.x = mix(sitX, plan.pillow.x, lying);
  moment.z = mix(sitZ, plan.pillow.z, lying);
  moment.lift = mounting;
  const hopping = Math.min(1, Math.max(0, (k - B.crouched) / (B.up - B.crouched)));
  moment.hop = Math.sin(hopping * Math.PI);
  moment.dip = REST.bed.stepDipM * smooth(0, 0.03, k) * (1 - mounting);
  moment.lying = lying;
  moment.legsUp = smooth(B.elbowHeld, B.over, k);
  moment.cover = smooth(1 - REST.bed.coverShare, 1, k);
  return moment;
}

/**
 * How far up the bed the duvet's edge is, as a share of the way from the
 * foot of the mattress to his chest. Made, it is at the top (1); slept in,
 * it is where the last sleeper left it (`made`). As he backs
 * up to the bed it is turned back to `back`, past where his feet will be.
 * Once he is down (`cover` rising from 0) it comes up to his hips, where
 * his paw takes it, and then to his chest with the paw.
 */
export function coverEdge(k: number, cover: number, back: number, hips: number, made = 1): number {
  const turned = smooth(BED_BEATS.backed, BED_BEATS.crouched, k);
  if (cover <= 0) return mix(made, back, turned);
  const reach = REST.bed.pull.reachShare;
  const taken = Math.max(back, hips);
  return cover < reach
    ? mix(back, taken, cover / reach)
    : mix(taken, 1, (cover - reach) / (1 - reach));
}

/**
 * A lying frame moved down the bed so his cheek is on the pillow as it is
 * drawn. `drawnAhead` is how far down the bed from the frame's pillow point
 * the drawn pillow's middle is, the way he lies, or null where none is
 * drawn: a model's pillow is rarely where its footprint says, and his head
 * lay against the headboard with the pillow in front of his chest.
 */
export function onDrawnPillow(frame: RestFrame, drawnAhead: number | null): RestFrame {
  if (drawnAhead === null) return frame;
  const ahead = drawnAhead + REST.bed.cheekDownM;
  const dx = Math.sin(frame.facing) * ahead;
  const dz = Math.cos(frame.facing) * ahead;
  return {
    ...frame,
    origin: { x: frame.origin.x + dx, y: frame.origin.y, z: frame.origin.z + dz },
    head: { x: frame.head.x + dx, z: frame.head.z + dz },
    front: typeof frame.front === 'number' ? Math.max(0, frame.front - ahead) : frame.front,
  };
}

/**
 * Whether a cover is drawn over him this frame (`on`) and whether he is
 * under it (`under`): only then is the part of him below its edge not drawn
 * (`bedClip.ts`). Never where there is no bedding: on a sofa he lies on top
 * of the cushions with all of him drawn. Getting up, the cover lies where he
 * left it until he is gone.
 */
export function coverNow(
  bedding: boolean,
  k: number,
  leaving: boolean,
  laid: boolean,
  arrived: boolean,
): { readonly on: boolean; readonly under: boolean } {
  if (!bedding || !arrived) return NO_COVER;
  const on = k > BED_BEATS.backed || (leaving && laid);
  return on && k >= BED_BEATS.over ? UNDER_COVER : on ? COVER_ON : NO_COVER;
}

const NO_COVER = { on: false, under: false } as const;
const COVER_ON = { on: true, under: false } as const;
const UNDER_COVER = { on: true, under: true } as const;

/** Where his bones are this frame, in the room. */
export interface BedBones {
  readonly hips: Point;
  readonly chest: Point;
  /** The middle of his head, not the base of his skull. */
  readonly head: Point;
  readonly knees: readonly Point[];
  readonly ankles: readonly Point[];
}

/** What this body is made of, in metres at his own scale. */
export interface BedBody {
  /** His ankle over his sole, standing. */
  readonly ankle: number;
  /** Under his hip bone, sat. */
  readonly seat: number;
  /** Under his hips, his chest and the middle of his head, lying on his side. */
  readonly hipSide: number;
  readonly chestSide: number;
  readonly headSide: number;
}

export function bedBody(body: SeatBody, girth: number, height: number, ankle: number): BedBody {
  const side = body.lap[0] ?? 0.25;
  return {
    ankle,
    seat: (REST.sitHipOverSeatM - REST.bed.seatSinkM) * height,
    hipSide: side * REST.bed.hipSideShare * girth,
    chestSide: side * REST.bed.chestSideShare * girth,
    headSide: body.head * REST.bed.headSideShare * girth,
  };
}

/** A bone that is not yet carried counts as this far above whatever is under it. */
const NOT_YET = 0.6;

/** How far the lowest of him is above what carries it; negative when it is through it. */
function over(point: Point, under: number, surface: number, weight: number): number {
  return point.y - under - surface + (1 - weight) * NOT_YET;
}

/** What `bedShift` finds besides the move. */
export interface BedRest {
  /**
   * Radians more he should be turned, seen from above, for his hips to lie
   * straight down the bed from his head: his lying line is the middle of his
   * half of the bed, whatever the curl of his back does to it.
   */
  skew: number;
  /**
   * Radians more his body should slope from his head down to his hips. His
   * head is the biggest thing on him: with it on the pillow and his body
   * level, his hips hang over the mattress. A sleeper's body lies on the
   * bed and his head is propped, so the rig turns him by this about the
   * bed's width until both are carried.
   */
  slope: number;
}

/**
 * The move, in the room, that puts the held point where `moment` holds it
 * and rests him on what is under him. `floorY` is the room's floor.
 */
export function bedShift(
  plan: BedPlan,
  moment: BedMoment,
  bones: BedBones,
  body: BedBody,
  floorY: number,
  into: Vector3,
  rest?: BedRest,
): Vector3 {
  const pinX = mix(bones.hips.x, bones.head.x, moment.pin);
  const pinZ = mix(bones.hips.z, bones.head.z, moment.pin);
  let onFloor = Number.POSITIVE_INFINITY;
  for (const ankle of bones.ankles) onFloor = Math.min(onFloor, ankle.y - body.ankle - floorY);
  if (!Number.isFinite(onFloor)) onFloor = 0;
  const bed = floorY + plan.mattressY - REST.bed.sinkM;
  const { lying } = moment;
  const hipsOver = over(bones.hips, mix(body.seat, body.hipSide, lying), bed, 1);
  const headOver = over(bones.head, body.headSide, bed + plan.pillowM, lying);
  let onBed = Math.min(hipsOver, headOver);
  onBed = Math.min(onBed, over(bones.chest, body.chestSide, bed, lying));
  if (rest !== undefined) {
    const apart = Math.hypot(bones.hips.x - bones.head.x, bones.hips.z - bones.head.z);
    rest.slope = Math.atan2(hipsOver - headOver, Math.max(0.2, apart));
    /* Across the bed, the way the frame's own x runs. */
    const aside =
      (bones.hips.x - bones.head.x) * Math.cos(plan.facing) -
      (bones.hips.z - bones.head.z) * Math.sin(plan.facing);
    rest.skew = -Math.atan2(aside, Math.max(0.2, apart));
  }
  /*
   * His hips, chest and head carry him. His legs do not: a knee or an ankle
   * that would be in the mattress is turned up onto it (`bedLegs.ts`), where
   * it once lifted all of him and he slept propped on one foot.
   */
  const dy =
    mix(-onFloor, -onBed, moment.lift) + moment.hop * REST.bed.hopM * (1 - lying) - moment.dip;
  return into.set(moment.x - pinX, dy, moment.z - pinZ);
}
