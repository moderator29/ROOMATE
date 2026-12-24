/**
 * Which way the camera looks out of doors.
 *
 * Along the street he is on, toward the end he is going to, and never into a
 * wall; in a square, the way he is going, if there is a view that way. It
 * used to look the way he faced, so a raccoon at a shop window was a picture
 * of a shop window.
 *
 * The way he is going is where he has really been, averaged over the last
 * metre or so (`heading.overMetres`), and never how he is turned or how fast
 * he is moving. So nothing here changes while he stands, however he turns on
 * the spot, and a stop in the middle of turning back is no different from no
 * stop at all: the view comes round once, after he has walked some way back.
 *
 * Pure, on plain numbers. The rig eases the answer (`turnTowards`).
 */

import { CAMERA_STREET, TRAFFIC, type OutdoorKind } from '@roomate/content';
import { openView, type CameraBlocker } from '@roomate/world';

const DEG = Math.PI / 180;
const { heading: TUNING } = CAMERA_STREET;
/** The height a view is judged at, in metres: over a car, under an awning. */
const EYE = 1.6;

/** A street, as its middle line and its width. */
export interface StreetLine {
  readonly from: { readonly x: number; readonly z: number };
  readonly to: { readonly x: number; readonly z: number };
  readonly width: number;
}

/** Open ground, from its low corner. */
export interface OpenGround {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
}

/** The ways through a place. With none given, all of it is open ground. */
export interface OutdoorWays {
  readonly streets: readonly StreetLine[];
  readonly squares: readonly OpenGround[];
  /** How far from the middle line the paint puts the cars and the bicycles, metres. */
  readonly lanes?: { readonly traffic: number | null; readonly cycle: number | null };
}

/** The heading as the rig keeps it between frames. */
export interface StreetHeading {
  /** The way the camera should look, in degrees, 0 towards +Z. */
  heading: number;
  kind: OutdoorKind;
  street: StreetLine | null;
  /** The way he has been going: a direction as long as it is sure, 0 to 1. */
  goingX: number;
  goingZ: number;
  x: number;
  z: number;
  /** In a square: the way he was going, and where he stood, when the view was last chosen. */
  judged: { going: number; x: number; z: number };
}

const along = (line: StreetLine): { readonly x: number; readonly z: number; length: number } => {
  const dx = line.to.x - line.from.x;
  const dz = line.to.z - line.from.z;
  const length = Math.hypot(dx, dz) || 1;
  return { x: dx / length, z: dz / length, length };
};

/** Whether he stands on a street, its pavements and doorsteps included. */
function isOn(line: StreetLine, x: number, z: number): boolean {
  const way = along(line);
  const px = x - line.from.x;
  const pz = z - line.from.z;
  const far = px * way.x + pz * way.z;
  const off = Math.abs(px * way.z - pz * way.x);
  return off <= line.width / 2 + TUNING.edgeMetres && far >= 0 && far <= way.length;
}

/** The street under a car: which way it runs, radians, and how far right of the car its own lane is, metres. */
export interface RoadUnder {
  readonly runs: number;
  readonly laneRightM: number;
  /** Which of its sides the nearer pavement is on. */
  readonly kerb: 'left' | 'right';
}

/**
 * The street under a car, or undefined off a street. Where two cross, the
 * one it is more nearly going along. Everybody keeps right, in the lane the
 * road paints for them: a car in the cars', a bicycle in the red one.
 */
export function roadUnder(
  ways: OutdoorWays,
  x: number,
  z: number,
  facing: number,
  by: 'traffic' | 'cycle' = 'traffic',
): RoadUnder | undefined {
  const painted = ways.lanes?.[by] ?? ways.lanes?.traffic ?? TRAFFIC.laneOffsetM;
  let best: RoadUnder | undefined;
  let most = 0;
  for (const line of ways.streets) {
    if (!isOn(line, x, z)) continue;
    const way = along(line);
    const runs = Math.abs(way.x * Math.sin(facing) + way.z * Math.cos(facing));
    if (runs <= most) continue;
    most = runs;
    const ahead = way.x * Math.sin(facing) + way.z * Math.cos(facing) < 0 ? -1 : 1;
    const right = ((z - line.from.z) * way.x - (x - line.from.x) * way.z) * ahead;
    /* Too narrow for two lanes: the middle will do. */
    const lane = line.width / 2 > painted * 1.5 ? painted : 0;
    best = {
      runs: Math.atan2(way.x, way.z),
      laneRightM: lane - right,
      kerb: right < 0 ? 'left' : 'right',
    };
  }
  return best;
}

function inSquare(ground: OpenGround, x: number, z: number): boolean {
  return (
    x >= ground.x && x <= ground.x + ground.width && z >= ground.z && z <= ground.z + ground.depth
  );
}

const headingOf = (x: number, z: number): number => Math.atan2(x, z) / DEG;
const between = (a: number, b: number): number => ((((b - a + 180) % 360) + 360) % 360) - 180;

/** The way he asked for, or the nearest one to it that is a view and not a wall. */
export function openWay(
  blockers: readonly CameraBlocker[],
  x: number,
  z: number,
  wanted: number,
): number {
  let best = wanted;
  let furthest = -1;
  for (const turn of TUNING.tries) {
    const view = openView(blockers, { x, y: EYE, z }, wanted + turn, TUNING.openMetres);
    if (view >= TUNING.openMetres) return wanted + turn;
    if (view > furthest) {
      furthest = view;
      best = wanted + turn;
    }
  }
  return best;
}

/** Where a person put down here, facing this way, is shown first. */
export function arriveHeading(
  ways: OutdoorWays | undefined,
  blockers: readonly CameraBlocker[],
  x: number,
  z: number,
  facing: number,
): StreetHeading {
  const fx = Math.sin(facing * DEG);
  const fz = Math.cos(facing * DEG);
  const here = { goingX: 0, goingZ: 0, x, z, judged: { going: facing, x, z } };
  const square = ways?.squares.some((ground) => inSquare(ground, x, z)) ?? true;
  const street = square ? null : bestStreet(ways?.streets ?? [], x, z, fx, fz);
  if (street === null)
    return { ...here, kind: 'square', street: null, heading: openWay(blockers, x, z, facing) };
  const way = along(street);
  const faces = fx * way.x + fz * way.z;
  /* Square on to it, he has not chosen: the longer way has more street in it. */
  const done = (x - street.from.x) * way.x + (z - street.from.z) * way.z;
  const sign = Math.abs(faces) < TUNING.undecided ? (done < way.length / 2 ? 1 : -1) : faces;
  return {
    ...here,
    kind: 'street',
    street,
    heading: headingOf(way.x * Math.sign(sign), way.z * Math.sign(sign)),
  };
}

/** The street he is on; where two cross, the one that runs the way he goes. */
function bestStreet(
  streets: readonly StreetLine[],
  x: number,
  z: number,
  dx: number,
  dz: number,
): StreetLine | null {
  let best: StreetLine | null = null;
  let most = -1;
  for (const line of streets) {
    if (!isOn(line, x, z)) continue;
    const way = along(line);
    const runs = Math.abs(dx * way.x + dz * way.z);
    if (runs > most) {
      most = runs;
      best = line;
    }
  }
  return best;
}

/**
 * One frame. `steering` is whether the camera is in the player's own hands:
 * where he has been is still counted, and nothing is turned.
 */
export function stepHeading(
  state: StreetHeading,
  ways: OutdoorWays | undefined,
  blockers: readonly CameraBlocker[],
  x: number,
  z: number,
  steering: boolean,
): void {
  const stepX = x - state.x;
  const stepZ = z - state.z;
  const step = Math.hypot(stepX, stepZ);
  if (step < 1e-5) return;
  state.x = x;
  state.z = z;
  /* By the metre, not by the second: a slow machine and a fast one agree, and standing still counts for nothing. */
  const keep = Math.exp(-step / TUNING.overMetres);
  state.goingX = state.goingX * keep + (stepX / step) * (1 - keep);
  state.goingZ = state.goingZ * keep + (stepZ / step) * (1 - keep);
  if (steering) return;
  const sure = Math.hypot(state.goingX, state.goingZ);
  if (sure < TUNING.settled) return;

  if (ways?.squares.some((ground) => inSquare(ground, x, z)) ?? true) {
    openGround(state, blockers, x, z);
    return;
  }
  const crossing = bestStreet(ways?.streets ?? [], x, z, state.goingX, state.goingZ);
  if (crossing === null) {
    openGround(state, blockers, x, z);
    return;
  }
  const mine = state.street;
  const still = mine !== null && isOn(mine, x, z);
  if (!still) {
    state.street = crossing;
    look(state, crossing, 0);
  } else if (mine !== crossing) {
    const way = along(crossing);
    const own = along(mine);
    if (
      Math.abs(state.goingX * way.x + state.goingZ * way.z) > TUNING.corner &&
      Math.abs(state.goingX * own.x + state.goingZ * own.z) < TUNING.leaves
    ) {
      state.street = crossing;
      look(state, crossing, 0);
    }
  } else look(state, mine, TUNING.back);
  state.kind = 'street';
}

/** At the wheel the car's nose is the way he is going, corners and all. */
export function followRide(state: StreetHeading, x: number, z: number, nose: number): void {
  state.x = x;
  state.z = z;
  state.heading = nose;
}

/** Look along a street the way he is going, if he is going that way surely enough to turn round for. */
function look(state: StreetHeading, line: StreetLine, sure: number): void {
  const way = along(line);
  const going = state.goingX * way.x + state.goingZ * way.z;
  const looking = Math.sin(state.heading * DEG) * way.x + Math.cos(state.heading * DEG) * way.z;
  const sign = Math.abs(going) >= Math.max(sure, 1e-6) ? Math.sign(going) : Math.sign(looking) || 1;
  state.heading = headingOf(way.x * sign, way.z * sign);
}

/**
 * In a square: the way he goes, once that is well off the way he was going
 * when the view was last chosen, or once he has walked up to a wall. Judged
 * against what was asked for and not against what it looks at, or a view
 * turned aside from a wall would be chosen again on every step.
 */
function openGround(
  state: StreetHeading,
  blockers: readonly CameraBlocker[],
  x: number,
  z: number,
): void {
  state.kind = 'square';
  state.street = null;
  const going = headingOf(state.goingX, state.goingZ);
  const { judged } = state;
  const turned = Math.abs(between(judged.going, going)) >= TUNING.squareTurn;
  const since = Math.hypot(x - judged.x, z - judged.z);
  /* A long arc is caught at its start: once he has walked on, the last of the turn is made up. */
  const settled =
    since >= TUNING.overMetres * 2 && Math.abs(between(judged.going, going)) >= TUNING.squareLeft;
  const shut =
    since >= TUNING.openMetres / 4 &&
    openView(blockers, { x, y: EYE, z }, state.heading, TUNING.openMetres) < TUNING.openMetres / 2;
  if (!turned && !settled && !shut) return;
  state.judged = { going, x, z };
  state.heading = openWay(blockers, x, z, going);
}
