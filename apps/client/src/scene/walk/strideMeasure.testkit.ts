/**
 * Reads a walk or run clip's stride off a shipped model: how long a cycle
 * is, when each foot lands and for how long, and how much floor the planted
 * feet cover. `measureStrides.testkit.ts` writes the result into
 * `packages/content/src/gait/strides.ts`; `strides.test.ts` holds the two
 * together.
 *
 * Method. The model is loaded and normalised as the game does it, the clip
 * is sampled at 240 Hz, and a foot counts as down while its ankle is moving
 * backward under the body and its ball or ankle is within 2.5 cm of the
 * lowest it gets. The stride is the mean backward speed of a down foot times
 * the cycle's length: the speed the floor must pass for that foot to stay
 * where it is.
 */

import { AnimationMixer, Group, Vector3, type AnimationClip, type Object3D } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { CharacterStride, ClipStride } from '@roomate/content';
import { applyNormalisation, measureNormalisation } from '../normaliseCharacter.ts';

const SAMPLES_PER_SECOND = 240;
/** How near its lowest point a foot must be to count as on the floor, metres. */
const DOWN_BAND_M = 0.025;

export const FOOT_SIDES = ['Left', 'Right'] as const;

/** The model stood on the floor at the contract's height, as `GlbRig` seats it. */
export function seatModel(gltf: GLTF): { readonly root: Group; readonly scene: Object3D } {
  const scene = gltf.scene;
  const wrapper = new Group();
  wrapper.add(scene);
  const root = new Group();
  root.add(wrapper);
  const idle = gltf.animations.find((clip) => clip.name === 'idle');
  if (idle === undefined) throw new Error('the model has no idle clip to be seated by');
  const mixer = new AnimationMixer(scene);
  mixer.clipAction(idle).play();
  mixer.setTime(0);
  root.updateMatrixWorld(true);
  applyNormalisation(wrapper, measureNormalisation(wrapper));
  root.updateMatrixWorld(true);
  mixer.stopAllAction();
  mixer.uncacheRoot(scene);
  return { root, scene };
}

function bone(scene: Object3D, name: string): Object3D {
  const found = scene.getObjectByName(name);
  if (found === undefined) throw new Error(`the model has no ${name}`);
  return found;
}

interface Sample {
  /** The ankle ahead of its own hip joint, metres. */
  readonly ahead: number;
  readonly ballY: number;
  readonly ballZ: number;
  readonly ankleY: number;
  readonly ankleZ: number;
}

/** The lag, in samples, at which a looping signal best matches itself. */
function period(signal: readonly number[], from: number, to: number): number {
  const n = signal.length;
  const mean = signal.reduce((sum, v) => sum + v, 0) / n;
  let best = 0;
  let bestLag = 0;
  for (let lag = from; lag <= Math.min(n - 1, to); lag += 1) {
    let sum = 0;
    for (let i = 0; i < n; i += 1) {
      sum += ((signal[i] ?? 0) - mean) * ((signal[(i + lag) % n] ?? 0) - mean);
    }
    /* A little better is not better: the first peak is the cycle, later ones its multiples. */
    if (sum > best * 1.02) {
      best = sum;
      bestLag = lag;
    }
  }
  return bestLag;
}

interface Stance {
  readonly foot: number;
  readonly from: number;
  readonly samples: number;
}

/** One clip's stride, measured on a seated model. */
export function measureClip(root: Object3D, scene: Object3D, clip: AnimationClip): ClipStride {
  const n = Math.round(clip.duration * SAMPLES_PER_SECOND);
  const dt = clip.duration / n;
  const feet = FOOT_SIDES.map((side) => ({
    ball: bone(scene, `mixamorig${side}ToeBase`),
    ankle: bone(scene, `mixamorig${side}Foot`),
    hip: bone(scene, `mixamorig${side}UpLeg`),
    samples: [] as Sample[],
  }));
  const mixer = new AnimationMixer(scene);
  mixer.clipAction(clip).play();
  const ball = new Vector3();
  const ankle = new Vector3();
  const hip = new Vector3();
  for (let i = 0; i < n; i += 1) {
    mixer.setTime(i * dt);
    root.updateMatrixWorld(true);
    for (const foot of feet) {
      foot.ball.getWorldPosition(ball);
      foot.ankle.getWorldPosition(ankle);
      foot.hip.getWorldPosition(hip);
      foot.samples.push({
        ahead: ankle.z - hip.z,
        ballY: ball.y,
        ballZ: ball.z,
        ankleY: ankle.y,
        ankleZ: ankle.z,
      });
    }
  }
  mixer.stopAllAction();
  mixer.uncacheRoot(scene);

  const left = feet[0]?.samples.map((s) => s.ankleZ) ?? [];
  const lag = period(left, Math.round(0.4 / dt), Math.round(2.2 / dt));
  /* A clip loops, so it holds a whole number of cycles. */
  const cycles = Math.max(1, Math.round(n / Math.max(1, lag)));
  const perCycle = n / cycles;
  const smooth = Math.max(1, Math.round(0.05 * perCycle));
  const gap = Math.round(0.08 * perCycle);
  const stances: Stance[] = [];
  feet.forEach((foot, index) => {
    const s = foot.samples;
    const at = (i: number): Sample => s[((i % n) + n) % n] as Sample;
    const ballFloor = Math.min(...s.map((v) => v.ballY));
    const ankleFloor = Math.min(...s.map((v) => v.ankleY));
    const down = s.map((v, i) => {
      const back = at(i + smooth).ankleZ - at(i - smooth).ankleZ < 0;
      return back && Math.min(v.ballY - ballFloor, v.ankleY - ankleFloor) < DOWN_BAND_M;
    });
    /* A flicker of the toe in the middle of a step is not a second step. */
    for (let i = 0; i < n; i += 1) {
      if (down[i] === true || down[(i - 1 + n) % n] !== true) continue;
      let width = 0;
      while (width < gap && down[(i + width) % n] !== true) width += 1;
      if (width < gap) for (let k = 0; k < width; k += 1) down[(i + k) % n] = true;
    }
    const start = down.indexOf(false);
    if (start < 0) return;
    for (let k = 0; k < n; k += 1) {
      if (down[(start + k) % n] !== true) continue;
      let end = k;
      while (end < n && down[(start + end) % n] === true) end += 1;
      if (end - k > 0.1 * perCycle) {
        stances.push({ foot: index, from: (start + k) % n, samples: end - k - 1 });
      }
      k = end;
    }
  });
  if (stances.length < 2) throw new Error(`no steps found in ${clip.name}`);

  let seconds = 0;
  let metres = 0;
  let centre = 0;
  for (const stance of stances) {
    const s = feet[stance.foot]?.samples ?? [];
    const from = s[stance.from] as Sample;
    const to = s[(stance.from + stance.samples) % n] as Sample;
    seconds += stance.samples * dt;
    metres += from.ballZ - to.ballZ;
    /* The middle of the step, between where the ankle lands and where it leaves. */
    centre += (from.ahead + to.ahead) / 2 / stances.length;
  }
  const cycleSeconds = clip.duration / cycles;
  const leftStarts = stances.filter((s) => s.foot === 0).map((s) => s.from * dt);
  const leftLandsAt = Math.min(...leftStarts) % cycleSeconds;
  const phase = (time: number): number => {
    const turns = (time - leftLandsAt) / cycleSeconds;
    return turns - Math.floor(turns);
  };
  /* The mean of angles, so a landing either side of the loop point does not average to its middle. */
  const meanPhase = (foot: number): number => {
    let x = 0;
    let y = 0;
    for (const stance of stances) {
      if (stance.foot !== foot) continue;
      const turn = phase(stance.from * dt) * Math.PI * 2;
      x += Math.cos(turn);
      y += Math.sin(turn);
    }
    const turns = Math.atan2(y, x) / (Math.PI * 2);
    return turns - Math.floor(turns);
  };
  const share = (foot: number): number => {
    const own = stances.filter((s) => s.foot === foot);
    return own.reduce((sum, s) => sum + s.samples * dt, 0) / own.length / cycleSeconds;
  };
  const round = (value: number, places: number): number => Number(value.toFixed(places));
  const landsLeft = meanPhase(0);
  return {
    cycleSeconds: round(cycleSeconds, 4),
    cycles,
    leftLandsAt: round(leftLandsAt, 4),
    lands: [round(landsLeft > 0.5 ? landsLeft - 1 : landsLeft, 3), round(meanPhase(1), 3)],
    down: [round(share(0), 3), round(share(1), 3)],
    strideM: round((metres / seconds) * cycleSeconds, 3),
    stepsAheadM: round(centre, 3),
  };
}

/** Both clips and the leg, off one loaded model. */
export function measureStride(gltf: GLTF): CharacterStride {
  const { root, scene } = seatModel(gltf);
  const clip = (name: string): AnimationClip => {
    const found = gltf.animations.find((c) => c.name === name);
    if (found === undefined) throw new Error(`the model has no ${name} clip`);
    return found;
  };
  const at = (name: string): Vector3 => bone(scene, name).getWorldPosition(new Vector3());
  const hip = at('mixamorigLeftUpLeg');
  const knee = at('mixamorigLeftLeg');
  const ankle = at('mixamorigLeftFoot');
  const legM = Number((hip.distanceTo(knee) + knee.distanceTo(ankle)).toFixed(3));
  /* Standing in the idle the model was seated by: that is the floor under the ball of the foot. */
  const idle = clip('idle');
  const mixer = new AnimationMixer(scene);
  mixer.clipAction(idle).play();
  mixer.setTime(0);
  root.updateMatrixWorld(true);
  const soleM = Math.min(at('mixamorigLeftToeBase').y, at('mixamorigRightToeBase').y);
  mixer.stopAllAction();
  mixer.uncacheRoot(scene);
  const walk = clip('walk');
  return {
    walk: measureClip(root, scene, walk),
    run: measureClip(root, scene, clip('run')),
    legM,
    soleM: Number(soleM.toFixed(3)),
  };
}
