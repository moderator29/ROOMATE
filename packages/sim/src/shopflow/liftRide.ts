/**
 * A person taking a place's lift, on the shared lift machine
 * (`packages/sim/src/lift`): wait on the landing and press the call, step
 * in only once the car is level and its doors are fully open, press the
 * floor, ride, and step out only once they are fully open again. While he
 * is in the doorway he holds the doors, the way a body in the doorway does,
 * so they never close on him. It runs on any lift a place declares
 * (`LiftSpot`).
 *
 * Pure: the caller steps the machine and the rider together.
 */

import { SHOP_FLOW, type FlowSpot, type LiftSpot } from '@roomate/content';
import {
  liftCarCall,
  liftHallCall,
  liftHoldDoors,
  type LiftSpec,
  type LiftState,
} from '../lift/machine.js';

export type LiftRiderPhase = 'waiting' | 'boarding' | 'riding' | 'alighting' | 'done';

export interface LiftRider {
  readonly id: string;
  readonly from: number;
  readonly to: number;
  readonly phase: LiftRiderPhase;
  /** Seconds into a step through the doors. */
  readonly stepped: number;
}

export interface LiftRiderPose {
  readonly x: number;
  readonly z: number;
  /** Height of his feet above the lowest stop: the landing's, or the car's floor. */
  readonly y: number;
  readonly facing: number;
  readonly level: number;
  readonly moving: boolean;
}

export function liftRider(id: string, from: number, to: number): LiftRider {
  return { id, from, to, phase: 'waiting', stepped: 0 };
}

/** Where he stands inside the car at a stop: in through the doors from its landing. */
function insideAt(lift: LiftSpot, stop: number): FlowSpot {
  const landing = lift.landings[stop] ?? lift.landings[0] ?? { x: 0, z: 0, facing: 0 };
  return {
    ...landing,
    x: landing.x + Math.sin(landing.facing) * lift.insideM,
    z: landing.z + Math.cos(landing.facing) * lift.insideM,
  };
}

function levelAt(state: LiftState, stop: number): boolean {
  return state.v === 0 && state.target === null && state.stop === stop;
}

function wideOpen(state: LiftState): boolean {
  return state.doors === 'open' && state.openness >= SHOP_FLOW.liftBoardOpenness;
}

/** One step of the rider with the lift: what he does, and what he does to it. */
export function liftRiderStep(
  spec: LiftSpec,
  state: LiftState,
  rider: LiftRider,
  dt: number,
): { readonly rider: LiftRider; readonly state: LiftState } {
  const step = SHOP_FLOW.liftStepSeconds;
  switch (rider.phase) {
    case 'waiting': {
      if (levelAt(state, rider.from) && wideOpen(state)) {
        return {
          rider: { ...rider, phase: 'boarding', stepped: 0 },
          state: liftHoldDoors(spec, state),
        };
      }
      const way = rider.to > rider.from ? 1 : -1;
      return { rider, state: liftHallCall(spec, state, rider.from, way) };
    }
    case 'boarding': {
      const stepped = rider.stepped + dt;
      if (stepped < step)
        return { rider: { ...rider, stepped }, state: liftHoldDoors(spec, state) };
      return {
        rider: { ...rider, phase: 'riding', stepped: 0 },
        state: liftCarCall(spec, state, rider.to),
      };
    }
    case 'riding':
      if (levelAt(state, rider.to) && wideOpen(state)) {
        return {
          rider: { ...rider, phase: 'alighting', stepped: 0 },
          state: liftHoldDoors(spec, state),
        };
      }
      return { rider, state: liftCarCall(spec, state, rider.to) };
    case 'alighting': {
      const stepped = rider.stepped + dt;
      if (stepped < step)
        return { rider: { ...rider, stepped }, state: liftHoldDoors(spec, state) };
      return { rider: { ...rider, phase: 'done', stepped: 0 }, state };
    }
    case 'done':
      return { rider, state };
  }
}

/** Where he is: on a landing, stepping through, or standing in the car as it rides. */
export function liftRiderPose(
  lift: LiftSpot,
  spec: LiftSpec,
  state: LiftState,
  rider: LiftRider,
): LiftRiderPose {
  const k = Math.min(1, rider.stepped / SHOP_FLOW.liftStepSeconds);
  const heightOf = (stop: number): number => spec.heights[stop] ?? 0;
  const through = (out: FlowSpot, inn: FlowSpot, u: number, stop: number, inward: boolean) => ({
    x: out.x + (inn.x - out.x) * u,
    z: out.z + (inn.z - out.z) * u,
    y: heightOf(stop),
    facing: inward ? out.facing : out.facing + Math.PI,
    level: stop,
    moving: true,
  });
  const landing = (stop: number): FlowSpot =>
    lift.landings[stop] ?? lift.landings[0] ?? { x: 0, z: 0, facing: 0 };
  switch (rider.phase) {
    case 'waiting': {
      const at = landing(rider.from);
      return {
        x: at.x,
        z: at.z,
        y: heightOf(rider.from),
        facing: at.facing,
        level: rider.from,
        moving: false,
      };
    }
    case 'boarding':
      return through(landing(rider.from), insideAt(lift, rider.from), k, rider.from, true);
    case 'riding': {
      const inside = insideAt(lift, rider.from);
      return {
        x: inside.x,
        z: inside.z,
        y: state.y,
        facing: inside.facing + Math.PI,
        level: state.stop,
        moving: false,
      };
    }
    case 'alighting':
      return through(landing(rider.to), insideAt(lift, rider.to), 1 - k, rider.to, false);
    case 'done': {
      const at = landing(rider.to);
      return {
        x: at.x,
        z: at.z,
        y: heightOf(rider.to),
        facing: at.facing + Math.PI,
        level: rider.to,
        moving: false,
      };
    }
  }
}
