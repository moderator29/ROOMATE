/**
 * Feet that stay where they are put.
 *
 * A walk clip swings the legs at one speed in one direction. A raccoon in a
 * game darts sideways, stops dead and darts back, facing half towards the
 * player, and under a clip his feet slide. Here each foot is planted at a
 * spot on the floor and does not move until it steps: one at a time, to
 * where the body is going to be. `Feet` plans the steps; `Limbs` bends the
 * legs to them, over whatever clip has the rest of him.
 */

import { Quaternion, Vector3, type Object3D } from 'three';
import { elbowFor, findArms, gripPaws, type Arm } from '../../scene/pawGrip.ts';
import { aim, findLegs, type Leg } from '../../scene/seatedLegs.ts';

export interface FootSpot {
  x: number;
  z: number;
  /** Metres off the floor: nothing while it is planted. */
  y: number;
  /** The way it points, radians. */
  yaw: number;
}

export interface FeetBody {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  /** Metres a second. */
  readonly vx: number;
  readonly vz: number;
}

interface Foot extends FootSpot {
  /** 0 to 1 through a step, or null while it is planted. */
  step: number | null;
  fromX: number;
  fromZ: number;
  fromYaw: number;
}

/** Seconds a step takes, standing about and flat out. */
const STEP_SLOW = 0.2;
const STEP_FAST = 0.1;
/** Metres a second at which the steps are as quick as they get. */
const FAST = 3;
/** How high a foot comes up. */
const LIFT = 0.075;
/** Under this speed he is only shifting his weight. */
const MOVING = 0.15;
/** Standing, a foot this far from where it belongs steps back to it. */
const TIDY = 0.045;
/** A planted foot further behind than this hurries the other one down. */
const STRETCH = 0.16;
/** And this far behind it leaves the floor whatever the other one is doing: he is running. */
const LEAVES = 0.21;

export class Feet {
  readonly left: FootSpot;
  readonly right: FootSpot;
  readonly #feet: readonly [Foot, Foot];
  readonly #rest: readonly [readonly [number, number], readonly [number, number]];

  /** `rest`: where each ankle is when he stands, metres across and ahead of the middle of him. */
  constructor(
    rest: readonly [readonly [number, number], readonly [number, number]],
    body: FeetBody,
  ) {
    this.#rest = rest;
    const plant = (which: 0 | 1): Foot => {
      const at = this.#home(which, body, 0);
      return { ...at, y: 0, yaw: body.facing, step: null, fromX: at.x, fromZ: at.z, fromYaw: 0 };
    };
    this.#feet = [plant(0), plant(1)];
    [this.left, this.right] = this.#feet;
  }

  /** Where a foot belongs under the body, that many seconds from now. */
  #home(which: 0 | 1, body: FeetBody, ahead: number): { x: number; z: number } {
    const [across, front] = this.#rest[which];
    const cos = Math.cos(body.facing);
    const sin = Math.sin(body.facing);
    return {
      x: body.x + across * cos + front * sin + body.vx * ahead,
      z: body.z - across * sin + front * cos + body.vz * ahead,
    };
  }

  #behind(which: 0 | 1, body: FeetBody): number {
    const at = this.#home(which, body, 0);
    const foot = this.#feet[which];
    return Math.hypot(foot.x - at.x, foot.z - at.z);
  }

  /** Metres the body should ride above a flat stand: a little up on every step. */
  get bob(): number {
    const [a, b] = this.#feet;
    return 0.02 * Math.max(Math.sin(Math.PI * (a.step ?? 0)), Math.sin(Math.PI * (b.step ?? 0)));
  }

  update(body: FeetBody, delta: number): void {
    const speed = Math.hypot(body.vx, body.vz);
    const quick = Math.min(1, speed / FAST);
    const seconds = STEP_SLOW + (STEP_FAST - STEP_SLOW) * quick;
    const [left, right] = this.#feet;
    if (left.step === null && right.step === null) {
      const l = this.#behind(0, body);
      const r = this.#behind(1, body);
      if (speed > MOVING || Math.max(l, r) > TIDY) this.#lift(l > r ? left : right);
    }
    ([0, 1] as const).forEach((which) => {
      const foot = this.#feet[which];
      if (foot.step === null && this.#behind(which, body) > LEAVES) this.#lift(foot);
      if (foot.step === null) return;
      const other = this.#behind(which === 0 ? 1 : 0, body);
      const hurry = 1 + Math.max(0, other - STRETCH) * 22;
      foot.step = Math.min(1, foot.step + (delta * hurry) / seconds);
      /* It lands as far in front as it will be behind when it next leaves. */
      const to = this.#home(which, body, seconds * (1 - foot.step) + seconds * 0.5 * quick);
      const k = foot.step * foot.step * (3 - 2 * foot.step);
      foot.x = foot.fromX + (to.x - foot.fromX) * k;
      foot.z = foot.fromZ + (to.z - foot.fromZ) * k;
      foot.yaw = foot.fromYaw + (body.facing - foot.fromYaw) * k;
      foot.y = LIFT * (0.55 + 0.45 * quick) * Math.sin(Math.PI * foot.step);
      if (foot.step >= 1) {
        foot.step = null;
        foot.y = 0;
      }
    });
  }

  #lift(foot: Foot): void {
    foot.step = 0;
    foot.fromX = foot.x;
    foot.fromZ = foot.z;
    foot.fromYaw = foot.yaw;
  }
}

const hip = new Vector3();
const ankle = new Vector3();
const knee = new Vector3();
const bend = new Vector3();
const towards = new Vector3();
const spun = new Quaternion();
const held = new Quaternion();
const parent = new Quaternion();
const UP = new Vector3(0, 1, 0);

const wrists = [new Vector3(), new Vector3()] as const;

/** Where the middle of the palm is, as a share of the way from the wrist to the fingertips. */
const PALM = 0.5;

/** A leg never quite locks: this much of its length is as far as it goes. */
const LEG_REACH = 0.985;

/** Turns a bone to face a way in the world. */
function faceTo(bone: Object3D, world: Quaternion): void {
  if (bone.parent) world.premultiply(bone.parent.getWorldQuaternion(parent).invert());
  bone.quaternion.copy(world);
  bone.updateMatrixWorld(true);
}

/** One raccoon's arms and legs, found on his skeleton and bent after his clip has played. */
export class Limbs {
  readonly legs: readonly Leg[];
  readonly #arms: readonly Arm[];
  readonly #fingers: readonly (Object3D | undefined)[];
  /** How high his ankles are with his soles down, and where they rest under him. */
  readonly #ankleY: number;
  readonly rest: readonly [readonly [number, number], readonly [number, number]];

  private constructor(
    legs: readonly Leg[],
    arms: readonly Arm[],
    fingers: readonly (Object3D | undefined)[],
    body: Object3D,
  ) {
    this.legs = legs;
    this.#arms = arms;
    this.#fingers = fingers;
    const [l, r] = legs.map((leg) => body.worldToLocal(leg.foot.getWorldPosition(new Vector3())));
    this.rest = [
      [l?.x ?? 0.1, l?.z ?? 0],
      [r?.x ?? -0.1, r?.z ?? 0],
    ];
    this.#ankleY = Math.min(l?.y ?? 0.06, r?.y ?? 0.06);
  }

  /** Null until his model has loaded. `body` stands where he does, unturned; read him while he idles. */
  static find(body: Object3D): Limbs | null {
    const bones = new Map<string, Object3D>();
    body.traverse((child) => {
      if (child.name.startsWith('mixamorig')) bones.set(child.name.replace(':', ''), child);
    });
    const find = (name: string): Object3D | undefined => bones.get(name.replace(':', ''));
    const legs = findLegs(find);
    const fingers = ['Left', 'Right'].map((side) => find(`mixamorig:${side}HandMiddle4`));
    return legs.length === 0 ? null : new Limbs(legs, findArms(find), fingers, body);
  }

  /** How far the hips must come down for both feet to reach their spots, metres. `floor` is what he stands on. */
  drop(feet: Feet, floor = 0): number {
    let most = 0;
    this.legs.forEach((leg, i) => {
      const spot = i === 0 ? feet.left : feet.right;
      leg.thigh.getWorldPosition(hip);
      const long =
        (hip.distanceTo(leg.shin.getWorldPosition(knee)) +
          knee.distanceTo(leg.foot.getWorldPosition(ankle))) *
        LEG_REACH;
      const flat = Math.min(long * 0.9, Math.hypot(hip.x - spot.x, hip.z - spot.z));
      const tall = Math.sqrt(long * long - flat * flat);
      most = Math.max(most, hip.y - (floor + this.#ankleY + spot.y) - tall);
    });
    return most;
  }

  /** Both feet to their spots, knees ahead, soles level. */
  stand(feet: Feet, facing: number, floor = 0): void {
    this.legs.forEach((leg, i) => {
      const spot = i === 0 ? feet.left : feet.right;
      leg.foot.getWorldQuaternion(held).premultiply(spun.setFromAxisAngle(UP, spot.yaw - facing));
      leg.thigh.getWorldPosition(hip);
      leg.shin.getWorldPosition(knee);
      leg.foot.getWorldPosition(ankle);
      const thigh = hip.distanceTo(knee);
      const shin = knee.distanceTo(ankle);
      ankle.set(spot.x, floor + this.#ankleY + spot.y, spot.z);
      towards.set(Math.sin(facing), 0, Math.cos(facing)).add(hip);
      elbowFor(hip, ankle, towards, thigh, shin, bend);
      aim(leg.thigh, leg.shin, knee.subVectors(bend, hip).normalize(), 1);
      leg.shin.getWorldPosition(knee);
      aim(leg.shin, leg.foot, bend.subVectors(ankle, knee).normalize(), 1);
      faceTo(leg.foot, held);
    });
  }

  /** Where a shoulder is, in the world: 0 for his left. */
  shoulder(which: 0 | 1, out: Vector3): Vector3 {
    return this.#arms[which]?.upper.getWorldPosition(out) ?? out.set(0, 0, 0);
  }

  /**
   * Both palms on to a thing, left then right: the middle of the palm at
   * `palms`, the fingers pointing on to `tips`. An arm too short for it goes
   * as far as it will.
   */
  grasp(palms: readonly Vector3[], tips: readonly Vector3[], weight: number): void {
    this.#arms.forEach((arm, i) => {
      const palm = palms[i];
      const finger = this.#fingers[i];
      const at = wrists[i === 0 ? 0 : 1];
      if (palm === undefined) return;
      arm.upper.getWorldPosition(hip);
      arm.hand.getWorldPosition(ankle);
      const long = finger === undefined ? 0 : finger.getWorldPosition(knee).distanceTo(ankle);
      at.copy(palm).addScaledVector(bend.subVectors(palm, hip).normalize(), -long * PALM);
    });
    gripPaws(this.#arms, wrists, weight);
    this.#arms.forEach((arm, i) => {
      const tip = tips[i];
      const finger = this.#fingers[i];
      if (tip === undefined || finger === undefined) return;
      arm.hand.getWorldPosition(ankle);
      aim(arm.hand, finger, bend.subVectors(tip, ankle).normalize(), weight);
    });
  }
}
