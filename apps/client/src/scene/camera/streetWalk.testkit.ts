/**
 * A run down Market Row as the rig films it (`CameraRig`, out of doors), with
 * no drawing: the same heading, eases and walls, one frame at a time. How
 * much of him is covered is measured here on its own, by lines from the lens
 * to points all over him, and shares nothing with the rule it judges.
 */

import { Vector3 } from 'three';
import { CAMERA, CAMERA_FEEL, CAMERA_STREET, MOVEMENT } from '@roomate/content';
import { clearCameraFraction, outFromWall } from '@roomate/world';
import { cameraOffset, easeTo, followTo, turnTowards } from '../cameraFraming.ts';
import { STREET_REST, streetFramingAt } from '../cameraLadder.ts';
import {
  MARKET_ROW_CAMERA_BLOCKERS,
  MARKET_ROW_LAYOUT,
  MARKET_ROW_WAYS,
} from '../../world/marketRow.ts';
import { marketRowStanding, parkedBoxes } from '../../world/marketRowStanding.ts';
import { parkedVehiclesOf } from '../../world/transit/parked.ts';
import { seesPast, type SolidBox } from './clearance.ts';
import { arriveHeading, stepHeading } from './streetHeading.ts';
import { holdLens, newLeash } from './streetLeash.ts';
import { newAside, offPosts, outOfWalls, stepAside } from './streetThings.ts';

export const STREET_THINGS: readonly SolidBox[] = [
  ...marketRowStanding(),
  ...parkedBoxes(parkedVehiclesOf(MARKET_ROW_LAYOUT)),
];

export interface StreetFrame {
  readonly x: number;
  readonly z: number;
  readonly eye: Vector3;
  /** The bearing it looks from, in degrees. */
  readonly yaw: number;
  /** How much of him is behind something, 0 to 1. */
  readonly covered: number;
  /** His height as a share of the picture's. */
  readonly tall: number;
  /** The lens is inside a thing, or a wall. */
  readonly inside: boolean;
  readonly walled: boolean;
  /** How far the lens is from the nearest post, sign or trunk at its height, in metres, up to one. */
  readonly gap: number;
}

const FRAME_S = 1 / 60;
/** The pavement he stands on. */
const FLOOR = 0.14;
const TALL = 1.33;
const DEG = Math.PI / 180;

function coveredBy(near: readonly SolidBox[], x: number, z: number, eye: Vector3): number {
  const far = Math.hypot(eye.x - x, eye.z - z);
  const [sx, sz] = [(eye.z - z) / far, -(eye.x - x) / far];
  let hidden = 0;
  let all = 0;
  for (let i = 0; i < 7; i += 1) {
    for (let k = 0; k < 9; k += 1) {
      const aside = ((i - 3) / 3) * 0.27;
      const y = FLOOR + 0.06 + (k / 8) * (TALL - 0.1);
      all += 1;
      if (!seesPast(near, x + sx * aside, y, z + sz * aside, eye.x, eye.y, eye.z)) hidden += 1;
    }
  }
  return hidden / all;
}

/** Awnings are left out: a lens may be near a cloth over the pavement, and a post it passes is a flash of dark. */
function gapTo(near: readonly SolidBox[], eye: Vector3): number {
  let gap = 1;
  for (const b of near) {
    if (b.halfWidth > 1 || eye.y > b.top || eye.y < b.base) continue;
    const [x, z] = [eye.x - b.x, eye.z - b.z];
    gap = Math.min(
      gap,
      Math.max(
        Math.abs(x * b.cos - z * b.sin) - b.halfWidth,
        Math.abs(x * b.sin + z * b.cos) - b.halfDepth,
      ),
    );
  }
  return gap;
}

/** Runs him along a line of points and films it; `aside` is whether the street rule is on, and he stands `standsS` seconds at the end. */
export function filmStreet(
  way: readonly (readonly [number, number])[],
  aspect: number,
  aside: boolean,
  every = 3,
  standsS = 0,
  /** The way he faces when he is put down, in degrees, and how long he stands there first, in seconds. */
  { facing: faces, waitS = 1 / 3 }: { readonly facing?: number; readonly waitS?: number } = {},
): readonly StreetFrame[] {
  const frames: StreetFrame[] = [];
  const [first, second] = way;
  if (first === undefined || second === undefined) return frames;
  let [x, z] = first;
  const blockers = MARKET_ROW_CAMERA_BLOCKERS;
  let facing = faces ?? Math.atan2(second[0] - x, second[1] - z) / DEG;
  const heading = arriveHeading(MARKET_ROW_WAYS, blockers, x, z, facing);
  const turn = { at: facing + 180, speed: 0 };
  const square = { at: heading.kind === 'square' ? 1 : 0, speed: 0 };
  const lead = { at: 0, speed: 0 };
  const state = newAside();
  const leash = newLeash();
  const look = new Vector3();
  const eye = new Vector3();
  let clear = 1;
  let leg = 1;
  let count = 0;
  const ease = 1 - Math.exp((-FRAME_S * 1000) / CAMERA.smoothingMs);
  let after = standsS / FRAME_S;
  for (let rest = 0; leg < way.length || after > 0;) {
    const placed = count < 2;
    /* He stands for a third of a second first, as he does when he is put down. */
    if (rest < waitS / FRAME_S) rest += 1;
    else if (leg >= way.length) after -= 1;
    else {
      const to = way[leg] ?? first;
      const left = Math.hypot(to[0] - x, to[1] - z);
      const step = MOVEMENT.runSpeed * FRAME_S;
      if (left <= step) {
        [x, z] = to;
        leg += 1;
      } else {
        x += ((to[0] - x) / left) * step;
        z += ((to[1] - z) / left) * step;
        facing = Math.atan2(to[0] - x, to[1] - z) / DEG;
      }
    }
    stepHeading(heading, MARKET_ROW_WAYS, blockers, x, z, false);
    const from = turn.at;
    turnTowards(turn, heading.heading + 180, CAMERA_STREET.settleMs, FRAME_S);
    const most = CAMERA_STREET.fastest * FRAME_S;
    if (Math.abs(turn.at - from) > most) {
      turn.at = from + Math.sign(turn.at - from) * most;
      turn.speed = Math.sign(turn.speed) * Math.min(Math.abs(turn.speed), CAMERA_STREET.fastest);
    }
    easeTo(square, heading.kind === 'square' ? 1 : 0, CAMERA_STREET.settleMs, FRAME_S);
    const framing = streetFramingAt(STREET_REST, aspect, square.at);
    const right = (turn.at + 90) * DEG;
    const across = heading.goingX * Math.sin(right) + heading.goingZ * Math.cos(right);
    easeTo(lead, across * CAMERA_STREET.lead, CAMERA_STREET.settleMs, FRAME_S);
    const bearing = turn.at * DEG;
    const side = framing.sideShift + lead.at;
    const wanted = new Vector3(
      x + Math.cos(bearing) * side,
      FLOOR + CAMERA_STREET.watched + framing.aimLift,
      z - Math.sin(bearing) * side,
    );
    if (placed) look.copy(wanted);
    else
      followTo(
        look,
        wanted,
        Math.sin(bearing),
        Math.cos(bearing),
        CAMERA_STREET.slack,
        Math.min(CAMERA_STREET.slack, CAMERA_FEEL.deadzoneDepth),
        ease,
      );
    const offset = cameraOffset(framing.distance, framing.pitch, turn.at);
    if (aside) {
      const halfTall = Math.tan((framing.fov * DEG) / 2);
      stepAside(state, STREET_THINGS, blockers, {
        x,
        y: FLOOR,
        z,
        offsetX: offset.x,
        offsetY: offset.y,
        offsetZ: offset.z,
        lookX: look.x,
        lookY: look.y,
        lookZ: look.z,
        eyeX: eye.x,
        eyeZ: eye.z,
        halfWide: halfTall * aspect,
        halfTall,
        his: false,
        seconds: FRAME_S,
        placed,
      });
      offset.set(state.offset.x, state.offset.y, state.offset.z);
    } else offset.copy(outFromWall(blockers, look, offset));
    if (!aside) {
      const open = clearCameraFraction(blockers, look, offset);
      const ms = open < clear ? CAMERA_FEEL.wallPullInMs : CAMERA_FEEL.wallEaseOutMs;
      clear += (open - clear) * (1 - Math.exp((-FRAME_S * 1000) / ms));
      offset.multiplyScalar(clear);
    }
    const desired = look.clone().add(offset);
    if (placed) eye.copy(desired);
    else eye.lerp(desired, ease);
    if (aside) {
      offPosts(state, eye);
      outOfWalls(blockers, x, look.y, z, eye);
      holdLens(leash, eye, x, z, FRAME_S, placed);
    } else {
      const held = eye.clone().sub(look);
      const now = clearCameraFraction(blockers, look, held);
      if (now < 1) eye.copy(look).addScaledVector(held, now);
    }
    count += 1;
    if (count % every !== 0) continue;
    const near = STREET_THINGS.filter((box) => Math.hypot(box.x - x, box.z - z) < 12);
    const away = eye.distanceTo(new Vector3(x, FLOOR + TALL / 2, z));
    frames.push({
      x,
      z,
      eye: eye.clone(),
      yaw: Math.atan2(eye.x - look.x, eye.z - look.z) / DEG,
      covered: coveredBy(near, x, z, eye),
      tall: TALL / (2 * away * Math.tan((framing.fov * DEG) / 2)),
      inside: near.some(
        (b) =>
          eye.y < b.top &&
          eye.y > b.base &&
          Math.abs((eye.x - b.x) * b.cos - (eye.z - b.z) * b.sin) < b.halfWidth &&
          Math.abs((eye.x - b.x) * b.sin + (eye.z - b.z) * b.cos) < b.halfDepth,
      ),
      gap: gapTo(near, eye),
      walled: blockers.some(
        (b) =>
          eye.y < b.top &&
          eye.y > (b.base ?? 0) &&
          eye.x > b.minX &&
          eye.x < b.maxX &&
          eye.z > b.minZ &&
          eye.z < b.maxZ,
      ),
    });
  }
  return frames;
}
