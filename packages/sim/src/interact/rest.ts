/**
 * Where a raccoon ends up when it sits, naps or sleeps.
 *
 * `interactAt` is a place to stand beside a thing: right for a fridge, wrong
 * for a sofa. Every sit, nap and night's sleep used it, so the raccoon
 * walked to the floor in front of the sofa and played a sitting pose on the
 * carpet while the panel read "Sit Down, the sofa". This is the other half:
 * the spot *on* the furniture, its height off the floor, which way the
 * raccoon faces once it is there, and which cushion of a two-seater is free.
 *
 * Pure geometry. The numbers come from `REST` in `packages/content` and the
 * anchors from the apartment data; nothing here reads a clock or a random
 * number, so the client's prediction and the server's answer agree.
 */

import { REST, type AnimHint, type RestAnchor, type RestPose } from '@roomate/content';

/**
 * What the rest system needs from a piece of furniture. Flat 3B's objects,
 * the Mend's, a hotel's or any interior's all have these, so sitting and
 * lying work wherever the player is, not only at home.
 */
export interface RestObject {
  readonly kind: string;
  readonly x: number;
  readonly z: number;
  readonly height: number;
  readonly rotation: number;
  readonly elevation?: number | undefined;
  /** Across the thing: for a bed, how wide the duvet may be. */
  readonly width?: number | undefined;
  readonly depth?: number | undefined;
  readonly restAt?: readonly RestAnchor[] | undefined;
}

const DEG = Math.PI / 180;

/** Whether this clip is something you do on a thing rather than beside it. */
export function isRestAnim(anim: AnimHint): boolean {
  return anim === 'sit' || anim === 'lie';
}

/** The pose a clip settles into, or undefined when it keeps the raccoon up. */
export function restPoseFor(anim: AnimHint): RestPose | undefined {
  return anim === 'sit' || anim === 'lie' ? anim : undefined;
}

/**
 * The anchors an object offers for one pose.
 *
 * Authored anchors win. Without them a chair and a stool get one derived
 * from the footprint — the middle of the seat, at a share of the object's
 * own height, facing the way the object is turned, which is the way its
 * back is drawn away from. Anything else offers nowhere to sit, and the
 * caller falls back to the standing point it always used.
 */
export function restAnchorsFor(object: RestObject, pose: RestPose): readonly RestAnchor[] {
  const authored = object.restAt?.filter((anchor) => anchor.pose === pose) ?? [];
  if (authored.length > 0) return authored;
  if (pose !== 'sit') return [];
  if (object.kind !== 'chair' && object.kind !== 'stool') return [];
  /*
   * A chair's seat is a slab at a fixed height and its height is the top of
   * its back; a stool's height is its seat. One share of the object's own
   * height got both wrong, the chair by a quarter of a metre, which is the
   * founder's raccoon hovering over his dinner.
   */
  const surfaceY =
    object.kind === 'stool' ? object.height * REST.seat.stoolFraction : REST.seat.chairSurfaceY;
  return [
    {
      x: object.x,
      z: object.z,
      surfaceY: (object.elevation ?? 0) + surfaceY,
      facing: object.rotation,
      pose: 'sit',
    },
  ];
}

/**
 * How many raccoons this object takes at once in this pose.
 *
 * A 2.2 m sofa carries two sitters and one sleeper: a sit can share, a
 * lie-down takes the whole thing. One for everything else, which is what
 * keeps two raccoons off one cooker.
 */
export function restCapacity(object: RestObject, anim: AnimHint): number {
  const pose = restPoseFor(anim);
  if (pose === undefined) return 1;
  if (pose === 'lie') return 1;
  return Math.max(1, restAnchorsFor(object, pose).length);
}

/** The anchor at this seat index, wrapping so a stale index is never empty. */
export function restAnchorAt(
  object: RestObject,
  anim: AnimHint,
  seat: number,
): RestAnchor | undefined {
  const pose = restPoseFor(anim);
  if (pose === undefined) return undefined;
  const anchors = restAnchorsFor(object, pose);
  if (anchors.length === 0) return undefined;
  const index = ((Math.trunc(seat) % anchors.length) + anchors.length) % anchors.length;
  return anchors[index];
}

/** Where the body lies: its head, and the point its own origin goes. */
export interface RestFrame {
  /** The raccoon's own origin: its feet, or where they would be. */
  readonly origin: { readonly x: number; readonly y: number; readonly z: number };
  /** Where the head ends up. A pillow test is about this, not the origin. */
  readonly head: { readonly x: number; readonly z: number };
  /** Radians, 0 is +Z, as the mover reports facing. */
  readonly facing: number;
  readonly pose: RestPose;
  /**
   * Lying, how wide the thing is across him: twice the way to its nearer
   * side, square to the way he lies. A bed's width; on a sofa, its depth and
   * never its length. The duvet stays inside it, and half of it out from his
   * line is the edge he sits on to get in.
   */
  readonly across?: number | undefined;
  /** Lying, how high the drawn pillow stands over the surface, metres. */
  readonly pillowM?: number | undefined;
  /**
   * Lying, whether the thing has bedding to get under: a bed does, a sofa or
   * a lounger does not, and nobody is drawn under a cover there.
   */
  readonly covered?: boolean | undefined;
  /**
   * The origin is exactly where his soles go (a car's footwell floor) and a
   * free clip puts his hips on the seat: the rig does not drop it under
   * the cushion the way it does for the `sit` clip.
   */
  readonly exact?: boolean | undefined;
  /**
   * Metres from the anchor to the seat's front edge, the way he faces. The
   * rig brings his hips forward until his knees clear it, so his shins hang
   * in front of the cushion and never through it. `along` is a seat his legs
   * lie out on. Lying, it is from the pillow to the foot of the mattress.
   */
  readonly front?: number | 'along' | undefined;
}

/**
 * Turn an anchor into the frame the rig draws.
 *
 * Sitting, the anchor is the seat itself and the origin drops below it by
 * `REST.sitSink`, which is how far the `sit` clip holds his hips above his
 * own origin: drop by that much and his backside lands on the seat. Lying
 * down, the anchor is the pillow: the body runs from there along `facing`
 * for `REST.lieLength`, so the origin — the feet — is at the far end and
 * the head is on the pillow where it was authored.
 */
export function restFrame(anchor: RestAnchor): RestFrame {
  const facing = anchor.facing * DEG;
  if (anchor.pose === 'sit') {
    return {
      origin: { x: anchor.x, y: Math.max(0, anchor.surfaceY - REST.sitSink), z: anchor.z },
      head: { x: anchor.x, z: anchor.z },
      facing,
      pose: 'sit',
    };
  }
  const ahead = { x: Math.sin(facing), z: Math.cos(facing) };
  return {
    origin: {
      x: anchor.x + ahead.x * REST.lieLength,
      y: anchor.surfaceY + REST.lieLift,
      z: anchor.z + ahead.z * REST.lieLength,
    },
    head: { x: anchor.x, z: anchor.z },
    facing,
    pose: 'lie',
  };
}

/** How far it is from an anchor to the edge of its object, `aside` degrees round from the way it faces. */
function toEdge(object: RestObject, anchor: RestAnchor, aside = 0): number | undefined {
  if (object.width === undefined || object.depth === undefined) return undefined;
  const turn = object.rotation * DEG;
  const dx = anchor.x - object.x;
  const dz = anchor.z - object.z;
  /* The anchor and the way it faces, in the object's own axes. */
  const u = dx * Math.cos(turn) - dz * Math.sin(turn);
  const v = dx * Math.sin(turn) + dz * Math.cos(turn);
  const local = (anchor.facing + aside) * DEG - turn;
  const au = Math.sin(local);
  const av = Math.cos(local);
  const alongU = Math.abs(au) < 1e-3 ? Infinity : (Math.sign(au) * object.width * 0.5 - u) / au;
  const alongV = Math.abs(av) < 1e-3 ? Infinity : (Math.sign(av) * object.depth * 0.5 - v) / av;
  return Math.max(0, Math.min(alongU, alongV));
}

/** The frame for one raccoon's seat on one object, if it has one at all. */
export function restFrameFor(
  object: RestObject,
  anim: AnimHint,
  seat: number,
): RestFrame | undefined {
  const anchor = restAnchorAt(object, anim, seat);
  if (anchor === undefined) return undefined;
  const frame = restFrame(anchor);
  if (frame.pose === 'sit') {
    return { ...frame, front: REST.seat.frontOf[object.kind] ?? toEdge(object, anchor) };
  }
  const [left, right] = [toEdge(object, anchor, 90), toEdge(object, anchor, -90)];
  return {
    ...frame,
    front: toEdge(object, anchor),
    across: left === undefined || right === undefined ? undefined : 2 * Math.min(left, right),
    pillowM: anchor.pillowM ?? 0,
    covered: REST.bed.coveredKinds.includes(object.kind),
  };
}

/**
 * The lowest seat index nobody else is on, or undefined when they are all
 * taken. Two raccoons must never end up inside each other.
 */
export function freeSeat(
  object: RestObject,
  anim: AnimHint,
  taken: readonly number[],
): number | undefined {
  const capacity = restCapacity(object, anim);
  for (let seat = 0; seat < capacity; seat += 1) {
    if (!taken.includes(seat)) return seat;
  }
  return undefined;
}

/** Metres between two seats of the same object. A sofa's two must not share. */
export function seatSpread(object: RestObject): number {
  const anchors = restAnchorsFor(object, 'sit');
  let least = Number.POSITIVE_INFINITY;
  for (let i = 0; i < anchors.length; i += 1) {
    for (let j = i + 1; j < anchors.length; j += 1) {
      const a = anchors[i];
      const b = anchors[j];
      if (a === undefined || b === undefined) continue;
      least = Math.min(least, Math.hypot(a.x - b.x, a.z - b.z));
    }
  }
  return least;
}
