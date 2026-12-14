/**
 * Stations: how a raccoon uses one piece of equipment, from walking up to
 * walking away.
 *
 * The founder, 14 December: gyms must be usable. Every piece of equipment
 * needs an approach anchor, an aligned start, an exercise loop, a stop, a
 * rest and a move to the next station. A station is that choreography as
 * data, keyed by the anchor a beat names; `packages/sim/src/activity/station.ts`
 * runs it. The place's owner (Lane 27) provides each anchor's two points:
 * the **approach** spot the raccoon walks to, and the **use** spot and facing
 * it aligns to before the start clip plays. Clip ids name motions in Lane 3's
 * animation coverage matrix (missing ones are Lane 32's W-08); this file is
 * data, never an animation system.
 *
 * An anchor with no station here (a locker, a ticket desk) uses
 * `DEFAULT_STATION`: a short start and stop, no rest.
 */

import type { AnimHint } from '../interactions.js';

/** How the body meets the equipment. Lane 3 needs a start and stop for each. */
export type StationPose = 'stand' | 'mount' | 'sit' | 'lie' | 'floor' | 'swim';

export interface StationDef {
  readonly pose: StationPose;
  /** Clip that takes the raccoon from standing at the use spot into the exercise. */
  readonly start: string;
  /** The exercise itself, looping for the beat. */
  readonly loop: string;
  /** Clip that takes the raccoon out of the exercise, back to standing. */
  readonly stop: string;
  /** Clip played at rest beside the equipment before moving on. */
  readonly rest: string;
  /** Real seconds each of the three transitions take. */
  readonly startSeconds: number;
  readonly stopSeconds: number;
  readonly restSeconds: number;
  /**
   * What the rig plays for the loop **until Lane 3's clip lands**, from the
   * clips the rig has today: an action, or a running gait held in place
   * (a treadmill). Swapping to the real clip is a data change here.
   */
  readonly rigStandIn: { readonly action: AnimHint | null; readonly speed: number };
}

export const DEFAULT_STATION: StationDef = {
  pose: 'stand',
  start: 'idle-to-reach',
  loop: 'reach-idle',
  stop: 'reach-to-idle',
  rest: 'idle',
  startSeconds: 0.6,
  stopSeconds: 0.6,
  restSeconds: 0,
  rigStandIn: { action: 'stand-use', speed: 0 },
};

/** Every piece of equipment that is used, not just stood at. */
export const STATIONS: Readonly<Record<string, StationDef>> = {
  treadmill: {
    pose: 'mount',
    start: 'treadmill-step-on',
    loop: 'treadmill-run',
    stop: 'treadmill-step-off',
    rest: 'rest-hands-on-knees',
    startSeconds: 1.2,
    stopSeconds: 1.2,
    restSeconds: 3,
    rigStandIn: { action: null, speed: 2.2 },
  },
  'exercise-bike': {
    pose: 'mount',
    start: 'bike-mount',
    loop: 'bike-pedal',
    stop: 'bike-dismount',
    rest: 'rest-towel-wipe',
    startSeconds: 1.4,
    stopSeconds: 1.4,
    restSeconds: 3,
    rigStandIn: { action: 'sit', speed: 0 },
  },
  'weight-bench': {
    pose: 'lie',
    start: 'bench-lie-down-unrack',
    loop: 'bench-press',
    stop: 'bench-rack-sit-up',
    rest: 'rest-sit-bench-edge',
    startSeconds: 1.8,
    stopSeconds: 1.8,
    restSeconds: 4,
    rigStandIn: { action: 'sit', speed: 0 },
  },
  'squat-rack': {
    pose: 'stand',
    start: 'barbell-unrack',
    loop: 'squat-bar',
    stop: 'barbell-rerack',
    rest: 'rest-shake-out-arms',
    startSeconds: 1.5,
    stopSeconds: 1.5,
    restSeconds: 4,
    rigStandIn: { action: 'stand-use', speed: 0 },
  },
  'cable-machine': {
    pose: 'sit',
    start: 'cable-sit-grab',
    loop: 'cable-row',
    stop: 'cable-release-stand',
    rest: 'rest-drink-bottle',
    startSeconds: 1.4,
    stopSeconds: 1.4,
    restSeconds: 3,
    rigStandIn: { action: 'sit', speed: 0 },
  },
  'gym-mat': {
    pose: 'floor',
    start: 'kneel-to-mat',
    loop: 'stretch-mat',
    stop: 'mat-to-stand',
    rest: 'rest-towel-wipe',
    startSeconds: 1.6,
    stopSeconds: 1.6,
    restSeconds: 2,
    rigStandIn: { action: 'sit', speed: 0 },
  },
  'outdoor-gym': {
    pose: 'stand',
    start: 'jump-to-bar',
    loop: 'pull-up',
    stop: 'drop-from-bar',
    rest: 'rest-shake-out-arms',
    startSeconds: 0.8,
    stopSeconds: 0.8,
    restSeconds: 3,
    rigStandIn: { action: 'reach', speed: 0 },
  },
  'pool-lane': {
    pose: 'swim',
    start: 'push-off-wall',
    loop: 'front-crawl',
    stop: 'touch-wall-tread',
    rest: 'tread-water',
    startSeconds: 1,
    stopSeconds: 1,
    restSeconds: 3,
    rigStandIn: { action: 'lie', speed: 0 },
  },
};

/** The station an anchor is used as. Numbered sets (`treadmill-2`) share their kind's. */
export function stationFor(anchor: string): StationDef {
  const kind = anchor.replace(/-\d+$/, '');
  return STATIONS[kind] ?? DEFAULT_STATION;
}
