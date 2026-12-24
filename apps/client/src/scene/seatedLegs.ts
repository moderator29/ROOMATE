/**
 * Knees bent on a seat.
 *
 * The founder, 15 December: the raccoons look as if they are standing on
 * the chairs and sofas. The generated `sit` clips hold the legs nearly
 * straight under the hips, so on a seat the body reads as upright with its
 * feet through the cushion. This draws over the clip while he sits: each
 * thigh is swung to point forward, level with the seat, and each shin to
 * hang down from the knee. Worked in the world, bone to bone, so it does not
 * care how a rig's bones are oriented, and blended by `weight` so it eases
 * in as he lowers and out as he gets up.
 */

import { MathUtils, Quaternion, Vector3, type Object3D } from 'three';
import { REST } from '@roomate/content';

export interface Leg {
  readonly thigh: Object3D;
  readonly shin: Object3D;
  readonly foot: Object3D;
}

/** A Mixamo rig's two legs, or none if a bone is missing. */
export function findLegs(find: (name: string) => Object3D | undefined): Leg[] {
  const legs: Leg[] = [];
  for (const side of ['Left', 'Right']) {
    const thigh = find(`mixamorig:${side}UpLeg`);
    const shin = find(`mixamorig:${side}Leg`);
    const foot = find(`mixamorig:${side}Foot`);
    if (thigh && shin && foot) legs.push({ thigh, shin, foot });
  }
  return legs.length === 2 ? legs : [];
}

/** One foot as he stands on it: which way it is turned, and how far its toes reach. */
export interface Sole {
  /** The foot's turn with him facing +z. */
  readonly turn: Quaternion;
  /** Ankle to the front of the foot or shoe, in metres. */
  readonly reach: number;
  /** This ankle over the left one, metres: a boot need not match its fellow. */
  readonly above: number;
}

/** The shoe goes on past the toe joint: ankle to tip, over ankle to joint. */
const TIP_PAST_TOE = 1.45;

/**
 * Both soles, read while he stands with them flat. `root` is what turns to
 * face where he faces, so the reading holds whichever way that is.
 */
export function readSoles(legs: readonly Leg[], root: Object3D): Sole[] {
  const facing = root.getWorldQuaternion(new Quaternion()).invert();
  const left = legs[0]?.foot.getWorldPosition(new Vector3()).y ?? 0;
  return legs.map(({ foot }) => {
    const toe = foot.children[0];
    const joint =
      toe === undefined ? 0 : toe.getWorldPosition(b).distanceTo(foot.getWorldPosition(a));
    return {
      turn: foot.getWorldQuaternion(new Quaternion()).premultiply(facing),
      reach: joint * TIP_PAST_TOE,
      above: foot.getWorldPosition(a).y - left,
    };
  });
}

/** How far below level the thigh rests, in radians, feet down and feet off the floor. */
const THIGH_DROP = 0.05;
const THIGH_HANG = 0.2;

/** How far over the floor an ankle may be with the toes of a foot `reachM` long still on it. */
export function tipToeM(reachM: number): number {
  return reachM * Math.sin(REST.seat.feet.reach.tipToes * MathUtils.DEG2RAD);
}

/**
 * How far below level a thigh goes for its foot to be on the floor. `needM`
 * is the drop from his hip that would put the sole flat on it, `toesM` what
 * his toes make up, and `most` the steepest he slopes it. A floor out of reach of both leaves the leg hanging.
 */
export function thighDropFor(
  needM: number,
  thighM: number,
  toesM: number,
  most: number = REST.seat.feet.reach.most,
): number {
  const { letGoM } = REST.seat.feet.reach;
  const mostM = Math.sin(most) * thighM;
  if (needM <= mostM)
    return Math.max(THIGH_DROP, Math.asin(MathUtils.clamp(needM / Math.max(thighM, 1e-4), 0, 1)));
  const past = MathUtils.smoothstep(needM, mostM + toesM, mostM + toesM + letGoM);
  return MathUtils.lerp(most, THIGH_HANG, past);
}

/** Legs too short for the floor: the shin hangs a little ahead of plumb, left and right. */
const SHIN_AHEAD = [0.1, 0.2] as const;

/**
 * And the foot hangs off the ankle, toes down, radians left and right. Held
 * level in the air it is a doll's foot; no two of anybody's hang the same.
 */
const TOES_DOWN = [0.62, 0.45] as const;

const from = new Vector3();
const to = new Vector3();
const a = new Vector3();
const b = new Vector3();
const want = new Vector3();
const ahead = new Vector3();
const turn = new Quaternion();
const world = new Quaternion();
const parent = new Quaternion();

/** Turns `bone` so the line from it to `child` points along `target`. */
export function aim(bone: Object3D, child: Object3D, target: Vector3, weight: number): void {
  bone.getWorldPosition(a);
  child.getWorldPosition(b);
  from.subVectors(b, a);
  if (from.lengthSq() < 1e-8) return;
  from.normalize();
  to.copy(from).lerp(target, weight).normalize();
  turn.setFromUnitVectors(from, to);
  bone.getWorldQuaternion(world);
  world.premultiply(turn);
  if (bone.parent) {
    bone.parent.getWorldQuaternion(parent);
    world.premultiply(parent.invert());
  }
  bone.quaternion.copy(world);
  bone.updateMatrixWorld(true);
}

/** Metres of air under a hanging foot at which it hangs all the way. */
const HANG_FULL_M = 0.08;

/** How far the knees open to each side, as a share of the thigh. */
const KNEE_SPLAY = 0.2;

const UP = new Vector3(0, 1, 0);
const side = new Vector3();
const knee = new Vector3();
const footWas = [new Quaternion(), new Quaternion()] as const;

/**
 * Bends both legs into a seated pose. `forward` is the way he faces, level,
 * in the world; `weight` 0 leaves the clip alone and 1 is fully seated.
 *
 * The thighs lie level along the seat and the shins hang from the knee. On a
 * low seat a hanging shin would go through the floor, so with `ankleY`, the
 * height his ankles are at when his soles are down, each shin swings out in
 * front just enough to stand its foot on the floor instead. A foot that
 * reaches the floor lies on it as it does when he stands (`soles`, or the
 * way the clip held it where nobody read them); one that does not hangs,
 * toes down, and never further down than there is air under it.
 */
export function bendLegs(
  legs: readonly Leg[],
  forward: Vector3,
  weight: number,
  ankleY = -Infinity,
  soles?: readonly Sole[],
  most?: number,
): void {
  if (weight <= 0.001) return;
  ahead.copy(forward).setY(0).normalize();
  side.set(ahead.z, 0, -ahead.x);
  legs.forEach((leg, index) => {
    const which = index === 0 ? 0 : 1;
    const sole = soles?.[which];
    const downY = ankleY + (sole?.above ?? 0);
    const was = footWas[which];
    leg.foot.getWorldQuaternion(was);
    leg.thigh.getWorldPosition(a);
    leg.shin.getWorldPosition(knee);
    leg.foot.getWorldPosition(b);
    const shinLength = knee.distanceTo(b);
    const thighLength = a.distanceTo(knee);
    const need = a.y - shinLength - downY;
    const thighDrop = thighDropFor(need, thighLength, tipToeM(sole?.reach ?? 0), most);
    /* 0 with a foot on the floor, 1 with the whole ankle's drop under it. */
    const under = need - Math.sin(thighDrop) * thighLength;
    const air = MathUtils.clamp((under - tipToeM(sole?.reach ?? 0)) / HANG_FULL_M, 0, 1);
    want
      .copy(ahead)
      .multiplyScalar(Math.cos(thighDrop))
      .addScaledVector(side, index === 0 ? KNEE_SPLAY : -KNEE_SPLAY)
      .setY(-Math.sin(thighDrop))
      .normalize();
    aim(leg.thigh, leg.shin, want, weight);
    leg.shin.getWorldPosition(knee);
    const reach = MathUtils.clamp((knee.y - downY) / Math.max(1e-4, shinLength), 0, 1);
    const drop = Math.min(reach, Math.cos(SHIN_AHEAD[which] * air));
    want
      .copy(ahead)
      .multiplyScalar(Math.sqrt(1 - drop * drop))
      .setY(-drop);
    aim(leg.shin, leg.foot, want, weight);
    let droop = TOES_DOWN[which] * air;
    if (sole !== undefined) {
      /* Nearly down, he is on his toes: as far as they go, and no lower than the floor. */
      droop = MathUtils.lerp(REST.seat.feet.reach.tipToes * MathUtils.DEG2RAD, droop, air);
      was.setFromAxisAngle(UP, Math.atan2(ahead.x, ahead.z)).multiply(sole.turn);
      const gap = Math.max(0, leg.foot.getWorldPosition(b).y - downY);
      droop = Math.min(droop, Math.asin(Math.min(1, gap / Math.max(sole.reach, 1e-4))));
    }
    if (droop > 0) was.premultiply(turn.setFromAxisAngle(side, droop));
    turnTo(leg.foot, was, weight);
  });
}

/** Turns `bone` towards a turn in the world. */
function turnTo(bone: Object3D, target: Quaternion, weight: number): void {
  bone.getWorldQuaternion(world).slerp(target, weight);
  if (bone.parent) world.premultiply(bone.parent.getWorldQuaternion(parent).invert());
  bone.quaternion.copy(world);
  bone.updateMatrixWorld(true);
}
