/**
 * Walking up to the thing you are about to use.
 *
 * An action is a whole beat: approach, turn, do, finish. Until now the
 * resolver refused anything the raccoon was not already standing on, so the
 * player had to park themselves by hand and the first two beats were theirs
 * to perform. This is those two beats, as rules.
 *
 * It is a steering controller, not a pathfinder: the route comes from
 * `routeBetween`, the one grid search the roommates already walk on. What is
 * here is walking it: head for the furthest point of the route he could walk
 * straight to, stop at the spot, turn, and give up when nothing helps.
 *
 * Pure, like everything in `packages/sim`: no clock, no randomness. Progress
 * is measured in sim minutes handed in by the caller.
 */

import {
  APPROACH,
  INCIDENTAL_KINDS,
  INTERACT,
  MOVEMENT,
  type InteriorDef,
  type InteractionDef,
  type InteractionVerb,
  type InteriorObjectDef,
} from '@roomate/content';
import type { MoveInput } from '../core/movement.js';
import { clearLine, clearingStep, isWalkable, type Obstacles } from '../world/collision.js';
import { routeBetween, type Point } from '../ai/navigate.js';
import { interactionsOf } from './seating.js';
import { interactSpot } from './interact.js';

/** A walk towards one object, with one verb waiting at the end of it. */
export interface ApproachState {
  readonly objectId: string;
  readonly verb: InteractionVerb;
  /** Where the raccoon has to stand. */
  readonly spot: Point;
  /** What he has to be looking at once he is there. */
  readonly aim: Point;
  /** The corners still to walk round. The spot itself is not in here. */
  readonly path: readonly Point[];
  readonly phase: ApproachPhase;
  /** Where he was when the walk was last stepped, to see whether he moved. */
  readonly was: Point;
  /** Metres walked since the last step that counted as progress. */
  readonly movedSinceCheck: number;
  /** Sim minutes since he last made that progress. */
  readonly stalledMinutes: number;
  /** Sim minutes the whole walk has taken, as its own budget. */
  readonly walkedMinutes: number;
}

export type ApproachPhase = 'walking' | 'turning';

/** Just enough of a mover for the controller to steer it. */
export interface ApproachActor {
  readonly x: number;
  readonly z: number;
  /** Radians, 0 is +Z, as the mover reports it. */
  readonly facing: number;
}

export type ApproachStep =
  /** Keep going, and feed the mover this. */
  | { readonly kind: 'moving'; readonly approach: ApproachState; readonly intent: MoveInput }
  /** Standing on the spot, facing the object: run the verb. */
  | { readonly kind: 'arrived' }
  /** Getting nowhere. Give up and say so. */
  | { readonly kind: 'stuck' };

/** Shortest signed angle from `a` to `b`, in radians. */
function angleDelta(a: number, b: number): number {
  const tau = Math.PI * 2;
  return ((((b - a) % tau) + tau + Math.PI) % tau) - Math.PI;
}

function distance(a: Point, b: ApproachActor): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/**
 * Plan the walk. The route is empty when the spot is already in a straight
 * line — and also when there is no route at all, which `routeBetween`
 * cannot tell apart; a walk that goes nowhere ends in `stuck` instead.
 */
export function planApproach(
  apartment: InteriorDef,
  from: ApproachActor,
  object: InteriorObjectDef,
  verb: InteractionVerb,
  /** The seat it is done in, when that is not the thing itself: he walks to the chair. */
  at: InteriorObjectDef = object,
): ApproachState {
  const spot = interactSpot(at);
  return {
    objectId: object.id,
    verb,
    spot,
    aim: { x: at.x, z: at.z },
    path: routeBetween(apartment, { x: from.x, z: from.z }, spot),
    phase: 'walking',
    was: { x: from.x, z: from.z },
    movedSinceCheck: 0,
    stalledMinutes: 0,
    walkedMinutes: 0,
  };
}

/**
 * How many corners of the route he is done with: he heads for the furthest
 * one he could walk straight to from here. A corner is never crossed off just
 * for being near. Crossed off from half a metre away, it left him steering
 * for the next one through the wall between them, and that is where he stood
 * until the walk gave up: the wall end by the fridge, the bathroom door.
 */
function cornersDone(approach: ApproachState, actor: ApproachActor, obstacles: Obstacles): number {
  const ahead = [...approach.path, approach.spot];
  for (const room of [APPROACH.cornerRoomMetres, 0]) {
    for (let i = ahead.length - 1; i > 0; i -= 1) {
      const point = ahead[i];
      if (point !== undefined && clearLine(actor, point, MOVEMENT.radius + room, obstacles)) {
        return i;
      }
    }
  }
  const [next] = approach.path;
  return next !== undefined && distance(next, actor) < APPROACH.cornerReachMetres ? 1 : 0;
}

/**
 * The way to push, leant off whatever he is brushing past, so he rounds a
 * corner instead of catching on it. Between two things the leans cancel out.
 */
function roundCorners(heading: Point, actor: ApproachActor, obstacles: Obstacles): Point {
  const length = distance(heading, actor) || 1;
  let x = (heading.x - actor.x) / length;
  let z = (heading.z - actor.z) / length;
  const range = MOVEMENT.radius + APPROACH.cornerRoomMetres;
  for (const box of obstacles.boxes) {
    const awayX = actor.x - Math.min(Math.max(actor.x, box.minX), box.maxX);
    const awayZ = actor.z - Math.min(Math.max(actor.z, box.minZ), box.maxZ);
    const gap = Math.hypot(awayX, awayZ);
    if (gap >= range || gap === 0) continue;
    const lean = Math.min(1, (range - gap) / APPROACH.cornerRoomMetres) * APPROACH.cornerLean;
    x += (awayX / gap) * lean;
    z += (awayZ / gap) * lean;
  }
  const pushed = Math.hypot(x, z) || 1;
  return { x: x / pushed, z: z / pushed };
}

/**
 * True when he has walked as close as the furniture lets him: on the spot,
 * or, when the spot itself is not floor, in reach of it at the route's end.
 */
function atTheSpot(approach: ApproachState, actor: ApproachActor, obstacles: Obstacles): boolean {
  const toSpot = distance(approach.spot, actor);
  if (toSpot <= APPROACH.arriveMetres) return true;
  if (toSpot > INTERACT.reachMetres) return false;
  if (isWalkable(approach.spot.x, approach.spot.z, MOVEMENT.radius, obstacles)) return false;
  return approach.path.length === 0;
}

/**
 * A walk towards a heading, eased down over the last metre so the raccoon
 * arrives at the sink rather than skidding into it. A jog while there is
 * real distance left to cover.
 */
function walkTowards(way: Point, actor: ApproachActor, toSpot: number): MoveInput {
  const ease = Math.min(1, Math.max(APPROACH.easeFloor, toSpot / APPROACH.easeMetres));
  /* He travels the way he faces, so at full pace a sharp corner is a wide arc into the wall. */
  const ahead = Math.sin(actor.facing) * way.x + Math.cos(actor.facing) * way.z;
  const tilt = ease * Math.max(APPROACH.cornerFloor, ahead);
  return { x: way.x * tilt, z: way.z * tilt, run: toSpot > APPROACH.runBeyondMetres };
}

/**
 * Turning on the spot: the same direction, at a tilt the mover will turn on
 * but barely walk on. The mover has no turn-in-place input of its own, and
 * giving it one would be a change to the movement every client predicts.
 */
function turnTowards(aim: Point, actor: ApproachActor): MoveInput {
  const dx = aim.x - actor.x;
  const dz = aim.z - actor.z;
  const length = Math.hypot(dx, dz) || 1;
  return {
    x: (dx / length) * APPROACH.turnTilt,
    z: (dz / length) * APPROACH.turnTilt,
    run: false,
  };
}

/** True when the raccoon is looking at what he is about to use. */
export function facingTarget(approach: ApproachState, actor: ApproachActor): boolean {
  const wanted = Math.atan2(approach.aim.x - actor.x, approach.aim.z - actor.z);
  const slack = (APPROACH.faceToleranceDeg * Math.PI) / 180;
  return Math.abs(angleDelta(actor.facing, wanted)) <= slack;
}

/**
 * One step of the walk. `elapsedMinutes` is time he was really being walked:
 * nothing while a scene holds him, and never more than the mover itself was
 * stepped by, or a slow machine gives up on a walk that is going well.
 */
export function stepApproach(
  approach: ApproachState,
  actor: ApproachActor,
  elapsedMinutes: number,
  obstacles: Obstacles,
): ApproachStep {
  const toSpot = distance(approach.spot, actor);

  // As close as he gets: turn to face it, then go. Moved off it while he turns, he walks back.
  const kept = approach.phase === 'turning' && toSpot <= APPROACH.leaveMetres;
  if (kept || atTheSpot(approach, actor, obstacles)) {
    if (facingTarget(approach, actor)) return { kind: 'arrived' };
    return {
      kind: 'moving',
      approach: { ...approach, phase: 'turning', was: { x: actor.x, z: actor.z } },
      intent: turnTowards(approach.aim, actor),
    };
  }

  /*
   * Progress is ground covered, not distance to the target.
   *
   * Measuring the gap to the spot reads a detour as a stall: the route out
   * of the hall to the laundry basket goes away from it for a second or two,
   * and a raccoon who walks the long way round the table was giving up on
   * the way. It also has to accumulate over frames rather than be tested
   * frame on frame, because one frame at walking pace covers about the
   * threshold and the answer would come down to the frame rate.
   */
  const walked =
    approach.movedSinceCheck + Math.hypot(actor.x - approach.was.x, actor.z - approach.was.z);
  const moving = walked > APPROACH.progressMetres;
  const stalledMinutes = moving ? 0 : approach.stalledMinutes + elapsedMinutes;
  const walkedMinutes = approach.walkedMinutes + elapsedMinutes;
  if (stalledMinutes > APPROACH.giveUpMinutes) return { kind: 'stuck' };
  if (walkedMinutes > APPROACH.maxWalkMinutes) return { kind: 'stuck' };
  const path = approach.path.slice(cornersDone(approach, actor, obstacles));
  const next: ApproachState = {
    ...approach,
    path,
    phase: 'walking',
    was: { x: actor.x, z: actor.z },
    movedSinceCheck: moving ? 0 : walked,
    stalledMinutes,
    walkedMinutes,
  };
  // Getting nowhere: step towards open floor rather than on into the corner.
  if (!moving && stalledMinutes > APPROACH.unwedgeMinutes) {
    const out = clearingStep({ x: actor.x, z: actor.z }, MOVEMENT.radius, obstacles);
    if (out !== null) return { kind: 'moving', approach: next, intent: { ...out, run: false } };
  }
  const way = roundCorners(path[0] ?? approach.spot, actor, obstacles);
  const intent = walkTowards(way, actor, toSpot);
  // The mover refuses a step that does not fit: in a tight gap, take small ones.
  if (moving || stalledMinutes < APPROACH.creepAfterMinutes) {
    return { kind: 'moving', approach: next, intent };
  }
  const { creepTilt } = APPROACH;
  return {
    kind: 'moving',
    approach: next,
    intent: { x: way.x * creepTilt, z: way.z * creepTilt, run: false },
  };
}

/**
 * The nearest object in the flat offering any of these verbs, whether or not
 * it is in reach.
 *
 * The action wheel used to search only what was already within arm's length,
 * so "Chores" in the bedroom answered with a shrug while the sink stood four
 * metres away with washing up in it. With a walk-up, the whole flat is in
 * range of a tap.
 *
 * Incidental kinds lose to everything else, however close they are. The
 * player lands on the hall rug, and the rug takes `tidy`: without this,
 * "Chores" answered with Shake The Rug every single time, from a spot two
 * rooms from the washing up.
 */
export function nearestOffering(
  apartment: InteriorDef,
  from: ApproachActor,
  verbs: readonly InteractionVerb[],
  /** Whether he could do it now: a bed with somebody in it is not the nearest bed. */
  open: (object: InteriorObjectDef, def: InteractionDef) => boolean = () => true,
): { readonly object: InteriorObjectDef; readonly verb: InteractionVerb } | undefined {
  let best:
    | { object: InteriorObjectDef; verb: InteractionVerb; distance: number; incidental: boolean }
    | undefined;
  for (const object of apartment.objects) {
    /* The player's search: a roommates' own verb is never his (ACT-095). */
    const match = interactionsOf(object).find(
      (def) => def.roommatesOnly !== true && verbs.includes(def.verb) && open(object, def),
    );
    if (!match) continue;
    const incidental = INCIDENTAL_KINDS.includes(object.kind);
    const away = distance(interactSpot(object), from);
    const better =
      best === undefined ||
      (best.incidental && !incidental) ||
      (best.incidental === incidental && away < best.distance);
    if (better) best = { object, verb: match.verb, distance: away, incidental };
  }
  if (best === undefined) return undefined;
  return { object: best.object, verb: best.verb };
}
