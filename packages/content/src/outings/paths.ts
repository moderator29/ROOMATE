/**
 * The ground a flatmate walks on each outing: from the front door of the
 * building he lives in to the place's own door or counter, in the street's
 * metres.
 *
 * Generated. It is the walking guide's own answer over the real street
 * (crossings, kerbs, counters and all), worked out once here because asking
 * the guide costs a phone more than a second. `matePath.test.ts` in the client
 * fails when the street and this no longer agree; to write it again:
 * `OUTING_PATHS=write npx vitest run apps/client/src/world/mates/matePath.test.ts`
 */

export interface OutingPath {
  readonly metres: number;
  /** The way he looks when he is there, radians, 0 along +z. */
  readonly facing: number;
  readonly points: readonly (readonly [x: number, z: number])[];
}

export const OUTING_PATHS: Readonly<Record<string, OutingPath>> = {
  'mainland/riverside/market-row/block-b/market-hall': {
    metres: 65.54,
    facing: 0,
    points: [
      [-18.32, 19.15],
      [-17.25, 18.25],
      [-8.75, 17.75],
      [-7.75, 16.75],
      [-7.75, 15.75],
      [-6.25, 14.25],
      [6.25, 14.25],
      [7.75, 15.75],
      [8.25, 17.25],
      [10.75, 19.25],
      [17.75, 18.25],
      [18.75, 19.25],
      [20.75, 19.25],
      [21.75, 18.25],
      [40.75, 18.25],
      [41, 17.5],
    ],
  },
  'mainland/riverside/market-row/block-c/late-shelf': {
    metres: 14.1,
    facing: 0,
    points: [
      [-18.32, 19.15],
      [-19.25, 18.25],
      [-32.05, 18.55],
    ],
  },
  'mainland/riverside/market-row/block-d/green-crate': {
    metres: 28.28,
    facing: 1.57,
    points: [
      [-18.32, 19.15],
      [-17.25, 18.25],
      [-8.75, 17.75],
      [-7.75, 16.25],
      [-7.75, 0.75],
      [-8.5, 0],
    ],
  },
  'mainland/riverside/market-row/block-e/second-thread': {
    metres: 23.79,
    facing: 0,
    points: [
      [-18.32, 19.15],
      [-19.25, 18.25],
      [-29.75, 18.25],
      [-32.75, 19.25],
      [-40.75, 19.25],
      [-41.21, 18.55],
    ],
  },
  'mainland/riverside/market-row/block-f/nail-and-bucket': {
    metres: 41.09,
    facing: -1.57,
    points: [
      [-18.32, 19.15],
      [-17.25, 18.25],
      [-8.75, 17.75],
      [-7.75, 16.25],
      [-7.75, 2.75],
      [-6.25, 1.25],
      [7.45, 0],
    ],
  },
  'mainland/riverside/market-row/block-g/long-room': {
    metres: 94.3,
    facing: 3.14,
    points: [
      [-18.32, 19.15],
      [-17.25, 18.25],
      [-9.25, 18.25],
      [-7.75, 16.75],
      [-7.75, 2.75],
      [-5.75, 0.75],
      [4.25, 0.75],
      [6.75, -1.75],
      [6.75, -5.75],
      [7.75, -6.75],
      [7.75, -16.25],
      [8.75, -17.75],
      [14.25, -19.25],
      [16.25, -19.25],
      [17.25, -18.25],
      [23.25, -18.25],
      [24.25, -19.25],
      [27.75, -19.25],
      [28.75, -18.25],
      [43, -18.55],
    ],
  },
  'mainland/riverside/market-row/block-h/short-lease': {
    metres: 97.14,
    facing: 1.57,
    points: [
      [-18.32, 19.15],
      [-17.25, 18.25],
      [-8.75, 17.75],
      [-7.75, 16.75],
      [-7.75, 15.75],
      [-6.25, 14.25],
      [6.25, 14.25],
      [7.75, 15.75],
      [8.25, 17.25],
      [10.75, 19.25],
      [17.75, 18.25],
      [18.75, 19.25],
      [20.75, 19.25],
      [21.75, 18.25],
      [40.25, 18.25],
      [41.25, 19.25],
      [43.75, 19.25],
      [45.25, 17.75],
      [53.25, 17.75],
      [53.75, 17.25],
      [53.75, 4.25],
      [55.25, 2.75],
      [55.25, 0.75],
      [54.55, 0],
    ],
  },
  'mainland/riverside/market-row/fairlight-square': {
    metres: 66.73,
    facing: 0,
    points: [
      [-18.32, 19.15],
      [-19.25, 18.25],
      [-29.75, 18.25],
      [-32.75, 19.25],
      [-42.75, 19.25],
      [-43.75, 18.25],
      [-45.75, 18.25],
      [-46.75, 19.25],
      [-49.25, 19.25],
      [-52.75, 18.25],
      [-54.25, 16.75],
      [-54.25, 15.75],
      [-55.75, 14.25],
      [-68.25, 11.75],
      [-70.25, 9.75],
      [-72.4, 0],
    ],
  },
  'mainland/riverside/market-row/fairlight-square/the-long-night': {
    metres: 89.45,
    facing: 1.57,
    points: [
      [-18.32, 19.15],
      [-19.25, 18.25],
      [-29.75, 18.25],
      [-32.75, 19.25],
      [-42.75, 19.25],
      [-43.75, 18.25],
      [-45.75, 18.25],
      [-46.75, 19.25],
      [-49.25, 19.25],
      [-52.75, 18.25],
      [-54.25, 16.75],
      [-54.25, 15.75],
      [-55.75, 14.25],
      [-73.25, 12.25],
      [-85.75, 12.25],
      [-91.75, 6.25],
      [-99.15, 0],
    ],
  },
};
