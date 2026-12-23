/**
 * The follow camera where walls are near: close behind him, a little over
 * his head, looking where he goes, and never with anything solid between.
 *
 * One frame at a time, on plain numbers, so a test can walk him through every
 * door of every place. Nothing here is allocated once it is running.
 *
 * - The bearing stays where it is while he moves about in front of it. It
 *   comes round once he has walked a new way for a while, counted in metres
 *   and not in seconds, or makes for a door.
 * - The arm is as long as the room allows. What stands beside the line counts
 *   too, a little less the further round it is, so the arm starts in before a
 *   door frame reaches the line and the lens has no jump to make.
 * - Held in close it stays low behind his shoulder, sees a little wider, and
 *   goes to the nearest side with room.
 */

import { CAMERA_FOLLOW, CAMERA_SUBJECT } from '@roomate/content';
import { clearReach, enters, insideAny, seesPast, type SolidBox } from './clearance.ts';
import { doorLeaves } from './doorLeaves.ts';
import { lookAhead, type Body, type Choice } from './lensAhead.ts';
import { goesTo, route, routeRound } from './lensRoute.ts';
import type { LensRoom } from './lensRoom.ts';
import { ceilingAt } from '../roomFrame.ts';

const DEG = Math.PI / 180;
const TURN = CAMERA_FOLLOW.turn;
/** Bearings measured all round him, and the angle between two. */
const WAYS = 72;
const STEP = 360 / WAYS;

/** What the rig wants of the lens this frame. */
export interface FollowAsk {
  /** Him, on the floor, and the floor's height. */
  x: number;
  y: number;
  z: number;
  /** The arm it would have in the open, in metres, the tilt in degrees and the lens in degrees. */
  arm: number;
  tilt: number;
  fov: number;
  /** The lens when it is held right in. */
  widest: number;
  /** The picture's width by its height. */
  aspect: number;
  /** How far to his right it looks when it is held in, in degrees. */
  leans: number;
  /** Degrees the player's own hand has turned it since the last frame, and whether it is his now. */
  handTurn: number;
  his: boolean;
  /** An extra turn on top that is not kept: the first look, a talker. */
  extraTurn: number;
  /** Everybody else on their feet or in a seat here, on the floor. */
  others: Iterable<Body>;
  seconds: number;
  /** Put down here this frame: nothing eases from where it was. */
  placed: boolean;
}

export interface FollowState {
  /** The bearing it stands on from him, in degrees, and how fast that turns. */
  yaw: number;
  speed: number;
  /** The bearing it is on its way to; null when it is content. */
  target: number | null;
  /** It goes back along the way he came, and how far that is, in metres. */
  trailing: boolean;
  back: number;
  /** On its way round behind him, and how many metres he has gone a new way. */
  turning: boolean;
  newWay: number;
  /** The flat reach, in metres, eased, and how long there has been more room than that, in seconds. */
  reach: number;
  clearFor: number;
  /** How close it is held, 0 not at all to 1. */
  tight: number;
  /** How soon it will be shut in where it stands, 0 to 1: it comes round faster for it. */
  hurry: number;
  /** How long something solid has stood between the lens and him, in seconds. */
  blind: number;
  /** How long he has stood still, in seconds. */
  still: number;
  /** How far round somebody else it has gone, in degrees. */
  round: number;
  roundSpeed: number;
  /** The way he goes, averaged by metres walked. */
  goingX: number;
  goingZ: number;
  /** The way he came, x and z in turn, round and round, and the newest of them. */
  readonly crumbs: Float32Array;
  crumb: number;
  /** His pace, in metres a second, evened out. */
  paceX: number;
  paceZ: number;
  /** How far the point it follows moved this frame. */
  movedX: number;
  movedZ: number;
  /** Where he was, and the point it follows. */
  lastX: number;
  lastZ: number;
  x: number;
  y: number;
  z: number;
  fresh: boolean;
  /** The answer: the lens, the point it looks at, its field of view, and how far it is from his chest. */
  readonly eye: { x: number; y: number; z: number };
  /** Where the rules would have it; the lens itself goes there no faster than anybody can watch. */
  readonly ideal: { x: number; y: number; z: number };
  /** How fast it goes to it, metres a second against him; how fast it turns, degrees a second; and the way it looks, degrees. */
  slide: number;
  /** Where it goes in fact, and the arm it has. */
  readonly choice: Choice;
  farthest: number;
  sweep: number;
  /** How far to the edge of the picture he is, 0 to 1. */
  side: number;
  /** How much higher it stands to see over somebody seated, in metres, and how fast that goes. */
  lift: number;
  lifts: number;
  looks: number;
  readonly look: { x: number; y: number; z: number };
  fov: number;
  away: number;
}

export function newFollow(yaw = 0): FollowState {
  return {
    yaw,
    speed: 0,
    target: null,
    trailing: false,
    back: 0,
    turning: false,
    newWay: 0,
    reach: 0,
    clearFor: 0,
    tight: 0,
    hurry: 0,
    blind: 0,
    still: 0,
    round: 0,
    roundSpeed: 0,
    goingX: 0,
    goingZ: 0,
    crumbs: new Float32Array(CRUMBS * 2),
    crumb: 0,
    paceX: 0,
    paceZ: 0,
    movedX: 0,
    movedZ: 0,
    lastX: 0,
    lastZ: 0,
    x: 0,
    y: 0,
    z: 0,
    fresh: true,
    eye: { x: 0, y: 0, z: 0 },
    ideal: { x: 0, y: 0, z: 0 },
    slide: 0,
    choice: { x: 0, z: 0, held: false },
    farthest: 0,
    sweep: 0,
    side: 0,
    lift: 0,
    lifts: 0,
    looks: 0,
    look: { x: 0, y: 0, z: 0 },
    fov: 60,
    away: 1,
  };
}

/** The short way round, -180 to 180. */
export const wrap = (degrees: number): number => ((((degrees + 180) % 360) + 360) % 360) - 180;

/** Where he has been, a crumb every so many metres. */
const CRUMB_M = 0.12;
const CRUMBS = Math.ceil(TURN.trail / CRUMB_M);

/* The boxes near him this frame, and the reach each way. Reused. */
const near: SolidBox[] = [];
const ways = new Float32Array(WAYS);
const now = new Float32Array(WAYS);

function gatherFrom(
  boxes: readonly SolidBox[],
  x: number,
  z: number,
  within: number,
  swinging = false,
): void {
  for (let i = 0; i < boxes.length; i += 1) {
    const box = boxes[i];
    if (box === undefined || (box.off === true && !swinging)) continue;
    const reach = within + box.halfWidth + box.halfDepth;
    if (Math.abs(box.x - x) < reach && Math.abs(box.z - z) < reach)
      near.push(box.off === true ? { ...box, off: false } : box);
  }
}

function measure(x: number, y: number, z: number, height: number, wanted: number): void {
  for (let i = 0; i < WAYS; i += 1) {
    const way = i * STEP * DEG;
    ways[i] = clearReach(
      near,
      x,
      y,
      z,
      Math.sin(way),
      Math.cos(way),
      height,
      wanted,
      CAMERA_FOLLOW.spare,
    );
  }
}

/** The arm on a bearing, with what stands beside the line counted: it changes smoothly as he moves and as it turns. */
function reachOn(yaw: number, wanted: number): number {
  let reach = wanted;
  const slope = CAMERA_FOLLOW.sidelong * DEG;
  const across = Math.min(WAYS / 2, Math.ceil(wanted / (slope * STEP)));
  const middle = Math.round(yaw / STEP);
  for (let i = middle - across; i <= middle + across; i += 1) {
    const there = ways[((i % WAYS) + WAYS) % WAYS] ?? wanted;
    reach = Math.min(reach, there + slope * Math.abs(i * STEP - yaw));
  }
  return reach;
}

/** The height of the lens over his chest at a reach: down with him as it is held in, up only in a dead end. */
function riseAt(reach: number, wanted: number, tilt: number): number {
  const { squeezed, deadEnd, steepest, nearest } = CAMERA_FOLLOW;
  const held = smooth(1 - reach / Math.max(wanted, 1e-3));
  const shut = smooth((deadEnd - reach) / (deadEnd * 0.6));
  const from = tilt + (Math.max(tilt, squeezed) - tilt) * held;
  const pitch = from + (Math.max(from, steepest) - from) * shut;
  const climbed = Math.tan(pitch * DEG) * reach;
  return reach >= nearest ? climbed : Math.max(climbed, Math.sqrt(nearest ** 2 - reach ** 2));
}

const smooth = (share: number): number => {
  const t = Math.min(1, Math.max(0, share));
  return t * t * (3 - 2 * t);
};

/** Which way it should stand. */
function chooseBearing(state: FollowState, ask: FollowAsk, wanted: number, height: number): void {
  const step = Math.hypot(ask.x - state.lastX, ask.z - state.lastZ);
  const moved = step > 1e-4;
  if (moved) {
    const keep = Math.exp(-step / TURN.overMetres);
    state.goingX = state.goingX * keep + ((ask.x - state.lastX) / step) * (1 - keep);
    state.goingZ = state.goingZ * keep + ((ask.z - state.lastZ) / step) * (1 - keep);
  }
  if (ask.his) {
    state.trailing = false;
    state.target = null;
    state.turning = false;
    state.newWay = 0;
    return;
  }
  if (moved) comeRound(state, step, wanted);
  /* Shut in where it is going to stand, or where he is going to be: back along the way he came. */
  const base = state.target ?? state.yaw;
  const needs = Math.min(TURN.needs, wanted);
  measureSoon(state, wanted, height);
  if (!moved) {
    /* Where he stands it stands, but for being held close with more room a little to one side. */
    if (state.still <= 0.2 || state.reach >= TURN.standsWith) return;
    if (state.target !== null && Math.abs(wrap(state.target - state.yaw)) > TURN.until) return;
    const side = openSide(state, state.yaw, wanted, needs, TURN.cone);
    if (roomOn(state, side, wanted) < state.reach + 0.25) return;
    state.trailing = false;
    state.target = side;
    return;
  }
  if (roomOn(state, base, wanted) >= needs + (state.trailing ? TURN.spare : 0)) {
    state.trailing = false;
    return;
  }
  /* Walking at the lens the way he came is behind it, or in front of him: it steps aside for him. */
  const came = backAlong(state, wanted) && !(comesAt(state) && back.far < TURN.asideUnder);
  state.trailing =
    came &&
    Math.abs(wrap(back.yaw - state.yaw)) <= TURN.across &&
    glidesTo(state, back.yaw, back.far);
  if (state.trailing) {
    state.yaw = back.yaw;
    /* Further out than the crumb, where the room goes on behind it. */
    state.back = Math.max(back.far, roomOn(state, back.yaw, wanted));
    state.speed = 0;
    state.target = null;
    state.turning = false;
    return;
  }
  const open = came ? back.yaw : openSide(state, base, wanted, needs);
  if (Math.abs(wrap(open - state.yaw)) > 1) state.target = open;
}

/**
 * He has stopped, and the lens stands somewhere it chose for itself round the
 * other side of him: the rules go on from there. Back to their own bearing it
 * would have to pass him by, right before his nose, or come in to him first.
 */
function takeOver(state: FollowState, ask: FollowAsk, wanted: number, height: number): void {
  const { restsAfter, restsWithin, restsNearer } = CAMERA_FOLLOW.ahead;
  if (ask.his || !state.choice.held || state.still < restsAfter) return;
  const { eye, ideal, x, z } = state;
  const bearing = Math.atan2(eye.x - x, eye.z - z) / DEG;
  const far = Math.hypot(eye.x - x, eye.z - z);
  const passes =
    Math.abs(wrap(bearing - Math.atan2(ideal.x - x, ideal.z - z) / DEG)) >= restsWithin;
  if (!passes && Math.hypot(ideal.x - x, ideal.z - z) > far - restsNearer) return;
  state.yaw = wrap(bearing - ask.extraTurn);
  state.speed = 0;
  measureSoon(state, wanted, height);
  const { goingX, goingZ } = state;
  const behind = goingX === 0 && goingZ === 0 ? bearing : Math.atan2(-goingX, -goingZ) / DEG;
  state.target = wrap(roomRound(bearing, behind, wanted) - ask.extraTurn);
  state.trailing = false;
  state.turning = false;
  state.round = 0;
  state.roundSpeed = 0;
  state.reach = far;
  /* There has been room behind it all along: back it goes at once. */
  state.clearFor = CAMERA_FOLLOW.outAfterMs / 1000;
  state.ideal.x = eye.x;
  state.ideal.y = eye.y;
  state.ideal.z = eye.z;
}

/** Round him from a bearing to where there is room for the whole arm, on the side he came from if it can, and nowhere past him closely. */
function roomRound(from: number, behind: number, wanted: number): number {
  const { restsRound, restsPast } = CAMERA_FOLLOW.ahead;
  const least = Math.min(reachOn(from, wanted), restsPast);
  let best = from;
  let fewest = Number.POSITIVE_INFINITY;
  for (const side of [1, -1])
    for (let off = 0; off <= restsRound; off += STEP / 2) {
      const yaw = from + off * side;
      const reach = reachOn(yaw, wanted);
      if (reach < least - 1e-3) break;
      const cost =
        3 * (1 - reach / wanted) +
        0.5 * (off / TURN.openWithin) ** 2 +
        0.25 * (wrap(yaw - behind) / TURN.openWithin) ** 2;
      if (cost >= fewest) continue;
      fewest = cost;
      best = yaw;
    }
  return best;
}

/** Whether he walks at the lens. */
function comesAt(state: FollowState): boolean {
  const pace = Math.hypot(state.paceX, state.paceZ);
  if (pace < 0.5) return false;
  const yaw = state.yaw * DEG;
  return state.paceX * Math.sin(yaw) + state.paceZ * Math.cos(yaw) > pace * 0.5;
}

/** Whether the lens can go from where it is to a place on that bearing, straight or by the way he came, through nothing. */
function glidesTo(state: FollowState, yaw: number, far: number): boolean {
  const { ideal: eye } = state;
  const x = state.x + Math.sin(yaw * DEG) * far;
  const z = state.z + Math.cos(yaw * DEG) * far;
  return seesPast(near, eye.x, eye.y, eye.z, x, eye.y, z) || wayRound(state, x, z);
}

/** Drops a crumb where he is, every little way. */
function dropCrumb(state: FollowState, x: number, z: number): void {
  const at = state.crumb * 2;
  if (Math.hypot(x - (state.crumbs[at] ?? 0), z - (state.crumbs[at + 1] ?? 0)) < CRUMB_M) return;
  state.crumb = (state.crumb + 1) % CRUMBS;
  state.crumbs[state.crumb * 2] = x;
  state.crumbs[state.crumb * 2 + 1] = z;
}

/** Where he will be in a moment, the way he steps now and at a good pace from the first of them, short of any wall. */
const soon = { x: 0, y: 0, z: 0, far: 0 };

function foresee({ x, y, z, lastX, lastZ, paceX, paceZ }: FollowState, ask: FollowAsk): void {
  const { foresees, foreseesPace } = CAMERA_FOLLOW;
  const stepX = ask.x - lastX;
  const stepZ = ask.z - lastZ;
  const step = Math.hypot(stepX, stepZ);
  soon.x = x;
  soon.z = z;
  soon.far = 0;
  if (ask.seconds <= 0 || step / ask.seconds < 0.2) return;
  const [dx, dz] = [stepX / step, stepZ / step];
  const ahead = Math.max(
    Math.hypot(paceX, paceZ),
    Math.min(foreseesPace, (step / ask.seconds) * 3),
  );
  soon.far = clearReach(near, x, y, z, dx, dz, y, ahead * foresees, 0.12);
  soon.x += dx * soon.far;
  soon.y = y;
  soon.z += dz * soon.far;
}

/** Where the lens goes first when it cannot go straight to where it is wanted. */
const via = { x: 0, z: 0, long: 0 };

/** Tries a spot as a way round: the lens goes there straight, and from it either on to (`x`, `z`) or has him in sight. */
function tryVia(state: FollowState, cx: number, cz: number, x: number, z: number): void {
  const { ideal: eye } = state;
  const long = Math.hypot(cx - eye.x, cz - eye.z) + Math.hypot(cx - x, cz - z);
  if (long >= via.long || long < 1e-3) return;
  /* A thumb's breadth off every corner on the way there. */
  const there = Math.hypot(cx - eye.x, cz - eye.z);
  const dx = (cx - eye.x) / Math.max(there, 1e-3);
  const dz = (cz - eye.z) / Math.max(there, 1e-3);
  if (clearReach(near, eye.x, eye.y, eye.z, dx, dz, eye.y, there, 0.07) < there) return;
  if (!seesPast(near, cx, eye.y, cz, x, eye.y, z)) {
    if (long + 1.5 >= via.long || !seesPast(near, state.x, state.y, state.z, cx, eye.y, cz)) return;
    via.long = long + 1.5;
  } else via.long = long;
  via.x = cx;
  via.z = cz;
}

/** By the way he came through the door, or by any clear spot about him. Fills `via`; false where there is none. */
function wayRound(state: FollowState, x: number, z: number): boolean {
  via.long = Number.POSITIVE_INFINITY;
  for (let i = 0; i < CRUMBS; i += 1)
    tryVia(state, state.crumbs[i * 2] ?? 0, state.crumbs[i * 2 + 1] ?? 0, x, z);
  if (via.long === Number.POSITIVE_INFINITY)
    for (let ring = 0.6; ring < 2; ring += 0.6)
      for (let i = 0; i < WAYS; i += 3) {
        const cx = state.x + Math.sin(i * STEP * DEG) * ring;
        const cz = state.z + Math.cos(i * STEP * DEG) * ring;
        if (!insideAny(near, cx, state.y, cz, CAMERA_FOLLOW.leastSpare))
          tryVia(state, cx, cz, x, z);
      }
  return via.long < Number.POSITIVE_INFINITY;
}

/** The furthest place he has come by that he can still be seen from: its bearing and how far it is. */
const back = { yaw: 0, far: 0 };

/** Fills `back`; false where he has not come from anywhere yet. */
function backAlong(state: FollowState, wanted: number): boolean {
  /* From where he will be in a moment too: the lens is to be there when he turns the corner, not after. */
  const { x, z } = state;
  if (furthestSeen(state, wanted, soon.x, soon.z) && back.far >= TURN.crumbsFrom) return true;
  return furthestSeen(state, wanted, x, z);
}

/** Whether a lens at a spot sees all of him, shoulder to shoulder, with a hand's breadth to spare. */
function clearTo(x: number, y: number, z: number, toX: number, toZ: number): boolean {
  const far = Math.hypot(toX - x, toZ - z);
  if (far < 1e-3) return true;
  const { shoulder, leastSpare } = CAMERA_FOLLOW;
  const dx = (toX - x) / far;
  const dz = (toZ - z) / far;
  if (clearReach(near, x, y, z, dx, dz, y, far, leastSpare) < far) return false;
  return (
    shoulderReach(x, y, z, dx, dz, far, shoulder) >= far &&
    shoulderReach(x, y, z, dx, dz, far, -shoulder) >= far
  );
}

/** How far out along his line to the lens it still sees the point of one shoulder. */
function shoulderReach(
  x: number,
  y: number,
  z: number,
  dx: number,
  dz: number,
  far: number,
  aside: number,
): number {
  const fromX = x + dz * aside;
  const fromZ = z - dx * aside;
  const toX = x + dx * far - fromX;
  const toZ = z + dz * far - fromZ;
  const long = Math.hypot(toX, toZ);
  if (long < 1e-3) return far;
  return (clearReach(near, fromX, y, fromZ, toX / long, toZ / long, y, long, 0) / long) * far;
}

/** The arm on a bearing with nothing across him: the room there is, and both his shoulders in sight. */
function roomOn(state: FollowState, yaw: number, wanted: number): number {
  const reach = reachOn(yaw, wanted);
  const dx = Math.sin(yaw * DEG);
  const dz = Math.cos(yaw * DEG);
  const { x, y, z } = state;
  const { shoulder } = CAMERA_FOLLOW;
  return Math.min(
    shoulderReach(x, y, z, dx, dz, reach, shoulder),
    shoulderReach(x, y, z, dx, dz, reach, -shoulder),
  );
}

/** The furthest crumb from him that he and somebody at (`fromX`, `fromZ`) both see. */
function furthestSeen(state: FollowState, wanted: number, fromX: number, fromZ: number): boolean {
  let furthest = CRUMB_M;
  let found = false;
  const { x, y, z } = state;
  for (let i = 0; i < CRUMBS; i += 1) {
    const at = ((state.crumb - i + CRUMBS) % CRUMBS) * 2;
    const dx = (state.crumbs[at] ?? 0) - x;
    const dz = (state.crumbs[at + 1] ?? 0) - z;
    const far = Math.hypot(dx, dz);
    if (far <= furthest || far > wanted) continue;
    if (!clearTo(x, y, z, x + dx, z + dz) || !clearTo(fromX, y, fromZ, x + dx, z + dz)) continue;
    furthest = far;
    found = true;
    back.yaw = Math.atan2(dx, dz) / DEG;
    back.far = far;
  }
  return found;
}

/** Behind the way he walks, once he has walked it a while, or in line with the doorway he makes for. */
function comeRound(state: FollowState, step: number, wanted: number): void {
  const sure = Math.hypot(state.goingX, state.goingZ) > TURN.settled;
  let behind = Math.atan2(-state.goingX, -state.goingZ) / DEG;
  const door = sure ? doorAhead(state) : null;
  if (door !== null) behind = door;
  const off = Math.abs(wrap(behind - state.yaw));
  if (state.turning) {
    if (!sure) return;
    if (off < TURN.until) {
      state.turning = false;
      state.target = null;
    } else state.target = behind;
    return;
  }
  state.target = null;
  const leaves = door === null ? off > TURN.cone : off > TURN.until * 2;
  if (!sure || !leaves) {
    state.newWay = 0;
    return;
  }
  state.newWay += step;
  const after =
    off > 180 - TURN.towards
      ? state.reach < TURN.asideUnder && roomOn(state, behind, wanted) >= TURN.needs
        ? TURN.facedMetres
        : TURN.towardsMetres
      : door === null
        ? TURN.afterMetres
        : TURN.door.afterMetres;
  if (state.newWay < after) return;
  state.newWay = 0;
  state.turning = true;
  state.target = behind;
}

/**
 * The bearing straight back out of the doorway he makes for, or null where
 * there is none: a doorway is the band over its head, hung in a wall.
 */
function doorAhead(state: FollowState): number | null {
  const long = Math.hypot(state.goingX, state.goingZ);
  const dx = state.goingX / long;
  const dz = state.goingZ / long;
  let nearest: number = TURN.door.within;
  let found: number | null = null;
  for (let i = 0; i < near.length; i += 1) {
    const box = near[i];
    if (box === undefined || box.base < state.y + 0.9 || box.halfDepth > 0.3) continue;
    /* Going along the wall past a door is not making for it. */
    if (Math.abs(dx * box.sin + dz * box.cos) < 0.85) continue;
    const at = enters(box, state.x, state.z, dx, dz);
    if (at === null || at >= nearest) continue;
    /* The wall's own way through, on the side he comes from. */
    const side = dx * box.sin + dz * box.cos >= 0 ? -1 : 1;
    nearest = at;
    found = Math.atan2(box.sin * side, box.cos * side) / DEG;
  }
  return found;
}

/** The reach each way from him now and from where he will be in a moment, whichever is less. */
function measureSoon(state: FollowState, wanted: number, height: number): void {
  measure(state.x, state.y, state.z, height, wanted);
  if (soon.far < 0.05) return;
  const { x, z } = soon;
  now.set(ways);
  measure(x, state.y, z, height, wanted);
  /* The way he goes, he has that much further to go before it is as near as that. */
  for (let i = 0; i < WAYS; i += 1) {
    const way = i * STEP * DEG;
    const nearer = Math.max(0, (x - state.x) * Math.sin(way) + (z - state.z) * Math.cos(way));
    ways[i] = Math.min(now[i] ?? 0, (ways[i] ?? 0) + nearer);
  }
}

/** The bearing with room enough that asks least of the eye: near where it stands, near where it was going. */
function openSide(
  state: FollowState,
  base: number,
  wanted: number,
  needs: number,
  within: number = TURN.openWithin,
): number {
  let best = base;
  let least = Number.POSITIVE_INFINITY;
  /* Behind him, it does not go round to his face for a little more room. */
  const pace = Math.hypot(state.paceX, state.paceZ);
  const ahead = pace < 0.5 || comesAt(state) ? 0 : TURN.inFront / pace;
  for (let off = -within; off <= within; off += STEP / 2) {
    const yaw = state.yaw + off;
    const short = Math.max(0, 1 - reachOn(yaw, wanted) / needs);
    const fromHere = off / TURN.openWithin;
    const fromBase = wrap(yaw - base) / TURN.openWithin;
    const cost =
      3 * short +
      0.5 * fromHere * fromHere +
      0.25 * fromBase * fromBase +
      ahead * Math.max(0, Math.sin(yaw * DEG) * state.paceX + Math.cos(yaw * DEG) * state.paceZ);
    if (cost < least) {
      least = cost;
      best = yaw;
    }
  }
  return best;
}

/** A turn that starts and lands softly and never goes faster than a person can watch. */
function turnTowards(state: FollowState, seconds: number): void {
  const { hurry } = TURN;
  const settle = TURN.settleMs + (hurry.settleMs - TURN.settleMs) * state.hurry;
  const rate = 4.7 / (settle / 1000);
  /* In small steps, so a slow phone and a fast one turn alike. */
  const steps = Math.max(1, Math.ceil(seconds / 0.02));
  const dt = seconds / steps;
  const fastest = TURN.fastest + (hurry.fastest - TURN.fastest) * state.hurry;
  for (let i = 0; i < steps; i += 1) {
    const gap = state.target === null ? 0 : wrap(state.target - state.yaw);
    const speed = state.speed + (rate * rate * gap - 2 * rate * state.speed) * dt;
    state.speed = Math.max(-fastest, Math.min(fastest, speed));
    state.yaw += state.speed * dt;
  }
}

/** How near anybody the lens comes, in metres. */
const TOUCH = CAMERA_FOLLOW.others.touch;

/**
 * Somebody between the lens and him is gone round: the least turn, either
 * way, that has them clear of him, where there is room for it. The lens keeps
 * off them too: it neither stands in anybody nor brushes past a face.
 */
function goRound(state: FollowState, ask: FollowAsk, wanted: number, placed: boolean): void {
  const { least, most, mostStill, stillMs, settleMs, fastest } = CAMERA_FOLLOW.others;
  let turn = 0;
  if (!ask.his) {
    const yaw = state.yaw + ask.extraTurn;
    /* The arm there is room for, not the one it has: come in past somebody, it would swing back into them. */
    const arm = state.trailing ? state.back : roomOn(state, yaw, wanted);
    /* In passing they may cross him; where he stops they may not. */
    const stands = state.still * 1000 > stillMs;
    const furthest = stands ? mostStill : most;
    if (!clearOf(state, yaw, arm)) {
      const enough = stands ? least : Math.min(arm, TURN.needs, wanted) * 0.8;
      /* The way it is already going first, or two people passing would have it dither. */
      const first = state.round < 0 ? -1 : 1;
      for (let off = STEP; off <= furthest && turn === 0; off += STEP)
        for (const side of [first, -first]) {
          if (!clearOf(state, yaw + off * side, arm)) continue;
          if (roomOn(state, yaw + off * side, wanted) < enough) continue;
          turn = off * side;
          break;
        }
    }
  }
  if (placed) {
    state.round = turn;
    state.roundSpeed = 0;
    return;
  }
  /* As soft as any other turn. */
  const rate = 4.7 / (settleMs / 1000);
  const steps = Math.max(1, Math.ceil(ask.seconds / 0.02));
  const dt = ask.seconds / steps;
  for (let i = 0; i < steps; i += 1) {
    const speed =
      state.roundSpeed + (rate * rate * (turn - state.round) - 2 * rate * state.roundSpeed) * dt;
    state.roundSpeed = Math.max(-fastest, Math.min(fastest, speed));
    state.round += state.roundSpeed * dt;
  }
}

/** Everybody and everything thin that may not stand across him this frame, gathered once. */
const between: { x: number; z: number }[] = [];

/** Whether a lens on that bearing has nobody across him. */
function clearOf(state: FollowState, yaw: number, arm: number): boolean {
  const { beside } = CAMERA_FOLLOW.others;
  for (let i = 0; i < between.length; i += 1) {
    const body = between[i];
    if (body === undefined) continue;
    const dx = body.x - state.x;
    const dz = body.z - state.z;
    const far = Math.hypot(dx, dz);
    if (far < beside || far > arm + TOUCH) continue;
    const off = Math.abs(wrap(Math.atan2(dx, dz) / DEG - yaw));
    if (off < Math.asin(Math.min(1, offLine(far, arm) / far)) / DEG) return false;
  }
  return true;
}

/** How far off his line to the lens somebody has to be, that far along it: as wide as the two of them are from the lens, and never touching it. */
function offLine(along: number, arm: number): number {
  const across = CAMERA_FOLLOW.others.clear * (1 - along / (arm + TOUCH)) + 0.12 * along;
  return along > arm - TOUCH ? Math.max(across, TOUCH) : across;
}

/** The lens this near the middle of somebody is in them, in metres. */
const INSIDE = 0.45;

/** With somebody still in the way it comes in past them, to stand on his side of them. */
function inPast(state: FollowState, yaw: number, room: number): number {
  const { beside, half, least } = CAMERA_FOLLOW.others;
  const dx = Math.sin(yaw * DEG);
  const dz = Math.cos(yaw * DEG);
  let reach = room;
  for (const body of between) {
    const along = (body.x - state.x) * dx + (body.z - state.z) * dz;
    const across = Math.abs((body.x - state.x) * dz - (body.z - state.z) * dx);
    if (along < beside || along > reach + TOUCH || across > half) continue;
    if (along - TOUCH >= least) reach = Math.min(reach, along - TOUCH);
    /* No room between them: at least not in their fur. */
    else if (Math.abs(reach - along) < INSIDE) reach = Math.max(along - INSIDE, INSIDE);
  }
  return reach;
}

/** How high the lens may be at a spot for what hangs there: well under it, and higher the further off. */
function underLamps(hung: readonly SolidBox[], x: number, z: number): number {
  const { under, clear } = CAMERA_FOLLOW.lamps;
  let highest = Number.POSITIVE_INFINITY;
  for (let i = 0; i < hung.length; i += 1) {
    const lamp = hung[i];
    if (lamp === undefined) continue;
    const off = Math.hypot(x - lamp.x, z - lamp.z) - Math.max(lamp.halfWidth, lamp.halfDepth);
    highest = Math.min(highest, lamp.base - under + Math.max(0, off - clear));
  }
  return highest;
}

/** One frame. The answer is in `state.eye`, `state.look` and `state.fov`. */
export function stepFollow(state: FollowState, place: LensRoom, ask: FollowAsk): void {
  const placed = ask.placed || state.fresh;
  const chestY = ask.y + CAMERA_FOLLOW.aim;
  if (placed) {
    state.x = ask.x;
    state.y = chestY;
    state.z = ask.z;
    state.lastX = ask.x;
    state.lastZ = ask.z;
    state.goingX = 0;
    state.goingZ = 0;
    state.paceX = 0;
    state.paceZ = 0;
    state.speed = 0;
    state.target = null;
    state.trailing = false;
    state.turning = false;
    state.newWay = 0;
    for (let i = 0; i < CRUMBS; i += 1) {
      state.crumbs[i * 2] = ask.x;
      state.crumbs[i * 2 + 1] = ask.z;
    }
    state.fresh = false;
  } else {
    const ease = 1 - Math.exp((-ask.seconds * 1000) / CAMERA_FOLLOW.followMs);
    state.movedX = (ask.x - state.x) * ease;
    state.movedZ = (ask.z - state.z) * ease;
    state.x += state.movedX;
    state.y += (chestY - state.y) * ease;
    state.z += state.movedZ;
    if (ask.seconds > 0) {
      state.paceX += ((ask.x - state.lastX) / ask.seconds - state.paceX) * ease;
      state.paceZ += ((ask.z - state.lastZ) / ask.seconds - state.paceZ) * ease;
    }
  }
  const wanted = Math.cos(ask.tilt * DEG) * ask.arm;
  near.length = 0;
  gatherFrom(place.boxes, ask.x, ask.z, wanted + 1.5);
  /* Put down beside a door that is on its way open, it is not put behind the leaf. */
  gatherFrom(doorLeaves(), ask.x, ask.z, wanted + 1.5, placed);
  const ceiling = ceilingAt(place.rooms, ask.x, ask.z, place.ceiling) - CAMERA_FOLLOW.underCeiling;
  const height = Math.min(ceiling, state.y + riseAt(wanted, wanted, ask.tilt));

  dropCrumb(state, ask.x, ask.z);
  state.yaw += ask.handTurn;
  if (ask.his) state.speed = 0;
  foresee(state, ask);
  takeOver(state, ask, wanted, height);
  chooseBearing(state, ask, wanted, height);
  state.lastX = ask.x;
  state.lastZ = ask.z;
  if (!placed) turnTowards(state, ask.seconds);
  state.yaw = wrap(state.yaw);

  const walks = Math.hypot(state.paceX, state.paceZ) >= 0.1;
  if (walks && state.still > 0) {
    /* He goes on from the view he had: it does not swing back first. */
    state.yaw = wrap(state.yaw + state.round);
    state.round = 0;
    state.roundSpeed = 0;
  }
  state.still = walks ? 0 : state.still + ask.seconds;
  between.length = 0;
  for (const body of ask.others) between.push(body);
  for (const post of place.posts) between.push(post);
  goRound(state, ask, wanted, placed);
  let yaw = wrap(state.yaw + ask.extraTurn + state.round);
  measureSoon(state, wanted, height);
  if (placed && !ask.his && reachOn(yaw, wanted) < wanted) {
    /* Put down with a wall at his back: it stands behind whichever shoulder has the room. */
    const behind = state.yaw;
    state.yaw = openSide(state, behind, wanted, wanted, TURN.cone);
    if (roomOn(state, state.yaw, wanted) < TURN.asideUnder) {
      state.yaw = behind;
      state.yaw = openSide(state, behind, wanted, wanted, 180);
    }
    state.yaw = wrap(state.yaw);
    yaw = wrap(state.yaw + ask.extraTurn);
  }
  const straight =
    state.trailing && Math.abs(state.round) < 2 ? state.back : roomOn(state, yaw, wanted);
  const room = ask.his ? straight : inPast(state, yaw, straight);
  const short = smooth(1 - room / Math.min(TURN.needs, wanted));
  /* With him coming at it there is no time to lose. */
  state.hurry = short > 0 && comesAt(state) ? 1 : short;
  easeReach(state, room, placed, ask.seconds);

  /* The last word, from where he really is: nothing solid in the line, whatever the easings left. */
  const dx = Math.sin(yaw * DEG);
  const dz = Math.cos(yaw * DEG);
  const spare = CAMERA_FOLLOW.leastSpare;
  let y = Math.min(ceiling, state.y + riseAt(state.reach, wanted, ask.tilt));
  let reach = clearReach(near, state.x, state.y, state.z, dx, dz, y, state.reach, spare);
  let x = state.x + dx * reach;
  let z = state.z + dz * reach;
  y = Math.min(y, underLamps(place.hung, x, z));
  if (!seesPast(near, ask.x, chestY, ask.z, x, y, z)) {
    const flat = Math.hypot(x - ask.x, z - ask.z);
    const ux = flat < 1e-3 ? dx : (x - ask.x) / flat;
    const uz = flat < 1e-3 ? dz : (z - ask.z) / flat;
    reach = clearReach(near, ask.x, chestY, ask.z, ux, uz, y, flat, spare);
    x = ask.x + ux * reach;
    z = ask.z + uz * reach;
  }
  state.reach = Math.min(state.reach, reach);

  state.tight = 1 - Math.min(1, state.reach / Math.max(wanted, 1e-3));
  glide(state, ask, x, y, z, placed);
  if (!ask.his) keepInSight(state, x, z, wanted, ask.tilt, ask.seconds);
  stepOut(state, place.soft);
  state.farthest = wanted;
  state.eye.y -= state.lift;
  follow(state, ask, placed);
  riseOver(state, ask, Math.min(ceiling, underLamps(place.hung, state.eye.x, state.eye.z)), placed);
  lookAt(state, ask, placed);
  state.away = Math.hypot(state.eye.x - ask.x, state.eye.y - chestY, state.eye.z - ask.z);
  /* Held in close it sees as much wider as he needs to leave some of the picture to the room. */
  const needs = CAMERA_SUBJECT.height / (2 * CAMERA_FOLLOW.fills * Math.max(state.away, 0.1));
  state.fov = Math.max(ask.fov, Math.min(ask.widest, (2 * Math.atan(needs)) / DEG));
}

/**
 * The lens goes to its place no faster than an eye can follow. A corner can
 * ask for a metre in one frame; it takes a few, and for those few the corner
 * may cross the line to him. It never goes through anything to do it.
 */
function glide(
  state: FollowState,
  ask: FollowAsk,
  x: number,
  y: number,
  z: number,
  placed: boolean,
): void {
  const { ideal: eye } = state;
  /* It has lost him and finds no way: it is there at once. A cut is better than a wall. */
  const sees = seesPast(near, state.x, state.y, state.z, eye.x, eye.y, eye.z);
  state.blind = placed || sees ? 0 : state.blind + ask.seconds;
  if (state.blind * 1000 > CAMERA_FOLLOW.blindMs) {
    state.blind = 0;
    eye.x = x;
    eye.y = y;
    eye.z = z;
    return;
  }
  const by =
    !placed &&
    !ask.his &&
    !seesPast(near, eye.x, eye.y, eye.z, x, eye.y, z) &&
    wayRound(state, x, z);
  /* Round a corner he has gone: after him by the way he went, and quick. */
  const toX = by ? via.x : x;
  const toZ = by ? via.z : z;
  const fromX = by ? eye.x : eye.x + state.movedX;
  const fromZ = by ? eye.z : eye.z + state.movedZ;
  const far = Math.hypot(toX - fromX, y - eye.y, toZ - fromZ);
  const eased = by ? 1 : 1 - Math.exp((-ask.seconds * 1000) / CAMERA_FOLLOW.glideMs);
  const most = CAMERA_FOLLOW.fastest * ask.seconds;
  const share = placed || ask.his || far < 1e-4 ? 1 : Math.min(eased, most / far);
  const nextX = fromX + (toX - fromX) * share;
  const nextZ = fromZ + (toZ - fromZ) * share;
  const nextY = eye.y + (y - eye.y) * share;
  eye.x = nextX;
  eye.y = nextY;
  eye.z = nextZ;
  if (by || share === 1) return;
  if (!insideAny(near, nextX, nextY, nextZ, CAMERA_FOLLOW.leastSpare)) return;
  /* A corner in the way of the straight line: round it on his side, as far out as he can be seen from. */
  const dx = nextX - state.x;
  const dz = nextZ - state.z;
  const flat = Math.hypot(dx, dz);
  if (flat < 1e-3) return;
  const { leastSpare } = CAMERA_FOLLOW;
  const clear = clearReach(
    near,
    state.x,
    state.y,
    state.z,
    dx / flat,
    dz / flat,
    nextY,
    flat,
    leastSpare,
  );
  const roundX = state.x + (dx / flat) * clear;
  const roundZ = state.z + (dz / flat) * clear;
  /* Not in one bound: it waits where it is, going along with him, till the way round is short. */
  const waits =
    Math.hypot(roundX - fromX, roundZ - fromZ) > most * 2 &&
    !insideAny(near, fromX, nextY, fromZ, leastSpare);
  eye.x = waits ? fromX : roundX;
  eye.z = waits ? fromZ : roundZ;
}

/**
 * The lens itself, last of all: it goes to where the rules would have it, round
 * whatever is between, and never faster against him than `cap` has it.
 * Better he is behind a door frame for a tenth of a second than a jump.
 */
function follow(state: FollowState, ask: FollowAsk, placed: boolean): void {
  const { eye, ideal } = state;
  if (placed || ask.his) {
    eye.x = ideal.x;
    eye.y = ideal.y;
    eye.z = ideal.z;
    state.slide = 0;
    return;
  }
  /* Along with him and straight to it; or, with a corner between, from where it is and round that. */
  let fromX = eye.x + state.movedX;
  let fromZ = eye.z + state.movedZ;
  const lost = !seesPast(near, state.x, state.y, state.z, eye.x, eye.y, eye.z);
  lookAhead(
    state.choice,
    near,
    state,
    soon,
    eye,
    ideal,
    state.looks,
    state.farthest,
    ask.others,
    state.still,
  );
  /* Lost round a corner it goes straight for him, unless it has a place of its own to see him from. */
  const chases = lost && !state.choice.held;
  let toX = chases ? state.x : state.choice.x;
  let toZ = chases ? state.z : state.choice.z;
  /* It turns only so fast: with him going out at the side, it comes round behind him no quicker than it turns. */
  const { holds, round: aside } = CAMERA_FOLLOW.cap;
  const out = (offMiddle(state) - holds * halfWide(state, ask)) / aside;
  if (out > 0 && !lost) {
    const share = Math.min(1, out);
    const [bx, bz] = [-Math.sin(state.looks * DEG), -Math.cos(state.looks * DEG)];
    const long = Math.max(CAMERA_FOLLOW.beside, Math.hypot(toX - state.x, toZ - state.z));
    const room = clearReach(near, state.x, state.y, state.z, bx, bz, eye.y, long, GRAZES);
    if (room > CAMERA_FOLLOW.beside) {
      toX += (state.x + bx * room - toX) * share;
      toZ += (state.z + bz * room - toZ) * share;
    }
  }
  let after = 0;
  let goes = 0;
  if (
    !goesTo(near, eye.x, eye.y, eye.z, fromX, fromZ, GRAZES) ||
    !goesTo(near, fromX, eye.y, fromZ, toX, toZ, GRAZES)
  ) {
    fromX = eye.x;
    fromZ = eye.z;
    goes = Math.hypot(state.movedX, state.movedZ);
    if (!goesTo(near, fromX, eye.y, fromZ, toX, toZ, GRAZES)) {
      const round =
        routeRound(near, state, eye, toX, toZ, GRAZES) ||
        (lost && routeRound(near, state, eye, toX, toZ, SQUEEZES));
      toX = round ? route.x : fromX;
      toZ = round ? route.z : fromZ;
      after = round ? route.long : 0;
    }
  }
  const { calm, hidden, gathers, easesMs } = CAMERA_FOLLOW.cap;
  /* In the open it is in no hurry; it is where a corner has him, or is about to. */
  const most =
    wholeFrom(state, eye.x, eye.y, eye.z, FUR) && wholeFrom(soon, eye.x, eye.y, eye.z, FUR)
      ? calm
      : hidden;
  const far = Math.hypot(toX - fromX, ideal.y - eye.y, toZ - fromZ);
  /* Round a corner it does not slow down at the corner. */
  const whole = far + after;
  const eased =
    (whole * (1 - Math.exp((-ask.seconds * 1000) / easesMs))) / Math.max(ask.seconds, 1e-4);
  const gained = gathers * ask.seconds;
  /* It gathers way and loses it, and never steps from one pace to another. */
  state.slide = Math.min(eased, state.slide + gained, Math.max(most, state.slide - gained));
  const share = far < 1e-4 ? 1 : Math.min(1, (state.slide * ask.seconds + goes) / far);
  eye.x = fromX + (toX - fromX) * share;
  const y = eye.y + (ideal.y - eye.y) * share;
  eye.z = fromZ + (toZ - fromZ) * share;
  keepOff(state);
  /* Nor down onto the top of anything, or up under a shelf. */
  if (!insideAny(near, eye.x, y, eye.z, GRAZES)) eye.y = y;
}

/**
 * Over the heads of those who sit: with one of them between the lens and him,
 * or at its elbow, it stands higher, softly, and comes down as softly.
 */
function riseOver(state: FollowState, ask: FollowAsk, highest: number, placed: boolean): void {
  const { top, half, elbow, point, most, settleMs, fastest } = CAMERA_FOLLOW.over;
  const { eye, x, z } = state;
  const long = Math.hypot(x - eye.x, z - eye.z);
  let lift = 0;
  if (!ask.his && long > 0.3)
    for (const body of ask.others) {
      if (body.resting !== true) continue;
      const [ux, uz] = [(x - eye.x) / long, (z - eye.z) / long];
      const along = (body.x - eye.x) * ux + (body.z - eye.z) * uz;
      const across = Math.abs((body.x - eye.x) * uz - (body.z - eye.z) * ux);
      if (along < -elbow || along > long - 0.4) continue;
      /* The nearer the line to him, the more of it counts: it does not start from one step to the next. */
      const counts = smooth((elbow - across) / (elbow - half));
      const share = Math.max(0, along) / long;
      const over = (top - point * share) / (1 - share);
      lift = Math.max(lift, counts * Math.min(most, over - (eye.y - ask.y)));
    }
  lift = Math.max(0, Math.min(lift, highest - eye.y));
  if (placed) {
    state.lift = lift;
    state.lifts = 0;
  } else {
    const rate = 4.7 / (settleMs / 1000);
    const steps = Math.max(1, Math.ceil(ask.seconds / 0.02));
    const dt = ask.seconds / steps;
    for (let i = 0; i < steps; i += 1) {
      const speed = state.lifts + (rate * rate * (lift - state.lift) - 2 * rate * state.lifts) * dt;
      state.lifts = Math.max(-fastest, Math.min(fastest, speed));
      state.lift = Math.max(0, state.lift + state.lifts * dt);
    }
  }
  if (insideAny(near, eye.x, eye.y + state.lift, eye.z, GRAZES)) state.lift = 0;
  eye.y += state.lift;
}

/** How far off the middle of the picture he is, in degrees across, and how far that goes. */
const offMiddle = ({ eye, x, z, looks }: FollowState): number =>
  Math.abs(wrap(Math.atan2(x - eye.x, z - eye.z) / DEG - looks));
const halfWide = ({ fov }: FollowState, { aspect }: FollowAsk): number =>
  Math.atan(Math.tan((fov * DEG) / 2) * aspect) / DEG;

/** He may run at the lens, but not into it: it gives way to him, straight back or along whatever is behind it. */
function keepOff({ eye, x, z }: FollowState): void {
  const { beside } = CAMERA_FOLLOW;
  const far = Math.hypot(eye.x - x, eye.z - z);
  if (far >= beside || far < 1e-3) return;
  const at = Math.atan2(eye.x - x, eye.z - z);
  for (let off = 0; off <= 90; off += 15)
    for (const side of off === 0 ? [1] : [1, -1]) {
      const way = at + off * side * DEG;
      const [toX, toZ] = [x + Math.sin(way) * beside, z + Math.cos(way) * beside];
      if (!goesTo(near, eye.x, eye.y, eye.z, toX, toZ, GRAZES)) continue;
      eye.x = toX;
      eye.z = toZ;
      return;
    }
}

/** The lens itself comes this near a corner on its way round it, in metres. */
const GRAZES = 0.06;
/** And this near, where two doors stand open against each other and there is no other way. */
const SQUEEZES = 0.02;

/** Whether he is whole from a spot: his chest and the points of both shoulders. */
function wholeFrom(
  { x, y, z }: Pick<FollowState, 'x' | 'y' | 'z'>,
  cx: number,
  cy: number,
  cz: number,
  shoulders: readonly number[],
): boolean {
  const flat = Math.sqrt((cx - x) ** 2 + (cz - z) ** 2);
  if (flat < 1e-3) return true;
  const dx = (cx - x) / flat;
  const dz = (cz - z) / flat;
  for (let i = 0; i < shoulders.length; i += 1) {
    const aside = shoulders[i] ?? 0;
    const fromX = x + dz * aside;
    const fromZ = z - dx * aside;
    /* A shoulder against the wall is not behind it. */
    if (aside !== 0 && !seesPast(near, x, y, z, fromX, y, fromZ)) continue;
    const long = Math.sqrt((cx - fromX) ** 2 + (cz - fromZ) ** 2);
    const ux = (cx - fromX) / long;
    const uz = (cz - fromZ) / long;
    if (clearReach(near, fromX, y, fromZ, ux, uz, cy, long, LINING) < long - 1e-6) return false;
  }
  return true;
}
/** The bones of him, which are never behind anything, and his fur, which is not to be for long. */
const BONES = [0, 0.2, -0.2] as const;
const FUR = [0, 0.32, -0.32] as const;
/** A door's lining stands this proud of its wall, and a little: in metres. */
const LINING = 0.02;

/**
 * He is in the picture, every frame there is. Where the glide would leave the
 * lens behind a corner it slides to the nearest place that sees all of him,
 * straight if it can.
 */
function keepInSight(
  state: FollowState,
  x: number,
  z: number,
  wanted: number,
  tilt: number,
  seconds: number,
): void {
  const { ideal: eye } = state;
  /* Right over his head is no place to see him from either. */
  const over = Math.hypot(eye.x - state.x, eye.z - state.z) < CAMERA_FOLLOW.overhead;
  const bones = !over && wholeFrom(state, eye.x, eye.y, eye.z, BONES);
  if (bones && wholeFrom(state, eye.x, eye.y, eye.z, FUR)) return;
  const [fromX, fromY, fromZ] = [eye.x, eye.y, eye.z];
  const { beside, besideBest, slideFastest } = CAMERA_FOLLOW;
  /* Straight to a place that is not in his fur, if there is one near; then straight to any; then there at once. */
  if (bones) {
    if (!slides(state, x, z, wanted, tilt, besideBest, 1.3, true, FUR)) return;
    const far = Math.hypot(eye.x - fromX, eye.y - fromY, eye.z - fromZ);
    const share = Math.min(1, (slideFastest * seconds) / Math.max(far, 1e-3));
    eye.x = fromX + (eye.x - fromX) * share;
    eye.y = fromY + (eye.y - fromY) * share;
    eye.z = fromZ + (eye.z - fromZ) * share;
    if (!insideAny(near, eye.x, eye.y, eye.z, 0.07) && wholeFrom(state, eye.x, eye.y, eye.z, BONES))
      return;
    eye.x = fromX;
    eye.y = fromY;
    eye.z = fromZ;
    return;
  }
  if (slides(state, x, z, wanted, tilt, beside, 2.6, true, BONES)) return;
  slides(state, x, z, wanted, tilt, beside, 2.6, false, BONES);
}

/** Moves the lens to the nearest spot that sees all of him, at least `least` metres from him and at most `most` from where it is. False where there is none. */
function slides(
  state: FollowState,
  x: number,
  z: number,
  wanted: number,
  tilt: number,
  least: number,
  most: number,
  straight: boolean,
  shoulders: readonly number[],
): boolean {
  const { ideal: eye } = state;
  const [fromX, fromZ] = [eye.x, eye.z];
  for (let ring = 0.06; ring < most; ring *= 1.35) {
    let best = Number.POSITIVE_INFINITY;
    for (let i = 0; i < WAYS; i += 3) {
      const cx = fromX + Math.sin(i * STEP * DEG) * ring;
      const cz = fromZ + Math.cos(i * STEP * DEG) * ring;
      const flat = Math.hypot(cx - state.x, cz - state.z);
      const far = Math.hypot(cx - x, cz - z);
      if (flat < least || flat > wanted || far >= best) continue;
      const cy = state.y + riseAt(flat, wanted, tilt);
      if (insideAny(near, cx, cy, cz, 0.07) || !wholeFrom(state, cx, cy, cz, shoulders)) continue;
      if (straight && !seesPast(near, fromX, eye.y, fromZ, cx, cy, cz)) continue;
      best = far;
      eye.x = cx;
      eye.z = cz;
    }
    if (best < Number.POSITIVE_INFINITY) {
      eye.y = state.y + riseAt(Math.hypot(eye.x - state.x, eye.z - state.z), wanted, tilt);
      return true;
    }
  }
  return false;
}

/** Out of a plant, a chair, whatever low or soft thing the lens has come to stand in: towards him, and over it where he is too near. */
function stepOut({ ideal: eye, x, z }: FollowState, soft: readonly SolidBox[]): void {
  const { clear, step } = CAMERA_FOLLOW.soft;
  /* Out of one it may be in the next: round them all until it is in none. */
  for (let k = 0; k < soft.length * 3; k += 1) {
    const box = soft[k % soft.length];
    if (box === undefined) continue;
    one[0] = box;
    if (!insideAny(one, eye.x, eye.y, eye.z, clear)) continue;
    const flat = Math.hypot(x - eye.x, z - eye.z);
    let went = 0;
    while (flat - went > CAMERA_FOLLOW.beside && insideAny(one, eye.x, eye.y, eye.z, clear)) {
      eye.x += ((x - eye.x) / (flat - went)) * step;
      eye.z += ((z - eye.z) / (flat - went)) * step;
      went += step;
    }
    if (insideAny(one, eye.x, eye.y, eye.z, clear)) eye.y = box.top + clear + 0.01;
  }
}
const one: SolidBox[] = [];

/** In quickly but eased; out only once there has been room for a while, and slowly. */
function easeReach(state: FollowState, room: number, placed: boolean, seconds: number): void {
  if (placed || state.trailing) {
    state.reach = room;
    state.clearFor = 0;
    return;
  }
  if (room < state.reach) {
    state.clearFor = 0;
    state.reach += (room - state.reach) * (1 - Math.exp((-seconds * 1000) / CAMERA_FOLLOW.inMs));
    return;
  }
  state.clearFor += seconds;
  const { outAfterMs, outMs, outTight } = CAMERA_FOLLOW;
  /* He comes at it: it goes back as he comes. */
  const over = comesAt(state) ? 1 : Math.max(0, 1 - state.reach / TURN.needs);
  if (state.clearFor * 1000 < outAfterMs + (outTight.afterMs - outAfterMs) * over) return;
  const ms = outMs + (outTight.outMs - outMs) * over;
  state.reach += (room - state.reach) * (1 - Math.exp((-seconds * 1000) / ms));
}

/** His chest; past him, into the room, where the lens looks down on him. */
function lookAt(state: FollowState, ask: FollowAsk, placed: boolean): void {
  const { tilt, leans, seconds, his } = ask;
  const { eye, look } = state;
  /* From where the lens really is, on its way or there. */
  let dx = state.x - eye.x;
  let dz = state.z - eye.z;
  const flat = Math.hypot(dx, dz);
  const steep = Math.max(tilt, CAMERA_FOLLOW.steepest);
  const past = Math.max(0, (eye.y - state.y) / Math.tan(steep * DEG) - flat);
  if (flat < 0.05) {
    dx = -Math.sin(state.yaw * DEG);
    dz = -Math.cos(state.yaw * DEG);
  } else {
    dx /= flat;
    dz /= flat;
  }
  /* Close to, on a wide window, he stands a little left of the middle: the buttons are on the right. */
  const aside = Math.tan(leans * DEG) * (flat + past) * state.tight;
  /* He runs with his head out in front of him. */
  const { leads } = CAMERA_FOLLOW;
  look.x = state.x + state.paceX * leads + dx * past - dz * aside;
  /* Close to, a wide window is not as tall as he is: it looks at the middle of him. */
  look.y = state.y - CAMERA_FOLLOW.aimsLower * state.tight;
  look.z = state.z + state.paceZ * leads + dz * past + dx * aside;
  /* It turns no faster than anybody can watch, but for keeping him off the edge. */
  const wide = Math.atan2(look.x - eye.x, look.z - eye.z) / DEG;
  const off = wrap(wide - state.looks);
  const { turns, turnsLate, turnsLost, lost, turnGathers, leaves, easesMs } = CAMERA_FOLLOW.cap;
  const eased =
    (Math.abs(off) * (1 - Math.exp((-seconds * 1000) / easesMs))) / Math.max(seconds, 1e-4);
  const gained = turnGathers * seconds;
  /* Faster only while he goes out of the picture, or is out of it. */
  const side = offMiddle(state) / halfWide(state, ask);
  const late = side > 1 || (side > leaves && side > state.side);
  /* Wholly out of it there is nothing to watch, and only the way back to him counts. */
  const ceiling = side > lost ? turnsLost : late ? turnsLate : turns;
  state.side = side;
  const same = Math.sign(off) === Math.sign(state.sweep) ? Math.abs(state.sweep) : 0;
  const speed = Math.min(eased, same + gained, Math.max(ceiling, same - gained));
  state.sweep = Math.sign(off) * speed;
  const most = speed * seconds;
  if (placed || his) {
    state.looks = wide;
    state.sweep = 0;
    return;
  }
  state.looks = wrap(state.looks + Math.sign(off) * most);
  const long = Math.hypot(look.x - eye.x, look.z - eye.z);
  look.x = eye.x + Math.sin(state.looks * DEG) * long;
  look.z = eye.z + Math.cos(state.looks * DEG) * long;
}
