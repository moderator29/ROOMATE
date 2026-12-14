/**
 * One raccoon working round a gym: which station, where it is, what the body
 * is doing. The sim's station machine (`sim/activity/station.ts`) decides
 * the phases; this adds the walking, the claim on the equipment and the
 * pose the rig is handed.
 *
 * A goer runs an activity's beats on a beat clock of its own that only runs
 * on the equipment, so every station gets its full set however far apart the
 * stations stand (the harness runs citizens round and round the gym; the
 * player's goer reads the real session's beat instead, where the sim's rule
 * holds: a station whose beat ran out on the walk is skipped). On reaching a beat it claims the first free
 * anchor of that kind, walks the aisles to its approach spot, steps on and
 * turns to the anchor's facing, and only then starts. It lets go of the
 * anchor when it moves on, so nobody ever shares a treadmill, and somebody
 * who finds every bench taken waits rather than walking through one.
 */

import {
  stationFor,
  type ActivityDef,
  type AnimHint,
  type RestPose,
  type StandInAnchor,
  type StandInLayout,
  type StandInPoint,
  anchorKind,
} from '@roomate/content';
import {
  aisleRoute,
  alongRoute,
  freeAnchor,
  onEquipment,
  startStations,
  stepStation,
  type StationRun,
} from '@roomate/sim';

/** Walking pace between stations, metres a second. */
export const GOER_PACE = 1.25;
/** Turning onto the anchor's facing, radians a second. */
const TURN_RATE = 5;

export interface GoerState {
  readonly run: StationRun;
  readonly anchorId: string | null;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly route: readonly StandInPoint[] | null;
  readonly walked: number;
  /**
   * Seconds on this goer's own beat clock. It runs only while the goer is
   * exercising: a set is a set, however long the walk to the rack took.
   */
  readonly clock: number;
}

export interface GoerWorld {
  readonly activity: ActivityDef;
  readonly layout: StandInLayout;
  /** Anchors held by anyone in the place. Shared by every goer; mutated by `stepGoer`. */
  readonly taken: Set<string>;
  readonly beatSeconds: number;
}

export function createGoer(world: GoerWorld, at: StandInPoint, clock: number): GoerState {
  return {
    run: startStations(world.activity),
    anchorId: null,
    x: at.x,
    z: at.z,
    facing: 0,
    route: null,
    walked: 0,
    clock,
  };
}

function anchorOf(world: GoerWorld, id: string | null): StandInAnchor | undefined {
  return id === null ? undefined : world.layout.anchors.find((a) => a.id === id);
}

function turnToward(from: number, to: number, step: number): number {
  const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return Math.abs(diff) <= step ? to : from + Math.sign(diff) * step;
}

/** The beat the goer's own clock is on, or null when its round of the gym is over. */
function beatNow(world: GoerWorld, state: GoerState): number | null {
  const n = world.activity.beats.length;
  const index = Math.floor(state.clock / world.beatSeconds) % n;
  /* The clock has gone round: this goer's session is over and the next one starts. */
  return index < state.run.beatIndex ? null : index;
}

/** Advance one goer by `dt` real seconds. */
export function stepGoer(world: GoerWorld, state: GoerState, dt: number): GoerState {
  let s: GoerState = {
    ...state,
    clock: state.run.phase === 'loop' ? state.clock + dt : state.clock,
  };
  const now = beatNow(world, s);

  if (s.run.phase === 'done') {
    if (s.anchorId !== null) world.taken.delete(s.anchorId);
    if (now === null) return { ...s, anchorId: null };
    return {
      ...s,
      run: { ...startStations(world.activity), beatIndex: now },
      anchorId: null,
      route: null,
    };
  }

  /* Claim a station for the beat, or keep waiting for one to come free. */
  if (s.run.phase === 'approach' && s.anchorId === null) {
    const kind = anchorKind(s.run.anchor);
    const anchor = freeAnchor(world.layout.anchors, kind, world.taken);
    if (anchor !== null) {
      world.taken.add(anchor.id);
      s = {
        ...s,
        anchorId: anchor.id,
        route: aisleRoute(world.layout.aisles, world.layout.spineX, s, anchor.approach),
        walked: 0,
      };
    }
  }

  const anchor = anchorOf(world, s.anchorId);
  let atApproach = false;
  let aligned = false;

  if (s.run.phase === 'approach' && s.route !== null) {
    const walked = s.walked + GOER_PACE * dt;
    const at = alongRoute(s.route, walked);
    s = { ...s, walked, x: at.x, z: at.z, facing: at.done ? s.facing : at.facing };
    atApproach = at.done;
  }

  if (s.run.phase === 'align' && anchor !== undefined) {
    const dx = anchor.use.x - s.x;
    const dz = anchor.use.z - s.z;
    const gap = Math.hypot(dx, dz);
    const step = GOER_PACE * 0.6 * dt;
    if (gap > step) {
      s = {
        ...s,
        x: s.x + (dx / gap) * step,
        z: s.z + (dz / gap) * step,
        facing: Math.atan2(dx, dz),
      };
    } else {
      const want = (anchor.use.facing * Math.PI) / 180;
      const facing = turnToward(s.facing, want, TURN_RATE * dt);
      s = { ...s, x: anchor.use.x, z: anchor.use.z, facing };
      aligned = Math.abs(Math.atan2(Math.sin(want - facing), Math.cos(want - facing))) < 1e-3;
    }
  }

  const before = s.run;
  const run = stepStation(before, world.activity, { beatNow: now, atApproach, aligned }, dt);
  /* Moving on: let go of the old station, and walk from where we stand. */
  if (run.beatIndex !== before.beatIndex || run.phase === 'done') {
    if (s.anchorId !== null) world.taken.delete(s.anchorId);
    return { ...s, run, anchorId: null, route: null, walked: 0 };
  }
  return { ...s, run };
}

/** What the rig is handed for a goer this frame. */
export interface GoerPose {
  readonly x: number;
  readonly z: number;
  /** The floor under the feet: a treadmill's deck while on it. */
  readonly y: number;
  readonly facing: number;
  readonly speed: number;
  readonly action: AnimHint | null;
  /** The seat or bench to settle onto while on the equipment; facing in degrees. */
  readonly rest: {
    readonly x: number;
    readonly z: number;
    readonly surfaceY: number;
    readonly facing: number;
    readonly pose: RestPose;
  } | null;
}

/** Whether the goer is on its feet and moving this frame. */
export function goerWalking(world: GoerWorld, state: GoerState): boolean {
  if (state.run.phase === 'approach') {
    const end = state.route?.[state.route.length - 1];
    return end !== undefined && Math.hypot(end.x - state.x, end.z - state.z) > 0.01;
  }
  if (state.run.phase === 'align') {
    const anchor = anchorOf(world, state.anchorId);
    return (
      anchor !== undefined && Math.hypot(anchor.use.x - state.x, anchor.use.z - state.z) > 0.01
    );
  }
  return false;
}

export function goerPose(world: GoerWorld, state: GoerState): GoerPose {
  const anchor = anchorOf(world, state.anchorId);
  const station = stationFor(state.run.anchor);
  const on = onEquipment(state.run) && anchor !== undefined;
  const looping = state.run.phase === 'loop';
  const settled = state.run.phase === 'start' || looping;
  return {
    x: state.x,
    z: state.z,
    y: on || state.run.phase === 'rest' ? (anchor?.use.y ?? 0) : 0,
    facing: state.facing,
    speed: goerWalking(world, state) ? GOER_PACE : looping ? station.rigStandIn.speed : 0,
    action: looping ? station.rigStandIn.action : null,
    rest:
      settled && anchor !== undefined && anchor.rest !== null
        ? {
            x: anchor.use.x,
            z: anchor.use.z,
            surfaceY: anchor.rest.surfaceY,
            facing: anchor.use.facing,
            pose: anchor.rest.pose,
          }
        : null,
  };
}
