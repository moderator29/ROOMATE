/**
 * Seeing through his eyes (`CAMERA_EYES`).
 *
 * The lens stands where his head is and looks where the player turns it. It
 * lies over whatever the rig worked out this frame, so going in and coming
 * out is one move and nothing else about the camera knows. While it has the
 * view he is not drawn (`nearFade.ts` asks `eyes.within`).
 *
 * A ride, a film or a story shot keeps its own lens: then he is outside.
 */

import { create } from 'zustand';
import { CAMERA_EYES } from '@roomate/content';

interface EyesState {
  /** Whether the player has asked to see through his eyes. Kept from place to place, not from day to day. */
  readonly on: boolean;
  readonly toggle: () => void;
  readonly leave: () => void;
}

export const useEyes = create<EyesState>((set) => ({
  on: false,
  toggle: () => {
    set((state) => ({ on: !state.on }));
  },
  leave: () => {
    set({ on: false });
  },
}));

/** How far into his eyes the picture is this frame, 0 to 1. Written by the lens. */
export const eyes = { share: 0 };

/** Whether the lens is far enough into him that he is not drawn. */
export function insideHisEyes(): boolean {
  return eyes.share >= CAMERA_EYES.hiddenPast;
}

const RAD = Math.PI / 180;

/** The short way round from one bearing to another, in degrees. */
function shortWay(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

const approach = (ms: number, seconds: number): number => 1 - Math.exp((-seconds * 1000) / ms);

/** The view up and down, in degrees, that gives `CAMERA_EYES.across` on this screen. */
export function eyeFov(aspect: number): number {
  const { across, tall } = CAMERA_EYES;
  const wanted = (2 * Math.atan(Math.tan((across * RAD) / 2) / aspect)) / RAD;
  return Math.min(tall.max, Math.max(tall.min, wanted));
}

export interface EyeAsk {
  readonly on: boolean;
  readonly x: number;
  readonly z: number;
  /** His head joint, in world metres. */
  readonly head: number;
  /** Which way he faces, in radians, 0 toward +Z. */
  readonly facing: number;
  readonly walking: boolean;
  /** All the player has turned the view by hand so far, in degrees, and his tilt now. */
  readonly turned: number;
  readonly tilted: number;
  /** Whether his hand is on the view, or was a moment ago. */
  readonly steering: boolean;
  /** He was put down here this frame: nothing eases in from the last place. */
  readonly placed: boolean;
  readonly still: boolean;
  readonly seconds: number;
}

export class EyeLens {
  /** Where he looks: the compass bearing and degrees below level. */
  heading = 0;
  down = 0;
  x = 0;
  y = 0;
  z = 0;
  /** How far in, 0 to 1, eased. */
  share = 0;
  #turned = 0;
  #tilted = 0;
  #walked = 0;
  #linear = 0;

  step(ask: EyeAsk): void {
    const E = CAMERA_EYES;
    if (this.#linear === 0) {
      if (!ask.on) {
        this.share = 0;
        eyes.share = 0;
        return;
      }
      this.#place(ask);
      this.heading = ask.facing / RAD;
      this.down = E.restDown;
      this.#turned = ask.turned;
      this.#tilted = ask.tilted;
      this.#walked = 0;
    } else if (ask.placed || Math.hypot(ask.x - this.x, ask.z - this.z) > E.putDownM) {
      this.#place(ask);
      this.heading = ask.facing / RAD;
      this.down = E.restDown;
    }
    const most = ask.still ? 1 : (ask.seconds * 1000) / E.blendMs;
    this.#linear = Math.min(1, Math.max(0, this.#linear + (ask.on ? most : -most)));
    this.share = this.#linear * this.#linear * (3 - 2 * this.#linear);
    eyes.share = this.share;

    /* His hand turns the head, by the very degrees it turns the camera anywhere else. */
    this.heading += ask.turned - this.#turned;
    this.#turned = ask.turned;
    if (ask.steering)
      this.down = Math.min(
        E.down,
        Math.max(-E.up, this.down + (ask.tilted - this.#tilted) * E.tiltScale),
      );
    this.#tilted = ask.tilted;

    /* Walking on with no hand on it, he looks where he goes. */
    this.#walked = ask.walking && !ask.steering ? this.#walked + ask.seconds * 1000 : 0;
    if (this.#walked > E.turnsAfterMs) {
      const off = shortWay(this.heading, ask.facing / RAD);
      const ease = approach(E.turnMs, ask.seconds);
      if (Math.abs(off) < E.turnsWithin) this.heading += off * ease;
      this.down += (E.restDown - this.down) * ease;
    }

    const follow = approach(E.followMs, ask.seconds);
    this.x += (ask.x - this.x) * follow;
    this.z += (ask.z - this.z) * follow;
    this.y += (ask.head + E.overHeadM - this.y) * approach(E.riseMs, ask.seconds);
  }

  #place(ask: EyeAsk): void {
    this.x = ask.x;
    this.y = ask.head + CAMERA_EYES.overHeadM;
    this.z = ask.z;
  }

  /** A point ahead of his eyes, for the camera to look at. */
  ahead(into: { set: (x: number, y: number, z: number) => unknown }): void {
    const flat = Math.cos(this.down * RAD);
    into.set(
      this.x + Math.sin(this.heading * RAD) * flat,
      this.y - Math.sin(this.down * RAD),
      this.z + Math.cos(this.heading * RAD) * flat,
    );
  }
}
