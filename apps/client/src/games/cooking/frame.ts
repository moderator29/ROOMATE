/**
 * What the cooking scene shares between frames, on refs and never in React:
 * the run itself, the thumb, and how long since each kind of moment.
 */

import { createCooking, boardFor, type CookState } from '@roomate/sim';
import type { RecipeDef } from '@roomate/content';

export interface CookFrame {
  state: CookState;
  /** How high the worktop is here, metres. */
  readonly top: number;
  /** Seconds since the start: he hops up onto the stool. */
  sinceStart: number;
  /** The thumb, each way, minus one to one. */
  thumb: { x: number; y: number };
  /** A cut or "Plate it" asked for since the last tick. */
  tap: boolean;
  plate: boolean;
  running: boolean;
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

export function newCookFrame(
  def: RecipeDef,
  heated: boolean,
  top: number,
  seed: number,
): CookFrame {
  return {
    state: createCooking({ board: boardFor(def), heated }, seed),
    top,
    sinceStart: 0,
    thumb: { x: 0, y: 0 },
    tap: false,
    plate: false,
    running: false,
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

export const ease = (from: number, to: number, rate: number, delta: number): number =>
  from + (to - from) * (1 - Math.exp(-rate * delta));

/** The pan going up off the gas, tipping at the plate and being set down again: how far from where it sits. */
export function panTip(now: CookFrame): { x: number; y: number; z: number; turn: number } {
  const t = now.state.phase === 'plate' && now.state.heated ? now.sincePlated : 0;
  const up = t <= 0 || t > 1.5 ? 0 : Math.sin((Math.PI * t) / 1.5);
  return { x: -up * 0.06, y: up * 0.11, z: up * 0.1, turn: up * 0.42 };
}
