/**
 * The life drawn over a raccoon's clips: breath, weight, a look round, arms
 * that swing, a body that rises between steps and hands that move while
 * talking. `docs/DECISIONS.md`, 9 December: the founder's word for every
 * character on screen was *stiff*.
 *
 * Everything here runs after the mixer has posed the skeleton and before
 * the frame is drawn, and turns bones about axes in the **world** — the
 * body's own up, forward and side — rather than about each bone's local
 * axes, because the generated rigs do not agree on which local axis is
 * which and a world axis means the same thing on all of them.
 *
 * The walk's own rhythm is read off the feet rather than off a clock: how
 * far the left foot is ahead of the right says where in the stride the
 * body is, so the arms and the bounce are locked to whatever the clip is
 * doing at whatever speed it is being played.
 *
 * The tuning is `MOTION_LIFE` and `SIT_POSE` in `packages/content`.
 */

import { MathUtils, Quaternion, Vector3, type Object3D } from 'three';
import {
  FACE_FEEL,
  IDLE_ARM_RELAX,
  HEAD_AHEAD,
  IDLE_HEAD,
  LOOK_AT,
  MOOD_ARMS,
  MOTION_LIFE,
  SIT_POSE,
  SLEEP_BREATH,
  type MoodPosture,
} from '@roomate/content';
import { aim } from './seatedLegs.ts';
import { findBone } from './studio/idlePose.ts';

export interface LifeRig {
  /** The object the body faces with: its world turn is the body's. */
  readonly root: Object3D;
  readonly spine: Object3D | undefined;
  readonly chest: Object3D | undefined;
  readonly neck: Object3D | undefined;
  readonly head: Object3D | undefined;
  readonly arm: readonly [Object3D | undefined, Object3D | undefined];
  readonly fore: readonly [Object3D | undefined, Object3D | undefined];
  readonly hand: readonly [Object3D | undefined, Object3D | undefined];
  readonly thigh: readonly [Object3D | undefined, Object3D | undefined];
  readonly shin: readonly [Object3D | undefined, Object3D | undefined];
  readonly foot: readonly [Object3D | undefined, Object3D | undefined];
  /** How much of a look round this body takes: `LOOK_SCALE` in content. */
  readonly lookScale: number;
  /** The way the face points, in the head bone's own space, read off the bind pose. */
  readonly faceAhead: Vector3 | null;
  /** The same for his chest. */
  readonly chestAhead: Vector3 | null;
}

/** The body's forward, carried into a bone's own space while the skeleton is in its bind pose. */
function aheadIn(root: Object3D, bone: Object3D): Vector3 {
  root.updateMatrixWorld(true);
  const rootTurn = root.getWorldQuaternion(new Quaternion());
  const boneTurn = bone.getWorldQuaternion(new Quaternion());
  return new Vector3(0, 0, 1).applyQuaternion(rootTurn).applyQuaternion(boneTurn.invert());
}

/** The bones the life layer turns, looked up once per skeleton. */
export function resolveLifeRig(root: Object3D, skeleton: Object3D = root, lookScale = 1): LifeRig {
  const bone = (name: string): Object3D | undefined => findBone(skeleton, `mixamorig:${name}`);
  const head = bone('Head');
  const chest = bone('Spine2');
  return {
    root,
    lookScale,
    faceAhead: head === undefined ? null : aheadIn(root, head),
    chestAhead: chest === undefined ? null : aheadIn(root, chest),
    spine: bone('Spine'),
    chest,
    neck: bone('Neck'),
    head,
    arm: [bone('LeftArm'), bone('RightArm')],
    fore: [bone('LeftForeArm'), bone('RightForeArm')],
    hand: [bone('LeftHand'), bone('RightHand')],
    thigh: [bone('LeftUpLeg'), bone('RightUpLeg')],
    shin: [bone('LeftLeg'), bone('RightLeg')],
    foot: [bone('LeftFoot'), bone('RightFoot')],
  };
}

export interface LifeState {
  /** Seconds this body has been alive, offset per body so no two breathe together. */
  elapsed: number;
  lookYaw: number;
  lookPitch: number;
  /** How much of the clip's own head turn a given look has taken over, 0 to 1. */
  aimed: number;
  /** How far his shoulders have come round after a look his head cannot reach, radians. */
  shoulderYaw: number;
  /** Whether he was given a look last frame. */
  given: boolean;
  /** How far he has gone over from his own looks round to one he is given, 0 to 1. */
  told: number;
  /** How much of `HEAD_AHEAD` holds his face just now, 0 to 1. */
  ahead: number;
  /** Radians the idle clip may turn the head just now: eases between `IDLE_HEAD`'s two limits. */
  headLimit: number;
  wantYaw: number;
  wantPitch: number;
  /** Seconds until the head picks somewhere new to look. */
  nextLook: number;
  /** The widest the feet have been apart lately, metres: the stride's scale. */
  stride: number;
  /** The stride a beat late: what the loose wrists follow. */
  late: number;
  /** A small generator of its own, so a look is not `Math.random`. */
  seed: number;
}

export function createLifeState(seed: number): LifeState {
  const state: LifeState = {
    elapsed: 0,
    lookYaw: 0,
    lookPitch: 0,
    aimed: 0,
    shoulderYaw: 0,
    given: false,
    told: 0,
    ahead: 0,
    headLimit: IDLE_HEAD.maxYawDegrees * (Math.PI / 180),
    wantYaw: 0,
    wantPitch: 0,
    nextLook: 0,
    stride: 0.05,
    late: 0,
    seed: (Math.abs(Math.floor(seed)) % 2147483646) + 1,
  };
  state.elapsed = next(state) * 30;
  state.nextLook = MOTION_LIFE.look.everyMin * next(state);
  return state;
}

/** Park–Miller: deterministic per body, and nothing to do with the sim's dice. */
function next(state: LifeState): number {
  state.seed = (state.seed * 48271) % 2147483647;
  return (state.seed - 1) / 2147483646;
}

export interface LifeInput {
  readonly delta: number;
  /** Metres a second, as drawn. */
  readonly speed: number;
  /** 0 standing still, 1 at walking pace and above. */
  readonly moving: number;
  readonly talking?: boolean;
  /**
   * Somebody to look at, as a turn from where the body faces: radians, yaw
   * positive to his left, pitch positive down (`lookToward`). Null to look
   * round as he pleases. The neck and head take their shares (`LOOK_AT`).
   */
  readonly lookAt?: { readonly yaw: number; readonly pitch: number } | null;
  /** Extra head drop for a nod, radians, already shaped by the caller. */
  readonly nod?: number;
  /** The right forearm raised to hold something up to read, radians (a phone). */
  readonly hold?: number;
  /** How the feeling sits in the body, degrees (`EXPRESSION_POSTURE`), already eased. */
  readonly posture?: MoodPosture | null;
  /** How much he is standing in the generated idle, 0 to 1: lets its offered arm down. */
  readonly idle?: number;
  /** Only standing there: his own stand is playing, and its arms may be taken from it. */
  readonly atRest?: boolean;
  /** Peering over his shades, 0 to 1 (`FaceDriver.peer`): the chin dips so the eyes clear the frame. */
  readonly peer?: number;
  /** The clip's head turn is the act (`HEAD_ACTS`): a look goes on top of it, not in its place. */
  readonly headActs?: boolean;
  /** On his feet with nothing to keep his shoulders where they are: they may follow a look round. */
  readonly standing?: boolean;
  /** Something at his lips, 0 to 1: his head keeps to it, whoever he is looking at (`LOOK_AT.sippingShare`). */
  readonly sipping?: number;
  /** Stood or sat with his head no part of the act: untold where to look, he faces ahead (`HEAD_AHEAD`). */
  readonly facesAhead?: boolean;
  /** The idle clip is what is playing, so its head turn is held (`IDLE_HEAD`). */
  readonly idleClip?: boolean;
  /** A line or an emote is playing: the idle's head turn is taken out. */
  readonly acting?: boolean;
  /** His own way of walking (`GAIT_MANNER`), as the walk rig has it this frame. */
  readonly manner?: WalkCarriage | null;
}

/** A raccoon's manner on the move, worked out for one frame: shares of the plain walk, and radians. */
export interface WalkCarriage {
  /** How far he is into his stride, 0 to 1: full at a stroll. */
  readonly on: number;
  readonly bounce: number;
  readonly armSwing: number;
  readonly twist: number;
  /** The chest carried forward (under 0, back). */
  readonly lean: number;
  /** The body rolled to his left, over the planted foot. */
  readonly roll: number;
  /** The chin carried down (under 0, up). */
  readonly head: number;
  /** The elbows bent up, over what the clips have. */
  readonly elbow: number;
  /** The chest carried out ahead of him. */
  readonly chest: number;
  /** The arms carried out from his sides. */
  readonly arms: number;
  /** How far the last footfall has his body down this moment, metres. */
  readonly thud: number;
  /** The head's own dip this moment, a beat behind the hips. */
  readonly bob: number;
  /** The shoulders turned to slip past somebody, radians to his left. */
  readonly slip: number;
  /** How loose the wrists are, 0 to 1: 0 with something in the paws. */
  readonly loose: number;
}

/** Where a point is from a body: yaw and pitch, as `LifeInput.lookAt` wants them. */
export function lookToward(
  from: { readonly x: number; readonly y: number; readonly z: number },
  facing: number,
  to: { readonly x: number; readonly y: number; readonly z: number },
): { readonly yaw: number; readonly pitch: number } {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const ahead = dx * Math.sin(facing) + dz * Math.cos(facing);
  const across = dx * Math.cos(facing) - dz * Math.sin(facing);
  const flat = Math.hypot(dx, dz);
  return {
    yaw: Math.atan2(across, ahead),
    pitch: -Math.atan2(to.y - from.y, Math.max(flat, 0.05)),
  };
}

/** The eyes' share of a look: what the head has not turned yet, as a gaze from -1 to 1. */
export function eyesFor(
  state: LifeState,
  look: { readonly yaw: number; readonly pitch: number },
): { readonly x: number; readonly y: number } {
  const turned = LOOK_AT.neck + LOOK_AT.head;
  return {
    x: MathUtils.clamp((look.yaw - state.lookYaw * turned) / LOOK_AT.eyeReach, -1, 1),
    y: MathUtils.clamp(-(look.pitch - state.lookPitch * turned) / LOOK_AT.eyeReach, -1, 1),
  };
}

const UP = new Vector3(0, 1, 0);
const side = new Vector3();
const forward = new Vector3();
const facing = new Quaternion();
const parentTurn = new Quaternion();
const turn = new Quaternion();
const axis = new Vector3();
const left = new Vector3();
const right = new Vector3();
const headUp = new Vector3();
const headTurn = new Quaternion();

/** Turns a bone about an axis given in the world, whatever its parents are doing. */
function turnInWorld(bone: Object3D | undefined, worldAxis: Vector3, angle: number): void {
  if (bone === undefined || Math.abs(angle) < 1e-5) return;
  if (bone.parent === null) parentTurn.identity();
  else bone.parent.getWorldQuaternion(parentTurn);
  axis.copy(worldAxis).applyQuaternion(parentTurn.invert());
  turn.setFromAxisAngle(axis, angle);
  bone.quaternion.premultiply(turn);
  bone.updateMatrixWorld(true);
}

function bodyAxes(root: Object3D): void {
  root.getWorldQuaternion(facing);
  forward.set(0, 0, 1).applyQuaternion(facing).setY(0).normalize();
  side.crossVectors(UP, forward).normalize();
}

const faceNow = new Vector3();

/**
 * Holds the head turn the idle clip put on to `IDLE_HEAD`, before any look
 * of the life layer's own is added: measured as the face's heading against
 * the body's, and the excess given back through the neck and the head.
 */
function holdIdleHead(rig: LifeRig, state: LifeState, input: LifeInput, up: number): void {
  const rad = Math.PI / 180;
  const wanted =
    (input.acting === true ? IDLE_HEAD.actingYawDegrees : IDLE_HEAD.maxYawDegrees) * rad;
  state.headLimit = MathUtils.damp(state.headLimit, wanted, IDLE_HEAD.rate, input.delta);
  if (input.idleClip !== true) return;
  faceWithin(rig, state.headLimit, up);
}

const chestNow = new Vector3();
const across = new Vector3();
const axisUp = new Vector3();
/** Nearer to straight up or down than this, a bone faces no way in particular. */
const FACES_LEAST = 0.4;

/** Which way a bone faces on the floor, or false when it faces the ceiling or the ground. */
function facesNow(bone: Object3D, ahead: Vector3, out: Vector3): boolean {
  out.copy(ahead).applyQuaternion(bone.getWorldQuaternion(headTurn)).setY(0);
  if (out.length() < FACES_LEAST) return false;
  out.normalize();
  return true;
}

/** Out along a chest, towards the neck: every joint in the cast points at its child. */
const ALONG = new Vector3(0, 1, 0);

/**
 * How far over he is, 0 upright to 1 lying down. A look is a turn about the
 * upright, which lying down is no turn of the neck but a roll of the whole
 * head over the cushion.
 */
function lyingDown(rig: LifeRig): number {
  if (rig.chest === undefined) return 0;
  const { from, to } = LOOK_AT.lying;
  axisUp.copy(ALONG).applyQuaternion(rig.chest.getWorldQuaternion(headTurn));
  return 1 - MathUtils.smoothstep(axisUp.y, to, from);
}

/** Gives back this share of whatever his face is turned past `most` radians from the way his body faces. */
function faceWithin(rig: LifeRig, most: number, share: number): void {
  if (share < 1e-3 || rig.head === undefined || rig.faceAhead === null) return;
  if (!facesNow(rig.head, rig.faceAhead, faceNow)) return;
  const yaw = Math.atan2(forward.z * faceNow.x - forward.x * faceNow.z, forward.dot(faceNow));
  const fix = (MathUtils.clamp(yaw, -most, most) - yaw) * share;
  turnInWorld(rig.neck, UP, fix * IDLE_HEAD.neck);
  turnInWorld(rig.head, UP, fix * (1 - IDLE_HEAD.neck));
}

/** Takes this share of whatever turn his head has now back towards the way his body faces. */
function faceForward(rig: LifeRig, share: number): void {
  if (share < 1e-3 || rig.head === undefined || rig.faceAhead === null) return;
  if (!facesNow(rig.head, rig.faceAhead, faceNow)) return;
  const yaw = Math.atan2(forward.z * faceNow.x - forward.x * faceNow.z, forward.dot(faceNow));
  turnInWorld(rig.neck, UP, -yaw * share * IDLE_HEAD.neck);
  turnInWorld(rig.head, UP, -yaw * share * (1 - IDLE_HEAD.neck));
}

/** Nobody looks past his own shoulder blade: gives back whatever is over `LOOK_AT.mostYaw`. */
function holdNeck(rig: LifeRig, free: number, up: number): void {
  const { chest, head, chestAhead, faceAhead } = rig;
  if (chest === undefined || head === undefined || chestAhead === null || faceAhead === null)
    return;
  if (up <= 0) return;
  /*
   * Not so far up that we look at the underside of his chin, nor down till he
   * has no face. First of the two: a face straight down faces no way round.
   */
  faceNow.copy(faceAhead).applyQuaternion(head.getWorldQuaternion(headTurn));
  const chin = Math.asin(MathUtils.clamp(faceNow.y, -1, 1));
  const over = (chin - MathUtils.clamp(chin, -LOOK_AT.mostDown, LOOK_AT.mostUp)) * (1 - free) * up;
  axisUp.crossVectors(UP, faceNow);
  if (axisUp.lengthSq() > 1e-6) turnInWorld(head, axisUp.normalize(), over);
  if (!facesNow(chest, chestAhead, chestNow) || !facesNow(head, faceAhead, faceNow)) return;
  const yaw = Math.atan2(chestNow.z * faceNow.x - chestNow.x * faceNow.z, chestNow.dot(faceNow));
  const fix = (MathUtils.clamp(yaw, -LOOK_AT.mostYaw, LOOK_AT.mostYaw) - yaw) * up;
  turnInWorld(rig.neck, UP, fix * IDLE_HEAD.neck);
  turnInWorld(head, UP, fix * (1 - IDLE_HEAD.neck));
}

/**
 * Where in the stride the body is, -1 to 1: positive with the left foot
 * ahead. Read off the posed skeleton, so it is the clip's own rhythm.
 */
function strideOf(rig: LifeRig, state: LifeState, delta: number): number {
  const [l, r] = rig.foot;
  if (l === undefined || r === undefined) return 0;
  l.getWorldPosition(left);
  r.getWorldPosition(right);
  const apart = left.sub(right).dot(forward);
  state.stride = Math.max(Math.abs(apart), state.stride * Math.exp(-delta * 0.4), 0.05);
  return MathUtils.clamp(apart / state.stride, -1, 1);
}

/**
 * How far an arm is hanging with nothing to do, 0 to 1. A mood may do as it
 * likes with that one. An arm the clip has raised or bent is busy: a pointing
 * paw with a cross raccoon's elbow added to it went into his own head.
 */
export function armFree(rig: LifeRig, index: 0 | 1): number {
  const shoulder = rig.arm[index];
  const elbow = rig.fore[index];
  const wrist = rig.hand[index];
  if (shoulder === undefined || elbow === undefined || wrist === undefined) return 1;
  shoulder.getWorldPosition(left);
  elbow.getWorldPosition(right);
  const upper = left.sub(right).normalize().dot(UP);
  wrist.getWorldPosition(left);
  const lower = right.sub(left).normalize().dot(UP);
  const { upperFrom, upperFull, lowerFrom, lowerFull } = MOOD_ARMS;
  return (
    MathUtils.smoothstep(upper, upperFrom, upperFull) *
    MathUtils.smoothstep(lower, lowerFrom, lowerFull)
  );
}

const hangs = new Vector3();

/** Lets an arm down to his side by `weight`, wherever his stand had it. Gives back how free it is. */
function dropArm(rig: LifeRig, index: 0 | 1, weight: number): number {
  const free = armFree(rig, index);
  const upper = rig.arm[index];
  const fore = rig.fore[index];
  const hand = rig.hand[index];
  if (weight <= 0 || upper === undefined || fore === undefined || hand === undefined) return free;
  const rad = Math.PI / 180;
  hangs.copy(UP).multiplyScalar(-1);
  hangs.addScaledVector(side, (index === 0 ? 1 : -1) * Math.tan(MOOD_ARMS.hangsOut * rad));
  aim(upper, fore, hangs.normalize(), weight * (1 - free));
  hangs.copy(UP).multiplyScalar(-1);
  hangs.addScaledVector(forward, Math.tan(MOOD_ARMS.hangsAhead * rad));
  aim(fore, hand, hangs.normalize(), weight * (1 - free));
  return Math.max(free, weight);
}

/** How high a joint is, from his waist (0) to his neck (1). */
function heightOn(rig: LifeRig, joint: Object3D | undefined): number {
  if (joint === undefined || rig.spine === undefined || rig.neck === undefined) return 0;
  const waist = rig.spine.getWorldPosition(left).y;
  const neck = rig.neck.getWorldPosition(left).y;
  return (joint.getWorldPosition(left).y - waist) / Math.max(1e-3, neck - waist);
}

/**
 * Lays the life over the pose the mixer just wrote. Returns how far the
 * body should rise this frame, in metres of the rig's own space, for the
 * caller to add to whatever it places the body with.
 */
export function applyLife(rig: LifeRig, state: LifeState, input: LifeInput): number {
  const life = MOTION_LIFE;
  state.elapsed += input.delta;
  rig.root.updateMatrixWorld(true);
  bodyAxes(rig.root);
  const t = state.elapsed;
  const still = 1 - MathUtils.clamp(input.moving, 0, 1);
  const moving = 1 - still;

  /* Every turn about the upright is for somebody who is: lying down it rolls him over the cushion. */
  const up = 1 - lyingDown(rig);
  holdIdleHead(rig, state, input, up);

  /* Breath on the chest, and the weight going from foot to foot. */
  const breath = Math.sin((t / life.breathSeconds) * Math.PI * 2);
  turnInWorld(rig.chest, side, -breath * life.breathPitch * (0.4 + 0.6 * still));
  const shift = Math.sin((t / life.shiftSeconds) * Math.PI * 2);
  turnInWorld(rig.spine, forward, shift * life.shiftRoll * still);

  /* The walk: arms against the legs, shoulders against the hips, a rise. */
  let lift = 0;
  if (moving > 0.01) {
    const s = strideOf(rig, state, input.delta);
    const own = input.manner ?? null;
    const twist = (-s * life.shoulderTwist * (own?.twist ?? 1) + (own?.slip ?? 0)) * moving;
    turnInWorld(rig.chest, UP, twist);
    turnInWorld(rig.head, UP, -twist * life.headAhead);
    for (const [index, sign] of [
      [0, 1],
      [1, -1],
    ] as const) {
      const swing = s * sign * life.armSwing * (own?.armSwing ?? 1) * moving;
      turnInWorld(rig.arm[index], side, swing);
      turnInWorld(rig.arm[index], forward, -sign * (own?.arms ?? 0) * moving);
      turnInWorld(rig.fore[index], side, -Math.max(0, -swing) * (life.elbowSwing / life.armSwing));
    }
    lift =
      life.bounce * (own?.bounce ?? 1) * moving * (1 - Math.abs(s) - 0.5) -
      (own?.thud ?? 0) * moving;
    if (own !== null) {
      /* How he carries himself: the chest, the roll over each foot, the chin. */
      turnInWorld(rig.spine, side, own.lean * own.on);
      turnInWorld(rig.spine, forward, -own.roll * own.on);
      turnInWorld(rig.head, forward, own.roll * life.headSteady * own.on);
      turnInWorld(rig.chest, side, -own.chest * own.on);
      for (const fore of rig.fore) turnInWorld(fore, side, -own.elbow * moving);
      const flop = (s - state.late) * life.wristLag;
      state.late = MathUtils.damp(state.late, s, life.wristRate, input.delta);
      /* The arm swung ahead lets its wrist drop: the left one is ahead with the right foot. */
      const front = life.wristFront * s;
      const [leftHang, rightHang] = [Math.max(0, -front), Math.max(0, front)];
      turnInWorld(rig.hand[0], side, (life.wristHang + leftHang + flop) * own.loose * own.on);
      turnInWorld(rig.hand[1], side, (life.wristHang + rightHang - flop) * own.loose * own.on);
    }
  }

  /*
   * Eyes forward on the move: whatever forward tip the clip and the lean
   * have put on the head is mostly taken back, measured off the head's own
   * up axis (a rig's bones point along +Y towards their child).
   */
  if (moving > 0.01 && rig.head !== undefined) {
    rig.head.getWorldQuaternion(headTurn);
    headUp.set(0, 1, 0).applyQuaternion(headTurn);
    /* Only a nod's worth: a head read upside down must never be turned round. */
    const tip = MathUtils.clamp(Math.atan2(headUp.dot(forward), headUp.dot(UP)), -0.35, 0.35);
    turnInWorld(rig.head, side, -tip * life.headLevel * (input.manner?.on ?? moving));
    /* His own carriage of it goes on after, or the levelling takes it away. */
    const own = input.manner ?? null;
    if (own !== null) turnInWorld(rig.head, side, own.head * own.on + own.bob * moving);
  }

  /* A look round, now and then, mostly while standing. */
  state.nextLook -= input.delta;
  if (state.nextLook <= 0) {
    const look = life.look;
    state.nextLook = look.everyMin + (look.everyMax - look.everyMin) * next(state);
    const away = next(state) < 0.35;
    state.wantYaw = away ? 0 : (next(state) * 2 - 1) * look.yaw;
    state.wantPitch = away ? 0 : (next(state) * 2 - 1) * look.pitch;
  }
  const target = input.lookAt ?? null;
  if (target !== null) {
    state.wantYaw = MathUtils.clamp(target.yaw, -LOOK_AT.maxYaw, LOOK_AT.maxYaw);
    state.wantPitch = MathUtils.clamp(target.pitch, -LOOK_AT.maxPitch, LOOK_AT.maxPitch);
  } else if (state.given) {
    /* Let go of, he looks ahead again until he next looks round for himself. */
    state.wantYaw = 0;
    state.wantPitch = 0;
  }
  state.given = target !== null;
  /* Told where to look, he looks there: the clip's own turn of the head is given back first. */
  const aimed = target !== null && input.headActs !== true ? (1 - (input.sipping ?? 0)) * up : 0;
  const pull = target === null ? LOOK_AT.release : LOOK_AT.rate;
  state.aimed = MathUtils.damp(state.aimed, aimed, pull, input.delta);
  faceForward(rig, state.aimed);
  /* Eyes, then the head, then whatever is left over from the shoulders. */
  const { shoulders } = LOOK_AT;
  const rest = target === null || input.standing !== true ? 0 : target.yaw - state.wantYaw;
  const round = MathUtils.clamp(rest * shoulders.share, -shoulders.most, shoulders.most) * still;
  state.shoulderYaw = MathUtils.damp(state.shoulderYaw, round, shoulders.rate, input.delta);
  turnInWorld(rig.chest, UP, state.shoulderYaw);
  const looks = target === null ? MathUtils.lerp(life.look.rate, pull, state.told) : pull;
  state.lookYaw = MathUtils.damp(state.lookYaw, state.wantYaw, looks, input.delta);
  state.lookPitch = MathUtils.damp(state.lookPitch, state.wantPitch, looks, input.delta);
  const free =
    (1 - (input.sipping ?? 0) * (1 - LOOK_AT.sippingShare)) *
    MathUtils.lerp(LOOK_AT.lying.share, 1, up);
  /*
   * Looking at somebody, neck and head take their shares whatever he is doing;
   * looking round for himself, as much as he cares to. One goes over into the
   * other: changed at once, his head sprang back half a turn as a look ended.
   */
  state.told = MathUtils.damp(state.told, target === null ? 0 : 1, pull, input.delta);
  const looking = (0.3 + 0.7 * still) * rig.lookScale;
  const share = (own: number, given: number): number =>
    MathUtils.lerp(own * looking, given, state.told) * free;
  turnInWorld(rig.neck, UP, state.lookYaw * share(0.4, LOOK_AT.neck));
  turnInWorld(rig.head, UP, state.lookYaw * share(0.6, LOOK_AT.head));
  /* Up or down the way he is looking: about his body's own side it laid his head on his shoulder. */
  if (
    rig.head === undefined ||
    rig.faceAhead === null ||
    !facesNow(rig.head, rig.faceAhead, faceNow)
  )
    across.copy(side);
  else across.crossVectors(UP, faceNow).normalize();
  turnInWorld(rig.neck, across, state.lookPitch * share(0, LOOK_AT.neck));
  turnInWorld(rig.head, across, state.lookPitch * share(1, LOOK_AT.head));
  turnInWorld(rig.head, side, (input.nod ?? 0) * free);

  /* The idle's offered paw let down, so both arms hang when he just stands. */
  const relax = (input.idle ?? 0) * still * (Math.PI / 180);
  turnInWorld(rig.fore[0], side, IDLE_ARM_RELAX.leftElbow * relax);
  turnInWorld(rig.fore[1], side, IDLE_ARM_RELAX.rightElbow * relax);

  /* The feeling in the body: the spine and chest bend, the head drops or lifts and tips. */
  const posture = input.posture ?? null;
  if (posture !== null) {
    const rad = Math.PI / 180;
    /* Before the back bends: afterwards nothing hangs plumb. */
    const letGo =
      input.atRest === true ? MathUtils.smoothstep(posture.elbows, ...MOOD_ARMS.letGo) : 0;
    const loose = [dropArm(rig, 0, letGo), dropArm(rig, 1, letGo)] as const;
    const high = [heightOn(rig, rig.hand[0]), heightOn(rig, rig.hand[1])] as const;
    const { restsTo, restsShare, faceFrom, headStill, inMost, outWithElbow } = MOOD_ARMS;
    /* A paw at his face, or an elbow up beside it. */
    const atFace = Math.max(
      MathUtils.smoothstep(Math.max(high[0], heightOn(rig, rig.fore[0])), ...faceFrom),
      MathUtils.smoothstep(Math.max(high[1], heightOn(rig, rig.fore[1])), ...faceFrom),
    );
    const nods = 1 - headStill * atFace;
    /* A clip with something in his paws acts the feeling itself: his back adds only a little of it. */
    const back = 1 - (input.sipping ?? 0) * (1 - LOOK_AT.sippingBack);
    turnInWorld(rig.spine, side, posture.spine * back * rad);
    turnInWorld(rig.chest, side, posture.chest * back * rad);
    /*
     * A body with a short or no neck (`lookScale` under 1, the Boss) takes
     * only its share of the head's drop; the rest goes into the chest, so a
     * slump bends the back instead of burying the head in the chest.
     */
    turnInWorld(rig.head, side, posture.head * rig.lookScale * free * nods * rad);
    turnInWorld(rig.chest, side, posture.head * (1 - rig.lookScale) * back * rad);
    turnInWorld(rig.head, forward, posture.tilt * free * nods * rad);
    const bent = (posture.spine + posture.chest + posture.head * (1 - rig.lookScale)) * back;
    for (const [index, out] of [
      [0, 1],
      [1, -1],
    ] as const) {
      /* A hanging arm turned the head's way swings its paw back, so the shoulders go the other way. */
      const his = loose[index] * rad;
      turnInWorld(rig.arm[index], side, -posture.shoulders * his);
      const inward = Math.min(posture.armsIn, inMost) - posture.elbows * outWithElbow;
      turnInWorld(rig.arm[index], forward, -out * inward * his);
      const rests =
        restsShare * (1 - loose[index]) * (1 - MathUtils.smoothstep(high[index], ...restsTo));
      turnInWorld(rig.arm[index], side, -bent * rests * rad);
      turnInWorld(rig.fore[index], side, -posture.elbows * his);
      turnInWorld(rig.thigh[index], side, -posture.knees * rad);
      turnInWorld(rig.shin[index], side, 2 * posture.knees * rad);
      turnInWorld(rig.foot[index], side, -posture.knees * rad);
    }
    /* The recoil lifts the right knee; the shin hangs from it, toes clear of the floor. */
    turnInWorld(rig.thigh[1], side, -posture.footUp * rad);
    turnInWorld(rig.shin[1], side, 1.4 * posture.footUp * rad);
    /* Sleep's breath: slow and deep, the head nodding with it, where shut lids cannot be seen. */
    if (posture.breath > 0.001) {
      const slow = Math.sin((t / SLEEP_BREATH.seconds) * Math.PI * 2);
      turnInWorld(rig.chest, side, -slow * SLEEP_BREATH.chestDegrees * posture.breath * rad);
      turnInWorld(rig.head, side, slow * SLEEP_BREATH.headDegrees * posture.breath * rad);
    }
  }

  /* Peering over the shades: the chin dips and the head comes forward a touch. */
  const peer = input.peer ?? 0;
  if (peer > 0.001) {
    const dip = FACE_FEEL.peer.headDegrees * peer * (Math.PI / 180);
    turnInWorld(rig.head, side, dip * rig.lookScale);
    turnInWorld(rig.chest, side, dip * (1 - rig.lookScale) * 0.6);
  }

  /* Something held up to read: the right forearm comes up, the upper arm a little forward. */
  const hold = input.hold ?? 0;
  if (hold > 0.001) {
    turnInWorld(rig.fore[1], side, -hold);
    turnInWorld(rig.arm[1], side, -hold * 0.35);
  }

  /* Somebody talking talks with their hands. */
  if (input.talking === true) {
    const beat = (t / life.talkSeconds) * Math.PI * 2;
    turnInWorld(rig.fore[1], side, -life.talkGesture * (0.5 + 0.5 * Math.sin(beat)));
    turnInWorld(
      rig.fore[0],
      side,
      -life.talkGesture * 0.5 * (0.5 + 0.5 * Math.sin(beat * 0.7 + 1)),
    );
  }
  /* What the clip, the look round and the feeling came to between them. */
  const ahead = target === null && input.facesAhead === true ? still : 0;
  state.ahead = MathUtils.damp(state.ahead, ahead, HEAD_AHEAD.rate, input.delta);
  faceWithin(rig, (HEAD_AHEAD.degrees * Math.PI) / 180, state.ahead * up);
  holdNeck(rig, input.headActs === true ? 1 : (input.sipping ?? 0), up);
  return lift;
}

/**
 * Folds a standing pose into a sitting one, by `strength` from 0 to 1:
 * thighs forward, shins down, a little lean back, hands in the lap. For
 * the rigs whose files carry no sit clip of their own.
 */
export function applySit(rig: LifeRig, strength: number): void {
  if (strength <= 0.001) return;
  rig.root.updateMatrixWorld(true);
  bodyAxes(rig.root);
  turnInWorld(rig.spine, side, SIT_POSE.spine * strength);
  for (const index of [0, 1] as const) {
    turnInWorld(rig.thigh[index], side, -SIT_POSE.thigh * strength);
    turnInWorld(rig.shin[index], side, SIT_POSE.shin * strength);
    turnInWorld(rig.arm[index], side, -SIT_POSE.arm * strength);
  }
}
