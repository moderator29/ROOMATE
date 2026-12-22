/**
 * What the game's drawing shares between frames, on refs and never in React:
 * the run itself, where the thumb is, and what is lying on the floor.
 */

import { createPorter, type PorterEvent, type PorterState } from '@roomate/sim';
import { PORTER, type PorterLoad } from '@roomate/content';

/** The board as it is drawn: on his ears, a little under where the rules hold it, a rope and a grip hung from each end,
 * as far down as a raccoon's arms go up. */
export const BOARD = { sits: PORTER.trayHeight - 0.14, gripOut: 0.34, gripDown: 0.33 } as const;

/** A thing nobody caught, on its way to the floor or on it. */
export interface Loose {
  readonly load: PorterLoad;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  turn: number;
  spin: number;
  /** Seconds since it left the tower; it shrinks away at the end. */
  age: number;
  burst: boolean;
}

/** One apple, one loaf, one yolk. */
export interface Crumb {
  readonly load: Exclude<PorterLoad, 'duck'>;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  turn: number;
  age: number;
}

export interface PorterFrame {
  state: PorterState;
  /** Where the thumb is, minus one to one. */
  thumb: number;
  /** An arrow key held: minus one, none or one. */
  key: number;
  running: boolean;
  /** Every reading the rules took, for the server to play again. */
  inputs: number[];
  loose: Loose[];
  crumbs: Crumb[];
  /** The tower's bounce from the last catch, and how long since each kind of moment. */
  bounce: number;
  /** Which side of the van the flatmate is on: one for the left. */
  throwSide: number;
  sinceCatch: number;
  sinceMiss: number;
  sinceTopple: number;
  sinceThrow: number;
}

export function newFrame(seed: number): PorterFrame {
  return {
    state: createPorter(seed),
    thumb: 0,
    key: 0,
    running: false,
    inputs: [],
    loose: [],
    crumbs: [],
    bounce: 0,
    throwSide: 1,
    sinceCatch: 99,
    sinceMiss: 99,
    sinceTopple: 99,
    sinceThrow: 99,
  };
}

export type PorterMoment = PorterEvent;
