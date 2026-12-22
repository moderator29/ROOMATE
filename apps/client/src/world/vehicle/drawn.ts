/**
 * One vehicle as the fleet draws it: where it is, what it is, how its
 * wheels and lamps are this frame. Written by the traffic, the kerb, the
 * drive and the showroom; read only by `VehicleFleet`.
 */

import type { VehicleKindId } from '@roomate/content';

export type Indicator = 'none' | 'left' | 'right' | 'hazard';

export interface VehicleLamps {
  /** Headlamps, 0 (off) to 1 (full beam). */
  readonly head: number;
  /** Tail lamps, 0 to 1. 1 is braking. */
  readonly tail: number;
  readonly indicator: Indicator;
  readonly reverse: boolean;
}

export interface DrawnVehicle {
  readonly x: number;
  readonly z: number;
  /** Radians about Y, the angle `MoverState.facing` carries: 0 is +Z. */
  readonly facing: number;
  readonly kindId: VehicleKindId;
  readonly colour: string;
  /** How far the wheels have turned, in radians. */
  readonly spin?: number;
  /** How far the front wheels are over, in radians. Left is positive. */
  readonly steer?: number;
  /**
   * How far the body is over on its springs, in radians: `roll` positive
   * drops the +X side, `pitch` positive drops the nose. Level when left out.
   */
  readonly roll?: number;
  readonly pitch?: number;
  /** How far the body is up on them, metres; the wheels stay on the road. */
  readonly bounce?: number;
  /** A bicycle's cranks, radians, 0 with the left pedal up. */
  readonly crank?: number;
  /** Its roof stands open (the courtesy car's does). */
  readonly sunroof?: boolean;
  /** Lamps; dark and parked when left out. */
  readonly lamps?: VehicleLamps;
  /**
   * What the engine is doing, for the sound engine's `TrafficEar`: which
   * vehicle (stable id), how fast, and the throttle when it is known.
   */
  readonly sound?: { readonly id: number; readonly speedMps: number; readonly throttle?: number };
  /** The hero car being driven: its driver's door, its dash, and his belt. */
  readonly hero?: {
    readonly door: number;
    readonly dash: number;
    readonly belted: boolean;
    /** The driver's window, 0 shut to 1 down. */
    readonly window: number;
  };
}

export const LAMPS_OFF: VehicleLamps = { head: 0, tail: 0, indicator: 'none', reverse: false };
