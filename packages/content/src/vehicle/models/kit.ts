/**
 * A body from a handful of heights: how Lane 19's traffic models are drawn.
 *
 * A hero car's profile is drawn station by station (`halcyra-nocturne.ts`).
 * A traffic model is read at 15 to 150 metres, where what convinces is the
 * silhouette: how high the nose is, how long the bonnet, where the waist
 * runs, how the tail ends, how round the corners are in plan. `kitBody`
 * turns those numbers into the same three profiles, with the same rounded
 * nose and tail every Lane 19 body has, so a new body type is a dozen
 * numbers rather than forty points.
 */

import type { BodyProfile, ProfilePoint } from './types.js';

export interface BodyKit {
  readonly lengthM: number;
  readonly widthM: number;
  /** The top of the front face, and the bonnet's leading edge just behind it. */
  readonly noseY: number;
  readonly bonnetFrontY: number;
  /** The bonnet where it meets the windscreen, at `cowlZ`. */
  readonly bonnetY: number;
  readonly cowlZ: number;
  /** The waist under the side glass, in the middle of the car. */
  readonly beltY: number;
  /** The top of the tail (a boot lid, a hatch's foot, a van's floor line). */
  readonly tailY: number;
  /** Where the tail's top starts to fall away; the rear deck runs from here back. */
  readonly deckZ: number;
  readonly noseFloorY: number;
  readonly sillY: number;
  readonly tailFloorY: number;
  /** How much the corners round in plan, front and back. */
  readonly noseRoundM: number;
  readonly tailRoundM: number;
  readonly lowerSquareness: number;
  readonly upperSquareness: number;
  readonly waist: number;
  readonly tuck: number;
  readonly crownM: number;
  readonly archLip: BodyProfile['archLip'];
}

export function kitBody(k: BodyKit): BodyProfile {
  const h = k.lengthM / 2;
  const hw = k.widthM / 2;
  const shoulder: ProfilePoint[] = [
    [h, k.noseY],
    [h - 0.015, k.noseY + 0.5 * (k.bonnetFrontY - k.noseY)],
    [h - 0.05, k.bonnetFrontY - 0.012],
    [h - 0.14, k.bonnetFrontY],
    [k.cowlZ, k.bonnetY],
    [(k.cowlZ + k.deckZ) / 2, k.beltY],
    [k.deckZ, k.tailY],
    [-h + 0.06, k.tailY - 0.02],
    [-h + 0.02, k.tailY - 0.06],
    [-h, k.tailY - 0.12],
  ];
  const floor: ProfilePoint[] = [
    [h, k.noseFloorY],
    [h - 0.015, k.noseFloorY - 0.06],
    [h - 0.05, Math.max(k.sillY + 0.03, k.noseFloorY - 0.12)],
    [h - 0.2, k.sillY],
    [-h + 0.2, k.sillY + 0.02],
    [-h + 0.05, Math.max(k.sillY + 0.06, k.tailFloorY - 0.12)],
    [-h + 0.015, k.tailFloorY - 0.06],
    [-h, k.tailFloorY],
  ];
  const plan: ProfilePoint[] = [
    [h, hw - k.noseRoundM],
    [h - 0.02, hw - k.noseRoundM * 0.45],
    [h - 0.07, hw - k.noseRoundM * 0.15],
    [h - 0.2, hw - 0.01],
    [h - 0.5, hw],
    [-h + 0.5, hw],
    [-h + 0.2, hw - 0.012],
    [-h + 0.07, hw - k.tailRoundM * 0.15],
    [-h + 0.02, hw - k.tailRoundM * 0.45],
    [-h, hw - k.tailRoundM],
  ];
  return {
    shoulder,
    floor,
    plan,
    lowerSquareness: k.lowerSquareness,
    upperSquareness: k.upperSquareness,
    waist: k.waist,
    tuck: k.tuck,
    crownM: k.crownM,
    archLip: k.archLip,
  };
}
