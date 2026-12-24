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
  /** Lamps; dark and parked when left out. */
  readonly lamps?: VehicleLamps;
  /**
   * What the engine is doing, for the sound engine's `TrafficEar`: which
   * vehicle (stable id), how fast, and the throttle when it is known.
   */
  readonly sound?: { readonly id: number; readonly speedMps: number; readonly throttle?: number };
  /** How fast it is going, metres a second, backwards below nought: the driver's dials. */
  readonly speedMps?: number;
  /** What the lever is in, for the same dials. */
  readonly gear?: 'P' | 'D' | 'R';
  /** The hero car being driven: the door he uses, and whether that is the far one, its dash, and his belt. */
  readonly hero?: {
    readonly door: number;
    readonly far: boolean;
    readonly dash: number;
    readonly belted: boolean;
  };
}

export const LAMPS_OFF: VehicleLamps = { head: 0, tail: 0, indicator: 'none', reverse: false };
