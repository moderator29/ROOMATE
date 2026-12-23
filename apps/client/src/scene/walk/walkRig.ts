/**
 * Legs that are tied to the floor.
 *
 * Two jobs, both drawn over the clips the mixer has posed:
 *
 * `drive` reads the floor the raccoon really covered this frame and puts the
 * stroll and run clips at the matching place in the stride (`gaitPhase.ts`),
 * blended by speed and in step with each other. The clips are held by hand,
 * never left to the mixer's clock: a clock is how feet come to slide.
 *
 * `plant` then holds each foot where it was put down. A foot that is down
 * stays at one point of the floor while the body travels and turns over it;
 * a lifted one follows the clip. On the spot the same rule makes the steps:
 * a planted foot left behind by a turn or a stop takes one step to where the
 * stance wants it. The legs are bent by `reachFoot` (`footPlant.ts`), and
 * the hips come down as far as a planted foot needs.
 *
 * No renderer in here: the node tests drive exactly this code.
 */

import { Matrix4, Quaternion, Vector3, type AnimationAction, type Object3D } from 'three';
import {
  GAIT_FEEL,
  PLAIN_MANNER,
  isStandClip,
  type CharacterStride,
  type GaitManner,
} from '@roomate/content';
import { CHARACTER_HEIGHT_M } from '../normaliseCharacter.ts';
import { bendToes, reachFoot, toesAhead } from '../footPlant.ts';
import type { GroundHeight } from '@roomate/world';
import { FLAT } from './ground.ts';
import type { WalkCarriage } from '../motionLife.ts';
import { createBodyWeight, leanOf, stepBodyWeight, type BodyLean } from './bodyWeight.ts';
import { PlaceWatch } from './placed.ts';
import {
  clipTime,
  createGait,
  footDown,
  footWindow,
  liftOff,
  stepGait,
  type GaitState,
} from './gaitPhase.ts';

interface WalkLeg {
  readonly thigh: Object3D;
  readonly shin: Object3D;
  readonly foot: Object3D;
  readonly ball: Object3D;
  /** The way his toes point, in their own bone's space. */
  readonly toes: Vector3 | null;
}

interface FootHold {
  planted: boolean;
  /** Lifted before the stride said so, because the leg ran out: not to be put back this step. */
  early: boolean;
  /** How high the ground it is on, or is coming to, is: metres. */
  ground: number;
  /** How far through the stride's swing it was when it left the floor, 0 to 1. */
  leftAt: number;
  /** How far a foot lifted early has got back to the clip's path, 0 to 1. */
  out: number;
  /** How far above the clip a lifted foot is being carried, metres. */
  lift: number;
  /** Where the ball of the foot is planted, the world's metres. */
  x: number;
  z: number;
  /** Seconds since it left the floor. */
  air: number;
  /** Where it was drawn last frame. */
  atX: number;
  atZ: number;
  /** The way the body faced when it was put down, radians. */
  facing: number;
  /** A lifted foot's way back to the clip: what is left of where it was planted. */
  offX: number;
  offZ: number;
  offTurn: number;
  /** A step on the spot: how far through, 0 to 1, and where from. */
  stepping: boolean;
  step: number;
  fromX: number;
  fromZ: number;
  fromTurn: number;
}

const newHold = (): FootHold => ({
  planted: false,
  early: false,
  ground: 0,
  leftAt: 0,
  out: 0,
  lift: 0,
  x: 0,
  z: 0,
  air: 0,
  atX: 0,
  atZ: 0,
  facing: 0,
  offX: 0,
  offZ: 0,
  offTurn: 0,
  stepping: false,
  step: 0,
  fromX: 0,
  fromZ: 0,
  fromTurn: 0,
});

/**
 * Whether the clip playing leaves his feet his own to place: standing or on
 * the move. Every other clip poses the legs itself (a seat, a chore, a fall).
 */
export function feetAreHis(clip: string): boolean {
  return clip === 'idle' || clip === 'walk' || clip === 'run' || isStandClip(clip);
}

/** Metres a second from which a step aside takes his feet with it: a hair's breadth is not a step. */
const STEP_ASIDE_SPEED = 0.5;

/**
 * How fast his feet have to go: his own pace, or that of the step aside he is
 * drawn at to let somebody by (`MakeWay.tsx`), whichever is more. It is walked,
 * not slid, though he himself is asked to stand.
 */
export function paceOf(own: number, stepAside: number): number {
  return Math.max(own, stepAside > STEP_ASIDE_SPEED ? stepAside : 0);
}

const RAD = Math.PI / 180;

/**
 * His manner for the life layer this frame (`motionLife.ts`): the roll goes
 * over whichever foot is taking the weight. Null before he has a rig to walk
 * with.
 */
/** A weight put down: 0 as a foot lands, 1 soon after it, gone before the next. */
function thudAt(steps: number): number {
  const since = (steps - Math.floor(steps)) / GAIT_FEEL.thudPeak;
  return since * Math.exp(1 - since);
}

export function carriageFor(
  manner: GaitManner,
  rig: WalkRig | null,
  loose: number,
  slip: number,
): WalkCarriage | null {
  if (rig === null) return null;
  /* The left foot lands at the top of the cycle: the weight is over it a quarter on. */
  const over = Math.sin(rig.gait.phase * Math.PI * 2);
  return {
    on: Math.min(1, rig.gait.speed / GAIT_FEEL.mannerFrom),
    bounce: manner.bounce,
    armSwing: manner.armSwing,
    twist: manner.twist,
    lean:
      (manner.lean + manner.heft * Math.sin((rig.gait.phase - GAIT_FEEL.heftLate) * Math.PI * 4)) *
      RAD,
    roll: manner.roll * over * RAD,
    head: manner.head * RAD,
    /* Most half way between the walk and the run, where the blend is a trot. */
    elbow: GAIT_FEEL.trotElbow * 4 * rig.gait.stroll * (1 - rig.gait.stroll),
    chest: manner.chest * RAD,
    arms: manner.arms * RAD,
    thud: manner.thud * thudAt(rig.gait.phase * 2),
    /* Twice a stride, once for each foot, and a beat after it. */
    bob:
      Math.sin((rig.gait.phase - GAIT_FEEL.headLate) * Math.PI * 4) *
      GAIT_FEEL.headBob *
      manner.bounce,
    loose,
    slip,
  };
}

export interface WalkActions {
  readonly walk: AnimationAction | null;
  readonly run: AnimationAction | null;
}

/** The part of a raccoon's manner his legs take (`GAIT_MANNER`). */
export type WalkManner = Pick<GaitManner, 'quick' | 'long' | 'wide' | 'heavy'>;

const PLAIN: WalkManner = PLAIN_MANNER;

const shortest = (from: number, to: number): number =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

const ease = (t: number): number => t * t * (3 - 2 * t);

const toward = (from: number, to: number, most: number): number =>
  from + Math.min(most, Math.max(-most, to - from));

const ankle = new Vector3();
const ball = new Vector3();
const hip = new Vector3();
const knee = new Vector3();
const ahead = new Vector3();
const target = [new Vector3(), new Vector3()] as const;
const footTurn = [new Quaternion(), new Quaternion()] as const;
const turn = new Quaternion();
const parentTurn = new Quaternion();
const inverse = new Matrix4();
const origin = new Vector3();
const down = new Vector3();
const UP = new Vector3(0, 1, 0);

export class WalkRig {
  readonly gait: GaitState = createGait();
  /** How far the feet are being held, 0 to 1. */
  weight = 0;
  /** The foot planted and the foot in the air, for anything that keeps time with the steps. */
  readonly down: [boolean, boolean] = [true, true];
  /** Meaning to walk and getting nowhere (a wall, a roommate in the doorway): he stands rather than tread air. */
  stalled = false;
  /** Put somewhere new this frame, not walked there: nothing carried over from the old place holds. */
  placed = true;
  private readonly legs: readonly WalkLeg[];
  private readonly holds: [FootHold, FootHold] = [newHold(), newHold()];
  private readonly hips: Object3D | undefined;
  private readonly clipHips = new Vector3();
  private readonly drawnHips = new Vector3(Number.NaN, 0, 0);
  private pushes = createBodyWeight();
  private readonly watch = new PlaceWatch();
  private lastX = Number.NaN;
  private lastZ = 0;
  /** Whether he meant to be moving, last frame. */
  private wanted = false;
  private metres = 1;
  private legM = 0;
  private runFade = 0;
  private dropped = 0;
  private striding = 0;
  private cut = true;
  private belt = 0;
  /** Metres of floor covered this frame. */
  private pace = 0;

  constructor(
    /** The group his feet stand at the origin of: build, lean and all. */
    private readonly body: Object3D,
    find: (name: string) => Object3D | undefined,
    private readonly stride: CharacterStride,
    private readonly manner: WalkManner = PLAIN,
  ) {
    const legs: WalkLeg[] = [];
    for (const side of ['Left', 'Right']) {
      const thigh = find(`mixamorig:${side}UpLeg`);
      const shin = find(`mixamorig:${side}Leg`);
      const foot = find(`mixamorig:${side}Foot`);
      const toe = find(`mixamorig:${side}ToeBase`);
      if (thigh && shin && foot && toe)
        legs.push({ thigh, shin, foot, ball: toe, toes: toesAhead(body, thigh, foot, toe) });
    }
    this.legs = legs.length === 2 ? legs : [];
    this.hips = find('mixamorig:Hips');
  }

  /**
   * Advances the stride by the floor covered since the last frame and puts
   * the clips there. `on` is whether the walk is the clip the rig is playing
   * (or fading to); `blend` the seconds its crossfade takes. `wants` is
   * whether he means to be moving at all: floor that passes while he does not
   * is a lift or a train carrying him, and his planted feet go with it.
   */
  drive(
    delta: number,
    facing: number,
    on: boolean,
    actions: WalkActions,
    blend: number,
    wants: boolean,
    /** Metres a second of floor passing under a raccoon shown walking on the spot (a stage, a sheet). */
    belt = 0,
  ): void {
    this.body.updateWorldMatrix(true, false);
    const m = this.body.matrixWorld.elements;
    const x = m[12] ?? 0;
    const z = m[14] ?? 0;
    this.metres = Math.hypot(m[8] ?? 0, m[9] ?? 0, m[10] ?? 1);
    let covered = Number.isNaN(this.lastX) ? 0 : Math.hypot(x - this.lastX, z - this.lastZ);
    if (!wants) covered = 0;
    this.wanted = wants;
    this.lastX = x;
    this.lastZ = z;
    this.belt = belt > 0 ? belt * delta : 0;
    covered += this.belt;
    this.pace = covered;
    const { quick, long } = this.manner;
    if (this.legM === 0) this.legM = this.stride.legM * this.metres;
    const body = { metres: this.metres, legM: this.legM };
    const setOff = stepGait(this.gait, this.stride, covered, delta, body, quick, long);
    if (setOff)
      this.gait.phase = liftOff(
        this.stride,
        this.trailing(facing),
        this.gait.stroll,
        this.gait.downMost,
      );

    this.stalled = wants && !this.gait.moving && this.gait.since > GAIT_FEEL.stallAfter;

    const { walk, run } = actions;
    this.runFade = Math.min(1, Math.max(0, this.runFade + ((on ? 1 : -1) * delta) / blend));
    if (walk !== null && (on || walk.isRunning())) {
      walk.timeScale = 0;
      walk.time = clipTime(this.stride.walk, this.gait.phase, this.gait.cycle);
      /* Never quite nothing: the rig's own crossfade scales this, and it cannot scale a zero. */
      walk.weight = Math.max(this.gait.stroll, 1e-3);
    }
    if (run !== null) {
      const share = (1 - this.gait.stroll) * this.runFade;
      if (share > 0) {
        if (!run.isRunning()) run.reset().play();
        run.timeScale = 0;
        run.time = clipTime(this.stride.run, this.gait.phase, 0);
        run.weight = share;
      } else if (run.isRunning()) {
        run.stop();
      }
    }
  }

  /**
   * The lean and the bend of the knees his last change of pace or heading
   * asks for (`bodyWeight.ts`). Call before the feet are held, and tip his
   * body by it: the feet stay down and the legs take up the bend. First of
   * the three each frame: it is where he is found to have been put somewhere.
   */
  weigh(delta: number, speed: number, facing: number): BodyLean {
    this.body.updateWorldMatrix(true, false);
    const at = this.body.matrixWorld.elements;
    const x = at[12] ?? 0;
    const z = at[14] ?? 0;
    this.placed = this.watch.step(x, z, delta);
    if (!this.placed && !this.wanted && speed <= GAIT_FEEL.moveBelow) {
      /* A lift or a train is carrying him: his planted feet go with it, before they are held. */
      for (const hold of this.holds) {
        hold.x += x - this.lastX;
        hold.z += z - this.lastZ;
        hold.fromX += x - this.lastX;
        hold.fromZ += z - this.lastZ;
        hold.atX += x - this.lastX;
        hold.atZ += z - this.lastZ;
      }
      this.lastX = x;
      this.lastZ = z;
    }
    if (this.placed) {
      this.cut = true;
      /* The floor between the two places was not covered. */
      this.lastX = x;
      this.lastZ = z;
      this.pushes = createBodyWeight();
      this.pushes.vx = Math.sin(facing) * speed;
      this.pushes.vz = Math.cos(facing) * speed;
    }
    stepBodyWeight(this.pushes, delta, speed, facing, this.manner.heavy);
    const lean = leanOf(this.pushes, facing);
    return { ...lean, crouch: lean.crouch * this.legM };
  }

  /** The foot further back the way he is setting off: it takes the first step. */
  private trailing(facing: number): 0 | 1 {
    const [left, right] = this.holds;
    const sin = Math.sin(facing);
    const cos = Math.cos(facing);
    return left.x * sin + left.z * cos <= right.x * sin + right.z * cos ? 0 : 1;
  }

  /**
   * Holds the feet. Call once everything else has drawn over the clip.
   * `enabled` is false wherever his feet are not his to place: on a seat, in
   * bed, in an acted clip. `ground` is how high the floor is at a point: a
   * foot stands on its own, whatever his body is over. `stand` is
   * the height his body has been put at (`stepStand`).
   */
  plant(
    delta: number,
    facing: number,
    enabled: boolean,
    ground: GroundHeight = FLAT,
    stand = 0,
  ): void {
    const hips = this.hips;
    if (hips !== undefined) {
      /* The mixer skips a bone whose value has not changed, so last frame's drop is taken off by hand. */
      if (hips.position.equals(this.drawnHips)) hips.position.copy(this.clipHips);
      else this.clipHips.copy(hips.position);
    }
    const feel = GAIT_FEEL.lock;
    this.weight += ((enabled ? 1 : 0) - this.weight) * (1 - Math.exp(-feel.ease * delta));
    if (this.legs.length !== 2 || hips === undefined || (!enabled && this.weight < 0.002)) {
      this.weight = 0;
      this.cut = true;
      this.drawnHips.setX(Number.NaN);
      return;
    }
    const gait = this.gait;
    const w = this.weight;
    this.striding += ((gait.moving ? 1 : 0) - this.striding) * (1 - Math.exp(-feel.ease * delta));
    const stretch = 1 + (gait.scale - 1) * this.striding;
    this.body.updateWorldMatrix(true, true);
    /* The floor is where his feet's group is; the body's own rise between steps is not the feet's. */
    const lifted = this.body.matrixWorld.elements;
    const floor = this.body.parent?.matrixWorld.elements[13] ?? lifted[13] ?? 0;
    const bounce = (lifted[13] ?? 0) - floor;
    const tall = Math.hypot(lifted[4] ?? 0, lifted[5] ?? 1, lifted[6] ?? 0);
    const sole = floor + bounce + this.stride.soleM * tall;
    ahead.set(Math.sin(facing), 0, Math.cos(facing));
    const standing = GAIT_FEEL.standing;
    let drop = 0;
    if (gait.moving && delta > feel.slowFrame) this.cut = true;
    const cutNow = this.cut;
    for (let i = 0; i < 2; i += 1) {
      const leg = this.legs[i] as WalkLeg;
      const hold = this.holds[i] as FootHold;
      const other = this.holds[1 - i] as FootHold;
      /* Every matrix is fresh from the update above: read, not worked out again up the whole tree. */
      ankle.setFromMatrixPosition(leg.foot.matrixWorld);
      ball.setFromMatrixPosition(leg.ball.matrixWorld);
      hip.setFromMatrixPosition(leg.thigh.matrixWorld);
      knee.setFromMatrixPosition(leg.shin.matrixWorld);
      leg.foot.matrixWorld.decompose(origin, footTurn[i] as Quaternion, down);
      const length = hip.distanceTo(knee) + knee.distanceTo(ankle);
      if (i === 0) this.legM = length;
      /* Where the clip has the ball of the foot, its stride stretched about the hip. */
      const along = (ankle.x - hip.x) * ahead.x + (ankle.z - hip.z) * ahead.z;
      /* And set out to its own side by his manner: left of `ahead` is (z, -x). */
      const out = (i === 0 ? 1 : -1) * this.manner.wide * tall * CHARACTER_HEIGHT_M * this.striding;
      const clipX = ball.x + ahead.x * along * (stretch - 1) + ahead.z * out;
      const clipZ = ball.z + ahead.z * along * (stretch - 1) - ahead.x * out;
      let lift = 0;
      if (this.belt > 0) {
        /* On the spot the floor is a belt: what is planted on it is carried back with it. */
        hold.x -= ahead.x * this.belt;
        hold.z -= ahead.z * this.belt;
        hold.fromX -= ahead.x * this.belt;
        hold.fromZ -= ahead.z * this.belt;
      }
      if (this.cut) {
        hold.planted = true;
        hold.stepping = false;
        hold.x = clipX;
        hold.z = clipZ;
        hold.facing = facing;
        hold.atX = clipX;
        hold.atZ = clipZ;
        hold.offX = hold.offZ = hold.offTurn = hold.lift = 0;
      }
      if (gait.moving) {
        const window = footWindow(this.stride, i as 0 | 1, gait.stroll, gait.downMost);
        const since = gait.phase - window.lands - window.down;
        const through = (since - Math.floor(since)) / Math.max(1e-3, 1 - window.down);
        const inWindow = footDown(this.stride, i as 0 | 1, gait.stroll, gait.phase, gait.downMost);
        if (!inWindow) hold.early = false;
        /* Its swing, 0 to 1, from where it really left the floor to where the stride lands it. */
        const flown =
          through >= 1 || hold.planted
            ? 0
            : Math.max(0, (through - hold.leftAt) / Math.max(1e-3, 1 - hold.leftAt));
        /* The stroll clip shuffles: a lifted foot is carried clear of the floor. */
        const carried =
          Math.sin(flown * Math.PI) *
          length *
          (feel.runLift + (feel.strollLift - feel.runLift) * gait.stroll) *
          this.striding;
        /* Down when the stride says so, or as soon as it is on the floor at the end of its swing. */
        const height = ball.y + carried - sole;
        const wanted =
          (inWindow &&
            /* One lifted early may come down again once it is where the stride has it. */
            (!hold.early || hold.out >= 1) &&
            height < feel.plantBelow * tall &&
            /* Skimming in is no reason to stay up: a foot kept that high for moving never came down. */
            hold.lift <= feel.skimM * tall * 1.01) ||
          (!inWindow &&
            !hold.planted &&
            through > feel.landAfter &&
            height < feel.landWithin * tall);
        if (hold.stepping) {
          /* Setting off in the middle of a step on the spot: the step becomes the stride's. */
          hold.stepping = false;
          hold.planted = false;
        }
        if (!hold.planted) {
          /*
           * A lifted foot leaves the place it was planted gently and is on the
           * clip's own path by `carry` of the way through its swing: a toe
           * does not shoot off the floor.
           */
          /* One lifted early, with the stride still calling it down, goes by the clock instead. */
          const carriedOn = hold.early
            ? hold.out + delta * feel.earlyOut
            : through >= 1
              ? 1
              : flown / feel.carry;
          /*
           * Only ever onwards: a foot that missed its landing starts no new
           * swing from the old place, which by then is a stride behind him.
           */
          hold.out = Math.max(hold.out, Math.min(1, carriedOn));
          const gone = ease(hold.out);
          /*
           * Never faster than a foot moves: when the stride changes under a
           * foot in the air (a run dropping to a stroll as he stops), it is
           * carried to its new place, not found there.
           */
          const wantX = (hold.fromX - clipX) * (1 - gone);
          const wantZ = (hold.fromZ - clipZ) * (1 - gone);
          const away = Math.hypot(wantX - hold.offX, wantZ - hold.offZ);
          const most = this.pace + feel.shiftSpeed * tall * delta;
          const share = away > most ? most / away : 1;
          hold.offX += (wantX - hold.offX) * share;
          hold.offZ += (wantZ - hold.offZ) * share;
          hold.offTurn = hold.fromTurn * (1 - gone);
          hold.lift = toward(hold.lift, carried, feel.liftSpeed * tall * delta);
          lift = hold.lift;
        }
        /* It lands once it has stopped travelling: put down in full flight it would skid. */
        const flying =
          Math.hypot(clipX + hold.offX - hold.atX, clipZ + hold.offZ - hold.atZ) >
          feel.landSpeed * delta;
        if (wanted && !hold.planted && !flying) {
          hold.planted = true;
          hold.x = clipX + hold.offX;
          hold.z = clipZ + hold.offZ;
          hold.facing = facing + hold.offTurn;
        } else if (
          hold.planted &&
          ((!inWindow && through < feel.landAfter && ball.y - sole > feel.liftBeyond * tall) ||
            (!inWindow && through > feel.liftBy && through < feel.landAfter) ||
            /* Left further behind than the leg is long: it comes up early rather than drag. */
            (hold.x - hip.x) * ahead.x + (hold.z - hip.z) * ahead.z < -feel.behind * length ||
            /* Or out to any side: coming back on himself, the old foot is suddenly in front. */
            Math.hypot(hold.x - hip.x, hold.z - hip.z) > feel.beyond * length)
        ) {
          hold.early = inWindow;
          hold.planted = false;
          hold.leftAt = through >= 1 ? 0 : through;
          hold.out = 0;
          hold.fromX = hold.x;
          hold.fromZ = hold.z;
          hold.fromTurn = shortest(facing, hold.facing);
          hold.offX = hold.x - clipX;
          hold.offZ = hold.z - clipZ;
          hold.offTurn = hold.fromTurn;
        }
      } else if (!hold.planted && !hold.stepping) {
        /* Stopped with this foot in the air: it finishes its step onto the stance. */
        hold.stepping = true;
        hold.step = 0;
        hold.fromX = hold.atX;
        hold.fromZ = hold.atZ;
        hold.fromTurn = hold.offTurn;
      } else if (hold.planted && !other.stepping && gait.since > standing.settleAfter) {
        const off = Math.hypot(hold.x - clipX, hold.z - clipZ);
        const turned = Math.abs(shortest(facing, hold.facing));
        if (off > standing.stepBeyond * length || turned > standing.stepBeyondTurn) {
          hold.planted = false;
          hold.stepping = true;
          hold.step = 0;
          hold.fromX = hold.x;
          hold.fromZ = hold.z;
          hold.fromTurn = shortest(facing, hold.facing);
        }
      }
      let turned = 0;
      let x = clipX;
      let z = clipZ;
      if (hold.stepping) {
        hold.step = Math.min(1, hold.step + delta / standing.stepSeconds);
        const e = ease(hold.step);
        x = hold.fromX + (clipX - hold.fromX) * e;
        z = hold.fromZ + (clipZ - hold.fromZ) * e;
        turned = hold.fromTurn * (1 - e);
        /* What it was carried at when he stopped comes down with the step, never at once. */
        hold.lift = toward(hold.lift, 0, feel.liftSpeed * tall * delta);
        lift = Math.max(hold.lift, Math.sin(hold.step * Math.PI) * standing.stepLift * length);
        hold.offX = x - clipX;
        hold.offZ = z - clipZ;
        hold.offTurn = turned;
        if (hold.step >= 1) {
          hold.stepping = false;
          hold.planted = true;
          hold.x = clipX;
          hold.z = clipZ;
          hold.facing = facing;
        }
      } else if (hold.planted) {
        x = hold.x;
        z = hold.z;
        turned = shortest(facing, hold.facing);
        hold.air = 0;
        /* Carried clear until it was put down: the last of that comes down on the spot. */
        hold.lift = toward(hold.lift, 0, feel.liftSpeed * tall * delta);
        lift = hold.lift;
      } else {
        x = clipX + hold.offX;
        z = clipZ + hold.offZ;
        turned = hold.offTurn;
        /* The clips blend and stretch as his pace changes: a foot is swung to its new place, never found there. */
        const far = Math.hypot(x - hold.atX, z - hold.atZ);
        hold.air += delta;
        /* It leaves the floor from rest and gathers speed: a toe is not flicked away in one frame. */
        const gathered = Math.min(1, hold.air / feel.gatherSeconds);
        const most = (feel.swingSpeed * tall * delta + feel.swingOfPace * this.pace) * gathered;
        if (far > most) {
          x = hold.atX + ((x - hold.atX) * most) / far;
          z = hold.atZ + ((z - hold.atZ) * most) / far;
          hold.offX = x - clipX;
          hold.offZ = z - clipZ;
        }
      }
      if (!hold.planted && delta > 0) {
        /* A foot in the air and travelling is off the floor, whatever the clip or the turn has it doing. */
        const over = Math.min(1, Math.hypot(x - hold.atX, z - hold.atZ) / delta / feel.skimSpeed);
        lift = Math.max(lift, over * feel.skimM * tall - (ball.y - sole));
        hold.lift = Math.max(hold.lift, lift);
      }
      hold.atX = x;
      hold.atZ = z;
      this.down[i] = hold.planted;
      /* The ankle rides where the clip has it over the ball, turned with the planted foot. */
      const sin = Math.sin(turned);
      const cos = Math.cos(turned);
      const backX = ankle.x - ball.x;
      const backZ = ankle.z - ball.z;
      const aim = target[i] as Vector3;
      /* Never through the floor: a clip that digs its toes in at the push-off is lifted out. */
      const dug = Math.max(0, sole - ball.y);
      /* Its own ground: a planted foot's stays its own, a lifted one looks past itself for the edge. */
      const past = hold.planted ? 0 : GAIT_FEEL.kerb.footAheadM;
      const here = ground(x, z);
      const under =
        past === 0 ? here : Math.max(here, ground(x + ahead.x * past, z + ahead.z * past));
      hold.ground = cutNow ? here : toward(hold.ground, under, GAIT_FEEL.kerb.footSpeed * delta);
      aim.set(
        x + backX * cos + backZ * sin,
        ankle.y - bounce + lift + dug + hold.ground - stand,
        z - backX * sin + backZ * cos,
      );
      aim.lerp(ankle, 1 - w);
      (footTurn[i] as Quaternion).premultiply(turn.setFromAxisAngle(UP, turned * w));
      /* How far the hips must come down for this leg to get there. */
      const reach = length * feel.reach;
      const flat = Math.hypot(aim.x - hip.x, aim.z - hip.z);
      const far = Math.hypot(flat, aim.y - hip.y);
      if (far > reach && flat < reach) {
        drop = Math.max(drop, hip.y - aim.y - Math.sqrt(reach * reach - flat * flat));
      } else if (flat >= reach) {
        drop = Math.max(drop, feel.hipDrop * length);
      }
      drop = Math.min(drop, feel.hipDrop * length);
    }
    this.cut = false;

    /* Down at once, back up gently: a planted foot is never let go to spare the hips. */
    this.dropped =
      drop > this.dropped
        ? drop
        : this.dropped + (drop - this.dropped) * (1 - Math.exp(-feel.hipFollow * delta));
    if (this.dropped > 1e-5 && hips.parent !== null) {
      inverse.copy(hips.parent.matrixWorld).invert();
      origin.set(0, 0, 0).applyMatrix4(inverse);
      down.set(0, -this.dropped, 0).applyMatrix4(inverse).sub(origin);
      hips.position.add(down);
      hips.updateMatrixWorld(true);
    }
    this.drawnHips.copy(hips.position);

    for (let i = 0; i < 2; i += 1) {
      const leg = this.legs[i] as WalkLeg;
      const aim = target[i] as Vector3;
      /* A build scaled unevenly changes a bone's length as it turns, so one pass can land wide. */
      for (let pass = 0; pass < feel.passes; pass += 1) {
        reachFoot(leg.thigh, leg.shin, leg.foot, aim, ahead);
        if (leg.foot.getWorldPosition(ankle).distanceTo(aim) < feel.lands * tall) break;
      }
      const wanted = footTurn[i] as Quaternion;
      const parent = leg.foot.parent;
      if (parent !== null) wanted.premultiply(parent.getWorldQuaternion(parentTurn).invert());
      leg.foot.quaternion.copy(wanted);
      leg.foot.updateWorldMatrix(false, true);
      if (leg.toes === null) continue;
      ankle.setFromMatrixPosition(leg.foot.matrixWorld);
      ball.setFromMatrixPosition(leg.ball.matrixWorld);
      const over = ball.y + bounce - sole - (this.holds[i] as FootHold).ground + stand;
      bendToes(leg.ball, leg.toes, ankle.distanceTo(ball) * feel.toes, over, w);
    }
  }
}
