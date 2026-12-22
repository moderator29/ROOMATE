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
import { GAIT_FEEL, type CharacterStride } from '@roomate/content';
import { reachFoot } from '../footPlant.ts';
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
}

interface FootHold {
  planted: boolean;
  /** Lifted before the stride said so, because the leg ran out: not to be put back this step. */
  early: boolean;
  /** How far through the stride's swing it was when it left the floor, 0 to 1. */
  leftAt: number;
  /** How far a foot lifted early has got back to the clip's path, 0 to 1. */
  out: number;
  /** How far above the clip a lifted foot is being carried, metres. */
  lift: number;
  /** Where the ball of the foot is planted, the world's metres. */
  x: number;
  z: number;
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
  leftAt: 0,
  out: 0,
  lift: 0,
  x: 0,
  z: 0,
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
  return clip === 'idle' || clip === 'walk' || clip === 'run';
}

export interface WalkActions {
  readonly walk: AnimationAction | null;
  readonly run: AnimationAction | null;
}

/** A gait's own pace and reach: see `GAIT_MANNER`. */
export interface WalkManner {
  readonly quick: number;
  readonly long: number;
}

const PLAIN: WalkManner = { quick: 1, long: 1 };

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
  private readonly legs: readonly WalkLeg[];
  private readonly holds: [FootHold, FootHold] = [newHold(), newHold()];
  private readonly hips: Object3D | undefined;
  private readonly clipHips = new Vector3();
  private readonly drawnHips = new Vector3(Number.NaN, 0, 0);
  private lastX = Number.NaN;
  private lastZ = 0;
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
      if (thigh && shin && foot && toe) legs.push({ thigh, shin, foot, ball: toe });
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
    if (Number.isNaN(this.lastX) || covered > GAIT_FEEL.cutM) {
      covered = 0;
      this.cut = true;
    }
    if (!wants && covered > 0) {
      for (const hold of this.holds) {
        hold.x += x - this.lastX;
        hold.z += z - this.lastZ;
        hold.fromX += x - this.lastX;
        hold.fromZ += z - this.lastZ;
      }
      covered = 0;
    }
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
   * bed, in an acted clip.
   */
  plant(delta: number, facing: number, enabled: boolean): void {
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
    for (let i = 0; i < 2; i += 1) {
      const leg = this.legs[i] as WalkLeg;
      const hold = this.holds[i] as FootHold;
      const other = this.holds[1 - i] as FootHold;
      leg.foot.getWorldPosition(ankle);
      leg.ball.getWorldPosition(ball);
      leg.thigh.getWorldPosition(hip);
      leg.shin.getWorldPosition(knee);
      leg.foot.getWorldQuaternion(footTurn[i] as Quaternion);
      const length = hip.distanceTo(knee) + knee.distanceTo(ankle);
      if (i === 0) this.legM = length;
      /* Where the clip has the ball of the foot, its stride stretched about the hip. */
      const along = (ankle.x - hip.x) * ahead.x + (ankle.z - hip.z) * ahead.z;
      const clipX = ball.x + ahead.x * along * (stretch - 1);
      const clipZ = ball.z + ahead.z * along * (stretch - 1);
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
            !hold.early &&
            height < feel.plantBelow * tall &&
            hold.lift < feel.landWithin * tall) ||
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
          if (hold.early) hold.out = Math.min(1, hold.out + delta * feel.earlyOut);
          const gone = hold.early
            ? ease(hold.out)
            : through >= 1
              ? 1
              : ease(Math.min(1, flown / feel.carry));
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
        if (wanted && !hold.planted) {
          hold.planted = true;
          hold.x = clipX + hold.offX;
          hold.z = clipZ + hold.offZ;
          hold.facing = facing + hold.offTurn;
        } else if (
          hold.planted &&
          ((!inWindow && through < feel.landAfter && ball.y - sole > feel.liftBeyond * tall) ||
            (!inWindow && through > feel.liftBy && through < feel.landAfter) ||
            /* Left further behind than the leg is long: it comes up early rather than drag. */
            (hold.x - hip.x) * ahead.x + (hold.z - hip.z) * ahead.z < -feel.behind * length)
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
          hold.lift = 0;
        }
      } else if (!hold.planted && !hold.stepping) {
        /* Stopped with this foot in the air: it finishes its step onto the stance. */
        hold.stepping = true;
        hold.step = 0;
        hold.fromX = clipX + hold.offX;
        hold.fromZ = clipZ + hold.offZ;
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
      } else {
        x = clipX + hold.offX;
        z = clipZ + hold.offZ;
        turned = hold.offTurn;
      }
      this.down[i] = hold.planted;
      /* The ankle rides where the clip has it over the ball, turned with the planted foot. */
      const sin = Math.sin(turned);
      const cos = Math.cos(turned);
      const backX = ankle.x - ball.x;
      const backZ = ankle.z - ball.z;
      const aim = target[i] as Vector3;
      /* Never through the floor: a clip that digs its toes in at the push-off is lifted out. */
      const dug = Math.max(0, sole - ball.y);
      aim.set(
        x + backX * cos + backZ * sin,
        ankle.y - bounce + lift + dug,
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
      reachFoot(leg.thigh, leg.shin, leg.foot, target[i] as Vector3, ahead);
      reachFoot(leg.thigh, leg.shin, leg.foot, target[i] as Vector3, ahead);
      const wanted = footTurn[i] as Quaternion;
      const parent = leg.foot.parent;
      if (parent !== null) wanted.premultiply(parent.getWorldQuaternion(parentTurn).invert());
      leg.foot.quaternion.copy(wanted);
      leg.foot.updateWorldMatrix(false, true);
    }
  }
}
