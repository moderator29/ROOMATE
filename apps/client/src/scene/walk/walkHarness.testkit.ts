/**
 * A raccoon walked without a renderer, for measuring his feet.
 *
 * The shipped model is loaded as the game loads it and stood in the same
 * nest of groups `CharacterRig` builds (where he is, his build, his lean,
 * the seated model). Each frame the sim's own `stepMovement` moves him, the
 * mixer poses him and `WalkRig` leans, plants and drives him, in the rig's order.
 * `legacy` plays the clips the way the rig did before 22 December (one
 * assumed speed, the mixer's clock, no planted feet), so a before and an
 * after are measured by one ruler.
 *
 * The ruler (`footSlide`) is the foot-skate measure used for motion capture:
 * every centimetre the ball of a foot travels across the floor counts in
 * full while it is on the floor and fades to nothing by `SKATE_HEIGHT_M`
 * above it (weight 2 - 2^(h/H)).
 */

import { AnimationMixer, Group, Vector3, type AnimationAction, type Object3D } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { GAIT_FEEL, GAIT_MANNER, MOVEMENT, STRIDES, type CharacterDef } from '@roomate/content';
import { stepMovement, type MoveInput, type MoverState, type Obstacles } from '@roomate/sim';
import { applyNormalisation, measureNormalisation } from '../normaliseCharacter.ts';
import { ClipPose } from '../clipPose.ts';
import { gaitForSpeed, type Gait } from '../gait.ts';
import type { GroundHeight } from '@roomate/world';
import { FLAT, createStand, stepStand } from './ground.ts';
import { WalkRig, paceOf, type WalkManner } from './walkRig.ts';

export const SKATE_HEIGHT_M = 0.025;
const OPEN: Obstacles = {
  boxes: [],
  arena: { minX: -500, maxX: 500, minZ: -500, maxZ: 500 },
};

export interface WalkFrame {
  readonly time: number;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly speed: number;
  /** How high his body was stood. */
  readonly stand: number;
  /** The clip the rig has chosen. */
  readonly clip: Gait;
  /** The balls of his feet, left then right, the world's metres. */
  readonly balls: readonly [Vector3, Vector3];
  /** Whether the rig holds each foot planted (always false in `legacy`). */
  readonly planted: readonly [boolean, boolean];
  /** How far he leans over his toes, radians; under 0, back on his heels. */
  readonly pitch: number;
  /** Every joint in the world, by bone name, when the walk was asked to keep them. */
  readonly joints?: ReadonlyMap<string, Vector3>;
}

export interface Walker {
  /** Runs `seconds` of the stick held one way, at `hz` frames a second. */
  walk(input: (time: number) => MoveInput, seconds: number, hz?: number): WalkFrame[];
  readonly rig: WalkRig;
  readonly floorY: number;
  /** Puts him somewhere else between two frames, as a door or a taxi does. */
  put(x: number, z: number, facing?: number): void;
}

export interface WalkerOptions {
  readonly legacy?: boolean;
  readonly joints?: boolean;
  readonly manner?: WalkManner;
  /** Walls to walk into; open floor without. */
  readonly obstacles?: Obstacles;
  /** Metres a second he is drawn stepping aside along X, while he himself stands (`MakeWay.tsx`). */
  readonly stepAside?: number;
  /** How high the floor is at a point; flat without. */
  readonly ground?: GroundHeight;
  /** Metres a second the floor under him is moving along X, carrying him. */
  readonly floorSpeed?: number;
  /** Walks on the spot, the floor passing under him, as a stage or a sheet shows him. */
  readonly onTheSpot?: boolean;
}

export function createWalker(
  gltf: GLTF,
  character: CharacterDef,
  options: WalkerOptions = {},
): Walker {
  const scene = gltf.scene;
  const wrapper = new Group();
  wrapper.add(scene);
  const lean = new Group();
  lean.add(wrapper);
  const build = new Group();
  build.add(lean);
  const outer = new Group();
  outer.add(build);
  const mixer = new AnimationMixer(scene);
  const action = (name: string): AnimationAction => {
    const clip = gltf.animations.find((c) => c.name === name);
    if (clip === undefined) throw new Error(`${character.id} has no ${name} clip`);
    return mixer.clipAction(clip);
  };
  const actions: Record<Gait, AnimationAction> = {
    idle: action('idle'),
    walk: action('walk'),
    run: action('run'),
  };
  actions.idle.play();
  mixer.setTime(0);
  outer.updateMatrixWorld(true);
  applyNormalisation(wrapper, measureNormalisation(wrapper));
  build.scale.set(character.build.girth, character.build.height, character.build.girth);
  outer.updateMatrixWorld(true);

  const find = (name: string): Object3D | undefined => scene.getObjectByName(name.replace(':', ''));
  const rig = new WalkRig(
    lean,
    find,
    STRIDES[character.id],
    options.manner ?? GAIT_MANNER[character.id],
  );
  const clipPose = new ClipPose(scene);
  const ballBones = ['Left', 'Right'].map((side) => {
    const bone = find(`mixamorig:${side}ToeBase`);
    if (bone === undefined) throw new Error(`${character.id} has no ${side} toe`);
    return bone;
  });
  const floorY = Math.min(...ballBones.map((b) => b.getWorldPosition(new Vector3()).y));
  const bones: Object3D[] = [];
  scene.traverse((child) => {
    if ('isBone' in child && child.isBone === true) bones.push(child);
  });

  let state: MoverState = { x: 0, z: 0, facing: 0, speed: 0 };
  let current: Gait = 'idle';
  let time = 0;
  let carried = 0;
  const stand = createStand();
  const blend = MOVEMENT.blendMs / 1000;

  const frame = (input: MoveInput, dt: number): WalkFrame => {
    state = stepMovement(state, input, dt, options.obstacles ?? OPEN);
    /* A floor that carries him (a lift, a train) moves the group and not the mover. */
    carried += ((options.floorSpeed ?? 0) + (options.stepAside ?? 0)) * dt;
    const pace = paceOf(state.speed, options.stepAside ?? 0);
    const ground = options.ground ?? FLAT;
    const stood = stepStand(stand, state, ground, dt);
    if (options.onTheSpot === true) state = { ...state, x: 0, z: 0 };
    outer.position.set(state.x + carried, stood, state.z);
    outer.rotation.y = state.facing;
    /* The same order as `CharacterRig`: the clips, the feet over them, then next frame's clip times. */
    mixer.update(dt);
    clipPose.take();
    if (options.legacy !== true) {
      const weight = rig.weigh(dt, rig.stalled ? 0 : pace, state.facing);
      lean.rotation.set(weight.pitch, 0, -weight.roll);
      lean.position.y = -weight.crouch;
      rig.plant(dt, state.facing, true, ground, stood);
    }
    outer.updateMatrixWorld(true);
    clipPose.keep();
    const speed = options.legacy !== true && rig.stalled ? 0 : pace;
    const gait = gaitForSpeed(speed, current);
    const want: Gait = options.legacy === true ? gait : gait === 'idle' ? 'idle' : 'walk';
    if (want !== current) {
      const to = actions[want];
      to.reset().play();
      to.crossFadeFrom(actions[current], blend, false);
      current = want;
    }
    if (options.legacy === true) {
      const authored =
        current === 'run' ? MOVEMENT.runClipSpeed : current === 'walk' ? MOVEMENT.walkClipSpeed : 0;
      const [min, max] = MOVEMENT.clipRateRange;
      actions[current].timeScale =
        authored > 0 ? Math.min(max, Math.max(min, state.speed / authored)) : 1;
    } else {
      rig.drive(
        dt,
        state.facing,
        current === 'walk',
        { walk: actions.walk, run: actions.run },
        blend,
        pace > GAIT_FEEL.moveBelow,
        options.onTheSpot === true ? state.speed : 0,
      );
    }
    time += dt;
    const joints = options.joints === true ? new Map<string, Vector3>() : undefined;
    if (joints !== undefined) {
      for (const bone of bones) joints.set(bone.name, bone.getWorldPosition(new Vector3()));
    }
    return {
      time,
      x: state.x + carried,
      z: state.z,
      stand: stood,
      clip: current,
      facing: state.facing,
      speed: state.speed,
      pitch: lean.rotation.x,
      balls: [
        (ballBones[0] as Object3D).getWorldPosition(new Vector3()),
        (ballBones[1] as Object3D).getWorldPosition(new Vector3()),
      ],
      planted: [rig.down[0], rig.down[1]],
      ...(joints === undefined ? {} : { joints }),
    };
  };

  return {
    rig,
    floorY,
    put(x, z, facing = state.facing) {
      state = { ...state, x, z, facing };
    },
    walk(input, seconds, hz = 60) {
      const frames: WalkFrame[] = [];
      const dt = 1 / hz;
      const count = Math.round(seconds * hz);
      for (let i = 0; i < count; i += 1) frames.push(frame(input(time), dt));
      return frames;
    },
  };
}

export interface Slide {
  /** Steps counted: runs of frames with a foot on the floor. */
  readonly steps: number;
  /** Weighted metres a foot travelled across the floor per step, mean and worst. */
  readonly meanM: number;
  readonly worstM: number;
  /** The share of all of it that happened while the rig held the foot planted. */
  readonly whilePlanted: number;
}

/** The foot-skate of a run of frames; see the header for the weighting. */
export function footSlide(frames: readonly WalkFrame[], floorY: number): Slide {
  let steps = 0;
  let total = 0;
  let worst = 0;
  let held = 0;
  for (const foot of [0, 1] as const) {
    let run = 0;
    let length = 0;
    let gap = 0;
    const close = (): void => {
      if (length >= 3) {
        steps += 1;
        total += run;
        worst = Math.max(worst, run);
      }
      run = 0;
      length = 0;
    };
    for (let i = 1; i < frames.length; i += 1) {
      const now = (frames[i] as WalkFrame).balls[foot];
      const was = (frames[i - 1] as WalkFrame).balls[foot];
      const height = Math.max(0, Math.min(now.y, was.y) - floorY);
      if (height >= SKATE_HEIGHT_M) {
        /* A toe that flickers off the floor for a frame or two has not taken a step. */
        gap += 1;
        if (gap > 2) close();
        continue;
      }
      gap = 0;
      const skate = Math.hypot(now.x - was.x, now.z - was.z) * (2 - 2 ** (height / SKATE_HEIGHT_M));
      run += skate;
      if ((frames[i] as WalkFrame).planted[foot]) held += skate;
      length += 1;
    }
    close();
  }
  return {
    steps,
    meanM: steps === 0 ? 0 : total / steps,
    worstM: worst,
    whilePlanted: total === 0 ? 0 : held / total,
  };
}

/** The stick held straight ahead at a ground speed, as the joystick or the keys would. */
export function heldAt(speed: number): MoveInput {
  const run = speed > MOVEMENT.walkSpeed + 1e-6;
  return { x: 0, z: speed / (run ? MOVEMENT.runSpeed : MOVEMENT.walkSpeed), run };
}
