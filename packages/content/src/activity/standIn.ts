/**
 * STAND-IN LAYOUT. Not the sports centre: a placeholder for it.
 *
 * Leisure places (their buildings, grounds and the anchors in them) belong to
 * Lane 27, on another machine. Until Lane 27's sports centre is on this
 * branch, Lane 18 needs somewhere to run the gym and the pool, so this file
 * lays the anchors out in a plain hall in the same shape Lane 27 is asked to
 * provide (`docs/design/ACTIVITIES.md` §5). When the real place lands, the
 * activity reads its anchors instead and this file is deleted: **a data
 * change, no code change**, because everything that draws or walks to an
 * anchor reads this shape and nothing else.
 *
 * Every anchor has two points, as the station rule asks:
 * - `approach`, on an aisle, where the raccoon walks to;
 * - `use`, where it stands, sits or lies to use the thing, with the facing
 *   and (for sitting and lying) the surface height.
 *
 * Metres, the hall's centre at the origin, +Z towards the street glazing,
 * facing in degrees with 0 towards +Z. Equipment is sized for the raccoon
 * (about 1.1 m tall), as every other prop in the game is.
 */

import type { RestPose } from '../apartment/types.js';

export interface StandInPoint {
  readonly x: number;
  readonly z: number;
}

export interface StandInAnchor {
  /** Numbered when a place has several: `treadmill-2`. The kind is the id without the number. */
  readonly id: string;
  readonly approach: StandInPoint;
  readonly use: StandInPoint & {
    /** Floor height under the feet when standing on the thing (a treadmill deck). */
    readonly y: number;
    readonly facing: number;
  };
  /** For a seat, a bench or a mat: the surface and the pose settled into. */
  readonly rest: { readonly surfaceY: number; readonly pose: RestPose } | null;
}

export interface StandInLayout {
  /** Always true here: a guard that this is the placeholder, never the place. */
  readonly standIn: true;
  readonly placeRef: string;
  readonly hall: { readonly width: number; readonly depth: number; readonly height: number };
  /** The glass wall between the gym (x < 0) and the pool hall (x > 0), with a gap for the door. */
  readonly partitionX: number;
  readonly partitionGap: { readonly fromZ: number; readonly toZ: number };
  readonly pool: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
    readonly depth: number;
    /** Water surface below the deck. */
    readonly waterline: number;
    readonly lanes: number;
  };
  /** Aisles people walk along between stations: lines of constant z. */
  readonly aisles: readonly number[];
  /** The walkway that joins the aisles, a line of constant x. */
  readonly spineX: number;
  readonly anchors: readonly StandInAnchor[];
}

const STAND = (
  id: string,
  x: number,
  z: number,
  facing: number,
  approachZ: number,
  y = 0,
): StandInAnchor => ({
  id,
  approach: { x, z: approachZ },
  use: { x, z, y, facing },
  rest: null,
});

const SEAT = (
  id: string,
  x: number,
  z: number,
  facing: number,
  approachZ: number,
  surfaceY: number,
  pose: RestPose,
): StandInAnchor => ({
  id,
  approach: { x, z: approachZ },
  use: { x, z, y: 0, facing },
  rest: { surfaceY, pose },
});

const POOL = { minX: 4, maxX: 16, minZ: -4.8, maxZ: 4.8, depth: 1.4, waterline: -0.18, lanes: 6 };
const LANE_WIDTH = (POOL.maxZ - POOL.minZ) / POOL.lanes;

/** Lanes swum along x; the use spot is the shallow end's wall. */
const poolLanes: StandInAnchor[] = Array.from({ length: POOL.lanes }, (_, i) => {
  const z = POOL.minZ + LANE_WIDTH * (i + 0.5);
  return {
    id: `pool-lane-${String(i + 1)}`,
    approach: { x: POOL.minX - 1.1, z },
    use: { x: POOL.minX + 0.5, z, y: POOL.waterline, facing: 90 },
    rest: { surfaceY: POOL.waterline - 0.22, pose: 'lie' },
  };
});

export const SPORTS_CENTRE_STAND_IN: StandInLayout = {
  standIn: true,
  placeRef: 'tower-quay/sports-centre',
  hall: { width: 36, depth: 24, height: 6 },
  partitionX: 0,
  partitionGap: { fromZ: 6, toZ: 12 },
  pool: POOL,
  aisles: [5.2, -3.2],
  spineX: -1.2,
  anchors: [
    /* The street row, facing the glazing. */
    STAND('treadmill-1', -16, 8.4, 0, 6.4, 0.16),
    STAND('treadmill-2', -14.4, 8.4, 0, 6.4, 0.16),
    STAND('treadmill-3', -12.8, 8.4, 0, 6.4, 0.16),
    SEAT('exercise-bike-1', -9.6, 8.2, 0, 6.4, 0.62, 'sit'),
    SEAT('exercise-bike-2', -8.2, 8.2, 0, 6.4, 0.62, 'sit'),
    SEAT('exercise-bike-3', -6.8, 8.2, 0, 6.4, 0.62, 'sit'),
    /* The free-weights island in the middle. */
    /*
     * Lying on the bench is the real use; it waits on Lane 3's lie fix (a
     * raccoon still stands up on a bed). Until then the stand-in sits at the
     * head of the bench between sets, which is also a thing lifters do.
     */
    SEAT('weight-bench-1', -15.6, 0.2, 0, -1.4, 0.36, 'sit'),
    SEAT('weight-bench-2', -12.6, 0.2, 0, -1.4, 0.36, 'sit'),
    STAND('squat-rack-1', -8.8, 1.2, 180, -1.4),
    STAND('squat-rack-2', -5.6, 1.2, 180, -1.4),
    /* The back wall: cables and the stretch zone in front of the mirrors. */
    SEAT('cable-machine-1', -12, -9.2, 180, -6.8, 0.38, 'sit'),
    SEAT('cable-machine-2', -9.6, -9.2, 180, -6.8, 0.38, 'sit'),
    SEAT('gym-mat-1', -16.2, -5.8, 0, -4.4, 0.03, 'sit'),
    SEAT('gym-mat-2', -14.6, -5.8, 0, -4.4, 0.03, 'sit'),
    SEAT('gym-mat-3', -6.2, -5.8, 0, -4.4, 0.03, 'sit'),
    SEAT('gym-mat-4', -4.6, -5.8, 0, -4.4, 0.03, 'sit'),
    /* Lockers in the gym's corner, changing and showers off the pool deck. */
    STAND('locker-1', -3.2, -10.6, 180, -8.6),
    STAND('locker-2', -4.6, -10.6, 180, -8.6),
    STAND('changing-cubicle-1', 6, -10.4, 180, -8.2),
    STAND('changing-cubicle-2', 8, -10.4, 180, -8.2),
    STAND('shower-1', 1.8, -9.6, 180, -7.6),
    STAND('shower-2', 3.2, -9.6, 180, -7.6),
    ...poolLanes,
    STAND('pool-steps-1', POOL.maxX + 0.6, POOL.minZ + 0.7, -90, POOL.minZ + 0.7),
    STAND('pool-ladder-1', POOL.minX - 0.5, POOL.maxZ + 0.6, 90, POOL.maxZ + 1.6),
    /* Staff posts. */
    STAND('reception-desk-1', -3.4, 9.0, 0, 7.6),
    SEAT('lifeguard-chair-1', 17, 6.2, -90, 7.4, 1.5, 'sit'),
    SEAT('poolside-bench-1', 7, 8.6, 180, 7.4, 0.42, 'sit'),
    SEAT('poolside-bench-2', 11, 8.6, 180, 7.4, 0.42, 'sit'),
  ],
};

/** An anchor's kind: its id without the trailing number. */
export function anchorKind(id: string): string {
  return id.replace(/-\d+$/, '');
}
