/**
 * Where in his stride a raccoon is, from the ground he has really covered.
 *
 * Pure numbers, so it can be tested without a renderer. The one idea: the
 * stride is advanced by distance, never by time. A metre of floor is the
 * same number of steps whatever the frame rate and however the speed got
 * there, and a raccoon pushing against a wall covers no floor and takes no
 * steps. Speed only chooses how the metre is walked: which clip, how long a
 * stride, how quick a step (`GAIT_FEEL`).
 */

import { GAIT_FEEL, type CharacterStride, type ClipStride } from '@roomate/content';

export interface GaitState {
  /** 0 to 1 through the cycle, 0 where the left foot lands. */
  phase: number;
  /** Which of the walk clip's cycles is playing. */
  cycle: number;
  /** Ground speed the gait is reading, metres a second, eased. */
  speed: number;
  /** On the move, with a dead band so a crawl does not flicker. */
  moving: boolean;
  /** The share of the stroll in the pose, 1 to 0. */
  stroll: number;
  /** How far the clips' stride is stretched. */
  scale: number;
  /** Metres of floor one cycle covers as he is moving now. */
  strideM: number;
  /**
   * The most of a cycle a foot may stay down: past it the floor it has to
   * cover under the body is more than the leg can reach.
   */
  downMost: number;
  /** Seconds on the spot, or on the move, since the last change. */
  since: number;
  /** Seconds since any floor was covered. */
  rest: number;
}

export function createGait(): GaitState {
  return {
    phase: 0,
    cycle: 0,
    speed: 0,
    moving: false,
    stroll: 1,
    scale: 1,
    strideM: 1,
    downMost: 1,
    since: 0,
    rest: 0,
  };
}

const smooth = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** The share of the stroll clip a speed wears on legs of a length, 1 to 0. */
export function strollShare(speed: number, legM: number): number {
  const from = GAIT_FEEL.strollBelow * legM;
  const to = GAIT_FEEL.runAbove;
  return 1 - smooth((speed - from) / (to - from));
}

/** Cycles a second he aims for at a speed, before the stride's limits. */
export function cadenceFor(speed: number, quick = 1): number {
  const points: readonly (readonly [number, number])[] = GAIT_FEEL.cadence;
  let fromSpeed = points[0]?.[0] ?? 0;
  let fromCadence = points[0]?.[1] ?? 1;
  if (speed <= fromSpeed) return fromCadence * quick;
  for (const [toSpeed, toCadence] of points) {
    if (speed <= toSpeed) {
      const t = (speed - fromSpeed) / Math.max(1e-6, toSpeed - fromSpeed);
      return lerp(fromCadence, toCadence, t) * quick;
    }
    fromSpeed = toSpeed;
    fromCadence = toCadence;
  }
  return fromCadence * quick;
}

export interface StrideNow {
  readonly stroll: number;
  readonly scale: number;
  /** Metres one cycle covers, in the world. */
  readonly strideM: number;
}

/** How a body is scaled in the world: along the floor, and his leg's length there. */
export interface BodyScale {
  /** World metres per metre of the measured stride (a build's girth and anything scaling him). */
  readonly metres: number;
  /** His leg in the world, hip to ankle, metres. */
  readonly legM: number;
}

/**
 * How a speed is walked by this body. `quick` is his own cadence
 * (`GAIT_MANNER`), `long` his own stride.
 */
export function strideAt(
  stride: CharacterStride,
  speed: number,
  body: BodyScale,
  quick = 1,
  long = 1,
): StrideNow {
  const stroll = strollShare(speed, body.legM);
  const own = lerp(stride.run.strideM, stride.walk.strideM, stroll) * body.metres;
  const { min, stroll: mostStroll, run: mostRun } = GAIT_FEEL.strideScale;
  /* A strolling foot stays down for the whole of its share, so the leg's reach caps the stride. */
  const down = (stride.walk.down[0] + stride.walk.down[1]) / 2;
  const reach = (GAIT_FEEL.stanceReach * body.legM) / (down * stride.walk.strideM * body.metres);
  const most = lerp(mostRun, Math.min(mostStroll, reach), stroll);
  const wanted = speed / Math.max(1e-6, cadenceFor(speed, quick) * own);
  const scale = Math.max(min, Math.min(most, wanted * long));
  return { stroll, scale, strideM: own * scale };
}

/**
 * One frame. `covered` is the floor really covered this frame, metres.
 * Returns true on the frame he sets off, so the caller can choose the foot.
 */
export function stepGait(
  state: GaitState,
  stride: CharacterStride,
  covered: number,
  delta: number,
  body: BodyScale,
  quick = 1,
  long = 1,
): boolean {
  const covering = delta > 0 ? covered / delta : 0;
  state.speed += (covering - state.speed) * (1 - Math.exp(-GAIT_FEEL.speedFollow * delta));
  const was = state.moving;
  /* Off the frame's own speed to start, so the first step is not a frame late. */
  state.rest = covering > GAIT_FEEL.moveBelow ? 0 : state.rest + delta;
  /* Stopped is stopped: a few frames of no floor, not the smoothed speed running down. */
  state.moving = was ? state.rest < GAIT_FEEL.restAfter : covering > GAIT_FEEL.moveAbove;
  state.since = was === state.moving ? state.since + delta : 0;
  const now = strideAt(stride, Math.max(state.speed, covering * 0.5), body, quick, long);
  state.stroll = now.stroll;
  state.scale = now.scale;
  state.strideM = now.strideM;
  state.downMost = (GAIT_FEEL.stanceReach * body.legM) / Math.max(1e-4, now.strideM);
  if (state.moving) {
    const turns = state.phase + covered / Math.max(1e-4, now.strideM);
    const whole = Math.floor(turns);
    state.phase = turns - whole;
    state.cycle = (state.cycle + whole) % stride.walk.cycles;
  }
  return state.moving && !was;
}

/** Seconds into a clip for a place in the stride. */
export function clipTime(clip: ClipStride, phase: number, cycle: number): number {
  const length = clip.cycleSeconds * clip.cycles;
  const time = ((cycle % clip.cycles) + phase) * clip.cycleSeconds + clip.leftLandsAt;
  return time - Math.floor(time / length) * length;
}

/** When a foot lands and for how long, blended between the two clips, in turns of the cycle. */
export function footWindow(
  stride: CharacterStride,
  foot: 0 | 1,
  stroll: number,
  downMost = 1,
): { readonly lands: number; readonly down: number } {
  return {
    lands: lerp(stride.run.lands[foot], stride.walk.lands[foot], stroll),
    down: Math.min(downMost, lerp(stride.run.down[foot], stride.walk.down[foot], stroll)),
  };
}

/** Whether a foot is down at a place in the stride. */
export function footDown(
  stride: CharacterStride,
  foot: 0 | 1,
  stroll: number,
  phase: number,
  downMost = 1,
): boolean {
  const { lands, down } = footWindow(stride, foot, stroll, downMost);
  const since = phase - lands;
  return since - Math.floor(since) < down;
}

/** The place in the stride where a foot has just left the floor: where a first step starts. */
export function liftOff(
  stride: CharacterStride,
  foot: 0 | 1,
  stroll: number,
  downMost = 1,
): number {
  const { lands, down } = footWindow(stride, foot, stroll, downMost);
  const at = lands + down + 0.01;
  return at - Math.floor(at);
}
