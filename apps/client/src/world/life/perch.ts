/**
 * Short legs on a seat a little too high for them.
 *
 * A passer-by is put down with his hips `REST.seat.cut.kneeM` behind the front
 * edge, which is right for legs that reach the floor from there. Shorter ones
 * slope down to it, and from that far back the slope would go through the
 * seat, so he sits nearer the edge, as anybody small does on a bench. The
 * player's own version of this is `seatForward` (`scene/restFit.ts`).
 */

import { REST, SIT_POSE } from '@roomate/content';
import { thighDropFor, tipToeM, type Sole } from '../../scene/seatedLegs.ts';

/** A model's leg, in shares of his height. */
export interface LegMeasure {
  readonly thigh: number;
  /** Knee to the sole of his foot, stood flat. */
  readonly shin: number;
  /** How far his rear hip is behind the middle of the two: his stance turns them. */
  readonly rear: number;
  readonly soles: readonly Sole[];
}

/** Nobody's legs: a model with no bones to bend. */
export const NO_LEGS: LegMeasure = { thigh: 0, shin: 0, rear: 0, soles: [] };

/** How much of a thigh's length goes forward with his knees a little apart. */
const SPLAYED = 0.98;

/** The same soles on somebody `heightM` tall. */
export function solesAt(soles: readonly Sole[], heightM: number): readonly Sole[] {
  return soles.map(({ turn, reach, above }) => ({
    turn,
    reach: reach * heightM,
    above: above * heightM,
  }));
}

/** How far he moves forward on a seat `seatM` over what his feet come down to, metres. */
export function perchM(leg: LegMeasure, heightM: number, seatM: number): number {
  const thighM = leg.thigh * heightM;
  if (thighM === 0) return 0;
  const jointM = SIT_POSE.seatBelowHip * heightM;
  const toesM = tipToeM((leg.soles[0]?.reach ?? 0) * heightM);
  const needM = seatM + jointM - leg.shin * heightM;
  const drop = thighDropFor(needM, thighM, toesM, REST.seat.feet.reach.perched);
  /* As far back as he may be for the slope to clear the edge, and for his knee to be past it. */
  const slopeM = Math.max(0, jointM - REST.seat.feet.overEdgeM.firm) / Math.tan(drop);
  const kneeM = thighM * Math.cos(drop) * SPLAYED - REST.seat.kneeClearSoftM;
  return Math.max(0, REST.seat.cut.kneeM + leg.rear * heightM - Math.min(slopeM, kneeM));
}
