/**
 * The follow camera as the rig drives it indoors: the kind of place he is in,
 * the player's own zoom and drag, and whoever is talking, handed to
 * `followLens.ts` once a frame.
 */

import { CAMERA_FOLLOW, type FollowKind } from '@roomate/content';
import { followFrame } from '../cameraFraming.ts';
import { seesPast } from './clearance.ts';
import { bearingBehind, putDown } from './arriveBehind.ts';
import { newFollow, stepFollow, type FollowAsk, type FollowState } from './followLens.ts';
import { followKind, type LensRoom } from './lensRoom.ts';
import type { Orbit } from '../../input/orbitGesture.ts';

export interface IndoorAsk {
  readonly room: LensRoom;
  /** Which place this is: a new one is a new view, however near he is put down in it. */
  readonly place: string;
  readonly x: number;
  readonly z: number;
  /** The way he faces, in radians, and whether he walks. */
  readonly facing: number;
  readonly walking: boolean;
  readonly aspect: number;
  /** The place on the zoom ladder: 0 right in, `rest` at rest, `end` right out. */
  readonly zoom: number;
  readonly rest: number;
  readonly end: number;
  /** The arm as a share of its own: a little less while he uses something, a little more for a talker. */
  readonly armShare: number;
  /** A turn on top, in degrees, that is not kept: towards a talker. */
  readonly extraTurn: number;
  readonly others: FollowAsk['others'];
  /** The player's hand on the view. Its turn is taken in here and set back to none. */
  readonly orbit: Orbit;
  readonly seconds: number;
  /** Whether the player can see the place yet. Until then the lens stands behind him however he is put. */
  readonly seen: boolean;
  /** The share of the picture he is to take instead of the place's own, for measuring. */
  readonly share?: number | undefined;
}

export class IndoorRig {
  readonly lens: FollowState = newFollow();
  kind: FollowKind = 'room';
  /** The arm it would have in the open, in metres. */
  arm = 0;
  tilt = 0;
  #fov = 0;
  #last: { x: number; z: number } | null = null;
  #place: string | null = null;
  #shown = false;
  /** The view is the player's: he turned it, and has not walked long enough since. */
  #his = false;
  #hisWalked = 0;
  readonly #ask: FollowAsk = {
    x: 0,
    y: 0,
    z: 0,
    arm: 1,
    tilt: 0,
    fov: 60,
    widest: 60,
    aspect: 1,
    leans: 0,
    handTurn: 0,
    his: false,
    extraTurn: 0,
    others: [],
    seconds: 0,
    placed: true,
  };

  get his(): boolean {
    return this.#his;
  }

  /** Forget where he was: the next frame stands behind him afresh. */
  reset(): void {
    this.#last = null;
  }

  /** Whether nothing solid stands between him and a spot, at the height of a chest. */
  hasInSight(
    room: LensRoom,
    x: number,
    z: number,
    to: { readonly x: number; readonly z: number },
  ): boolean {
    const chest = CAMERA_FOLLOW.aim;
    return seesPast(room.boxes, x, chest, z, to.x, chest, to.z);
  }

  step(now: IndoorAsk): FollowState {
    const { x, z, orbit, seconds } = now;
    if (now.place !== this.#place || putDown(this.#last, x, z)) {
      this.#place = now.place;
      this.#shown = false;
      this.#his = false;
      orbit.yaw = 0;
      orbit.tilt = 0;
    }
    const placed = !this.#shown;
    this.#shown ||= now.seen;
    if (this.#last === null) this.#last = { x, z };
    else {
      this.#last.x = x;
      this.#last.z = z;
    }
    if (placed) this.lens.yaw = bearingBehind(now.facing);

    this.#hand(now);
    this.#frame(now, placed);

    const ask = this.#ask;
    ask.x = x;
    ask.z = z;
    ask.handTurn = orbit.yaw;
    orbit.yaw = 0;
    ask.his = this.#his;
    ask.extraTurn = now.extraTurn;
    ask.others = now.others;
    ask.seconds = seconds;
    ask.placed = placed;
    ask.aspect = now.aspect;
    stepFollow(this.lens, now.room, ask);
    return this.lens;
  }

  /** Whose the view is. His from the first touch until he has walked a while without one. */
  #hand({ orbit, walking, seconds }: IndoorAsk): void {
    if (orbit.held === true || orbit.yaw !== 0) {
      this.#his = true;
      this.#hisWalked = 0;
    } else if (this.#his && walking) {
      this.#hisWalked += seconds * 1000;
      if (this.#hisWalked > CAMERA_FOLLOW.hisForMs) this.#his = false;
    }
    if (!this.#his && walking) orbit.tilt *= Math.exp((-seconds * 1000) / CAMERA_FOLLOW.profileMs);
  }

  /** The arm, the tilt and the lens this kind of place has, on their way from the last one's. */
  #frame(now: IndoorAsk, placed: boolean): void {
    this.kind = followKind(now.room.rooms, now.x, now.z);
    const wanted = followFrame(this.kind, now.aspect, now.share);
    const ease = placed ? 1 : 1 - Math.exp((-now.seconds * 1000) / CAMERA_FOLLOW.profileMs);
    this.arm += (wanted.arm - this.arm) * ease;
    this.tilt += (wanted.tilt - this.tilt) * ease;
    this.#fov += (wanted.fov - this.#fov) * ease;
    const { lowest, highest } = CAMERA_FOLLOW;
    this.#ask.arm = this.arm * zoomShare(now.zoom, now.rest, now.end) * now.armShare;
    this.#ask.tilt = Math.min(highest, Math.max(lowest, this.tilt + now.orbit.tilt));
    this.#ask.fov = this.#fov;
    this.#ask.widest = wanted.widest;
    this.#ask.leans = wanted.leans;
  }
}

/** How long the arm is for a place on the ladder, as a share of its own length. */
export function zoomShare(at: number, rest: number, end: number): number {
  const { near, far } = CAMERA_FOLLOW.zoom;
  if (at <= rest) return near + (1 - near) * Math.max(0, at / Math.max(rest, 1e-6));
  return 1 + (far - 1) * Math.min(1, (at - rest) / Math.max(end - rest, 1e-6));
}
