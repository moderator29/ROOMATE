/**
 * What the cooking scene keeps between frames, on refs and never in React:
 * the run it is drawing, and how long since each kind of moment.
 */

import type { CookEvent, CookState, GameRun } from '@roomate/sim';
import type { GameHandle } from '../kit/index.ts';

export type CookHandle = GameHandle<CookState, CookEvent>;

export interface CookFrame {
  /** The run this frame is for: a new run starts a new frame. */
  readonly run: GameRun<CookState, CookEvent>;
  readonly state: CookState;
  readonly running: boolean;
  /** How high the worktop is here, metres. */
  readonly top: number;
  /** Seconds since the gas was lit: he hops up onto the stool. */
  sinceStart: number;
  /** Seconds since each kind of moment. */
  sinceCut: number;
  sinceEven: number;
  sincePaw: number;
  sinceOver: number;
  sinceBurnt: number;
  sinceGas: number;
  sincePlated: number;
  /** Seconds since each piece went over the side, by its place in the pan's list. */
  over: Map<number, number>;
}

export function newCookFrame(handle: CookHandle, top: number): CookFrame {
  const { run } = handle;
  return {
    run,
    get state() {
      return run.state;
    },
    get running() {
      return handle.playing;
    },
    top,
    sinceStart: 0,
    sinceCut: 99,
    sinceEven: 99,
    sincePaw: 99,
    sinceOver: 99,
    sinceBurnt: 99,
    sinceGas: 99,
    sincePlated: 0,
    over: new Map(),
  };
}

/** For a thing that only reads the frame. */
export type FrameRef = { readonly current: CookFrame };

/** The pan going up off the gas, tipping at the plate and being set down again: how far from where it sits. */
export function panTip(now: CookFrame): { x: number; y: number; z: number; turn: number } {
  const t = now.state.phase === 'plate' && now.state.heated ? now.sincePlated : 0;
  const up = t <= 0 || t > 1.5 ? 0 : Math.sin((Math.PI * t) / 1.5);
  return { x: -up * 0.06, y: up * 0.11, z: up * 0.1, turn: up * 0.42 };
}
