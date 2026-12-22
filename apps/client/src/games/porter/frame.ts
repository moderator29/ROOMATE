/**
 * What the porter's drawing shares between frames, on refs and never in
 * React: the run, what is lying on the floor, and how long since each moment.
 */

import type { PorterEvent, PorterState } from '@roomate/sim';
import { STOOL } from './carry.ts';
import type { GameHandle } from '../kit/index.ts';
import { PORTER, type PorterLoad } from '@roomate/content';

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

export type PorterHandle = GameHandle<PorterState, PorterEvent>;

export interface PorterFrame {
  readonly state: PorterState;
  /** The run all of this belongs to: another one starts with a clean floor. */
  readonly run: PorterHandle['run'];
  loose: Loose[];
  crumbs: Crumb[];
  /** The tower's bounce from the last catch, and how long since each kind of moment. */
  bounce: number;
  /** How far his crown is below where it is when he stands straight: the load goes with it. */
  crown: number;
  /** Which side of the van the flatmate is on: one for the left. */
  throwSide: number;
  sinceCatch: number;
  sinceMiss: number;
  sinceTopple: number;
  sinceThrow: number;
}

export function newFrame(handle: PorterHandle): PorterFrame {
  const { run } = handle;
  return {
    get state() {
      return run.state;
    },
    run,
    loose: [],
    crumbs: [],
    bounce: 0,
    crown: 0,
    throwSide: 1,
    sinceCatch: 99,
    sinceMiss: 99,
    sinceTopple: 99,
    sinceThrow: 99,
  };
}

/**
 * Where something in the tower is drawn, for where the rules hold it: they
 * keep the lot at a height of their own, and he is as tall as he is.
 */
export function carriedY(now: PorterFrame, y: number): number {
  return y - PORTER.trayHeight + STOOL.sits + now.crown;
}
