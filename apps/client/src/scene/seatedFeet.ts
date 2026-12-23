/**
 * The feet of somebody sat down.
 *
 * `seatedLegs.ts` puts his ankles where a sitter's are and keeps each foot as
 * the clip held it, which is not level: measured on all twenty, the seated
 * clip leaves their toes up to 41 degrees up and rolled out. On the floor the
 * heels dug in and the soles showed; off it, he stood on air. So each foot is
 * set here from the way the model itself was built, flat on the ground:
 *
 * - a foot that reaches the floor has its sole flat on it, toes a little out;
 * - one a little short of it stands on its toes;
 * - one that does not hangs from a loose ankle, toes down, no two alike: one
 *   heel back against the seat's front, the other leg a little out and up,
 *   and now and then that one swings.
 */

import { MathUtils, Quaternion, SkinnedMesh, Vector3, type Matrix4, type Object3D } from 'three';
import { REST } from '@roomate/content';
import { aim, tipToeM, type Leg, type Sole } from './seatedLegs.ts';

/** A foot as the model was built: stood flat, facing +z. */
export interface BuiltFoot {
  readonly turn: Quaternion;
  readonly toe: Object3D | null;
  /** The toes' own turn on that foot. */
  readonly toeTurn: Quaternion;
  /** How far out its toes point, radians, left positive. */
  readonly out: number;
}

/** Both feet as the skin was bound to them, or none where the model does not say. */
export function findFeet(root: Object3D, legs: readonly Leg[]): BuiltFoot[] {
  const bound = new Map<Object3D, Matrix4>();
  root.traverse((child) => {
    if (!(child instanceof SkinnedMesh)) return;
    child.skeleton.bones.forEach((bone, i) => {
      const inverse = child.skeleton.boneInverses[i];
      if (inverse !== undefined) bound.set(bone, inverse.clone().invert());
    });
  });
  const feet: BuiltFoot[] = [];
  for (const { foot } of legs) {
    const at = bound.get(foot);
    if (at === undefined) return [];
    const turn = turnIn(at);
    const toe = foot.children.find((child) => bound.has(child)) ?? null;
    const toeAt = toe === null ? undefined : bound.get(toe);
    const ahead = new Vector3();
    if (toeAt !== undefined)
      ahead.setFromMatrixPosition(toeAt).sub(new Vector3().setFromMatrixPosition(at));
    feet.push({
      turn,
      toe,
      toeTurn:
        toeAt === undefined ? new Quaternion() : turn.clone().invert().multiply(turnIn(toeAt)),
      out: toeAt === undefined ? 0 : Math.atan2(ahead.x, ahead.z),
    });
  }
  return feet;
}

function turnIn(matrix: Matrix4): Quaternion {
  const turn = new Quaternion();
  matrix.decompose(new Vector3(), turn, new Vector3());
  return turn;
}

/** The seat under him, as his feet know it. */
export interface FeetOn {
  /** How high his ankles are with his soles down, in the world. */
  readonly ankleY: number;
  /** How each foot lies on the floor when he stands (`readSoles`): a boot need not match its fellow. */
  readonly soles?: readonly Sole[] | undefined;
  /** A point on the line his knees stay in front of (`seatLip`), in the world, or null. */
  readonly lip: Vector3 | null;
  /** Upholstery down to the floor in front, for a heel to rest on. */
  readonly soft: boolean;
  /** Of the way his knees open, how much his shins do (`shinsFollow`). */
  readonly follows: number;
  /** How big he is drawn. */
  readonly size: number;
  /** Seconds he has been there, and his own place in the count. */
  readonly seconds: number;
  readonly share: number;
}

/** How far a raccoon's shins go the way his knees do: some were modelled with their heels joined. */
export function shinsFollow(who: string): number {
  const { heelsJoined, joinedFollows, shinFollows } = REST.seat.feet.hang;
  return heelsJoined.includes(who) ? joinedFollows : shinFollows;
}

/** How far a loose leg is swung just now, radians: still for most of the time, then twice and settled. */
export function legSwing(seconds: number, share: number): number {
  const { everySeconds, forSeconds, beats, degrees } = REST.seat.feet.swing;
  const at = (seconds + share * everySeconds) % everySeconds;
  if (at >= forSeconds) return 0;
  const t = at / forSeconds;
  return Math.sin(t * Math.PI * 2 * beats) * Math.sin(t * Math.PI) * (1 - 0.4 * t) * RAD * degrees;
}

/** A front edge this much ahead of his knees is not one his shins hang over. */
const PAST_KNEES_M = 0.03;

/** How far a knee may turn out and still be in front of the seat, up to `most`. */
function openTo(
  most: number,
  thigh: Vector3,
  kneeAt: Vector3,
  hipAt: Vector3,
  ahead: Vector3,
  lip: Vector3 | null,
): number {
  if (lip === null) return most;
  const level = Math.hypot(thigh.x, thigh.z) * kneeAt.distanceTo(hipAt);
  const need = (lip.x - hipAt.x) * ahead.x + (lip.z - hipAt.z) * ahead.z;
  const now = Math.acos(MathUtils.clamp(thigh.dot(ahead) / Math.hypot(thigh.x, thigh.z), -1, 1));
  return MathUtils.clamp(Math.acos(MathUtils.clamp(need / level, -1, 1)) - now, 0, most);
}

const RAD = MathUtils.DEG2RAD;
const UP = new Vector3(0, 1, 0);
const side = new Vector3();
const hip = new Vector3();
const knee = new Vector3();
const ankle = new Vector3();
const want = new Vector3();
const sole = new Quaternion();
const turn = new Quaternion();
const now = new Quaternion();

/**
 * Sets both feet, once `bendLegs` has bent the legs over the seat. `ahead` is
 * the way he faces, level; `weight` 0 leaves the clip alone. Gives back how
 * far off the floor he hangs, 0 with his feet on it to 1.
 */
export function settleFeet(
  legs: readonly Leg[],
  feet: readonly BuiltFoot[],
  ahead: Vector3,
  weight: number,
  on: FeetOn,
): number {
  if (weight <= 0.001) return 0;
  const { hang, reach, toesOutShare, toesOutMost } = REST.seat.feet;
  side.set(ahead.z, 0, -ahead.x);
  const facing = Math.atan2(ahead.x, ahead.z);
  let hanging = 0;
  legs.forEach((leg, i) => {
    const built = feet[i];
    const how = hang.legs[i];
    if (built === undefined || how === undefined) return;
    leg.foot.getWorldPosition(ankle);
    const floorY = on.ankleY + (on.soles?.[i]?.above ?? 0);
    const toeM = on.soles?.[i]?.reach ?? hang.toeM * on.size;
        const air = MathUtils.smoothstep(ankle.y - floorY - tipToeM(toeM), 0, hang.fullM);
    hanging = Math.max(hanging, air);
    const swing = i === hang.swings ? legSwing(on.seconds, on.share) * air : 0;
    leg.thigh.getWorldPosition(hip);
    leg.shin.getWorldPosition(knee);
    /* A seat that goes on past his knees, a flight of steps, has something under his feet already. */
    const clear = on.lip === null || want.subVectors(knee, on.lip).dot(ahead) > -PAST_KNEES_M;
    if (air > 0 && clear) {
      /* Knees out past his belly, one a little higher than the other. */
      want.subVectors(knee, hip).normalize();
      want.applyAxisAngle(side, -how.knee * RAD);
      const outward = i === 0 ? 1 : -1;
      want.applyAxisAngle(UP, outward * openTo(how.apart * RAD, want, knee, hip, ahead, on.lip));
      aim(leg.thigh, leg.shin, want, air * weight);
      leg.shin.getWorldPosition(knee);
      leg.foot.getWorldPosition(ankle);
      let out = how.shin * RAD;
      if (how.heel && on.soft && on.lip !== null) {
        /* Back until his heel is on the front of the seat. */
        const past = want.subVectors(knee, on.lip).dot(ahead);
        const gap = (hang.heelM * on.size - past) / Math.max(1e-3, knee.distanceTo(ankle));
        out = Math.asin(MathUtils.clamp(gap, 0, Math.sin(out)));
      }
      /* The shin goes the way its knee points. */
      want.copy(ahead).applyAxisAngle(UP, outward * how.apart * on.follows * RAD);
      want.multiplyScalar(Math.sin(out + swing));
      want.y = -Math.cos(out + swing);
      if (on.follows < 0)
        want.addScaledVector(side, outward * Math.sin(how.apart * on.follows * RAD));
      want.normalize();
      aim(leg.shin, leg.foot, want, air * weight);
    }
    leg.foot.getWorldPosition(ankle);
    /* No further down than the floor lets them. */
    const room = Math.max(0, ankle.y - floorY) / Math.max(toeM, 1e-3);
    const most = MathUtils.lerp(reach.tipToes, how.toes, air) * RAD;
    const down = Math.min(most, Math.asin(Math.min(1, room)));
    const splay = (i === 0 ? 1 : -1) * how.apart * Math.max(0, on.follows) * RAD * air;
    const toes = MathUtils.clamp(built.out * toesOutShare, -toesOutMost * RAD, toesOutMost * RAD);
    /* The model's own flat foot, turned to the way he faces with its toes brought in, tipped at the ankle. */
    sole.setFromAxisAngle(UP, facing + toes + splay - built.out).multiply(built.turn);
    if (down > 0) {
      const inward = i === 0 ? -1 : 1;
      turn.setFromAxisAngle(ahead, inward * how.roll * RAD * air);
      sole.premultiply(turn);
      /* The foot trails the swing: the ankle is loose. */
      turn.setFromAxisAngle(side, down - swing * hang.trail);
      sole.premultiply(turn);
    }
    leg.foot.getWorldQuaternion(now).slerp(sole, weight);
    if (leg.foot.parent !== null)
      now.premultiply(leg.foot.parent.getWorldQuaternion(turn).invert());
    leg.foot.quaternion.copy(now);
    built.toe?.quaternion.slerp(built.toeTurn, weight);
    leg.foot.updateMatrixWorld(true);
  });
  return hanging * weight;
}
