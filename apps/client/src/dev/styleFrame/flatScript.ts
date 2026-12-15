/**
 * Frame 1: thirty seconds of life in Flat 3B (`docs/STYLE-FRAMES.md`).
 *
 * Four roommates, staged on the flat's own furniture positions:
 *
 * - the Boss cooks at the hob, chats with the Freeloader when he wanders
 *   in, and the chat turns into a short row;
 * - the Bill Payer is on the sofa with her phone, and is brought a coffee;
 * - the Gym Bro fetches the coffee from the kitchen, hands it over, wipes
 *   the dining table, and reacts to the row next door;
 * - the Freeloader walks in from the hall, sits at the table, then goes to
 *   the kitchen and starts the row.
 *
 * The camera is the life-sim home camera: three-quarter from above, walls
 * cut down, gliding from the living room to the kitchen in one slow orbit.
 */

import type { CharacterId } from '@roomate/shared';
import { facingTowards, type Beat, type Point } from './script.ts';

export interface CastMember {
  readonly id: CharacterId;
  readonly beats: readonly Beat[];
}

/** Where people stand for the scene's moments, in flat metres. */
const SPOT = {
  hob: [10.4, 1.25],
  fridge: [8.55, 1.35],
  sofaSeat: [4.2, 3.7],
  sofaSide: [5.35, 3.05],
  hall: [1.2, 2.5],
  chairSide: [5.85, 3.9],
  kitchenVisit: [10.25, 2.4],
  tableWipe: [7.0, 2.25],
  doorway: [8.4, 2.6],
  leaveTo: [8.6, 3.9],
} as const satisfies Record<string, Point>;

const boss: CastMember = {
  id: 'boss',
  beats: [
    { from: 0, to: 20.6, at: SPOT.hob, facing: 180, action: 'stand-use', expression: 'happy' },
    {
      from: 20.6,
      to: 23,
      at: SPOT.hob,
      facing: facingTowards(SPOT.hob, SPOT.kitchenVisit),
      expression: 'happy',
    },
    {
      from: 23,
      to: 25,
      at: SPOT.hob,
      facing: facingTowards(SPOT.hob, SPOT.kitchenVisit),
      clip: 'wave',
      expression: 'angry',
    },
    {
      from: 25,
      to: 27.5,
      at: SPOT.hob,
      facing: facingTowards(SPOT.hob, SPOT.kitchenVisit),
      clip: 'push',
      expression: 'angry',
    },
    {
      from: 27.5,
      to: 30,
      at: SPOT.hob,
      facing: 180,
      action: 'stand-use',
      expression: 'frustrated',
    },
  ],
};

const billpayer: CastMember = {
  id: 'billpayer',
  beats: [
    {
      from: 0,
      to: 8.4,
      at: [4.2, 3.1],
      facing: 0,
      action: 'sit',
      rest: 'sofa',
      carry: ['power-bank'],
    },
    {
      from: 8.4,
      to: 30,
      at: [4.2, 3.1],
      facing: 0,
      action: 'sit',
      rest: 'sofa',
      carry: ['coffee-cup'],
      expression: 'happy',
    },
  ],
};

const gymbro: CastMember = {
  id: 'gymbro',
  beats: [
    { from: 0, to: 2.5, at: SPOT.fridge, facing: 180, action: 'reach' },
    {
      from: 2.5,
      to: 7,
      path: [SPOT.fridge, [6.0, 1.7], SPOT.sofaSide],
      carry: ['coffee-cup'],
    },
    {
      from: 7,
      to: 8.4,
      at: SPOT.sofaSide,
      facing: facingTowards(SPOT.sofaSide, SPOT.sofaSeat),
      action: 'reach',
      carry: ['coffee-cup'],
    },
    {
      from: 8.4,
      to: 10,
      at: SPOT.sofaSide,
      facing: facingTowards(SPOT.sofaSide, SPOT.sofaSeat),
      expression: 'happy',
    },
    {
      from: 10,
      to: 11.8,
      at: SPOT.sofaSide,
      facing: facingTowards(SPOT.sofaSide, SPOT.sofaSeat),
      clip: 'wave',
      expression: 'happy',
    },
    { from: 11.8, to: 14, at: SPOT.sofaSide, facing: facingTowards(SPOT.sofaSide, SPOT.sofaSeat) },
    { from: 14, to: 16.5, path: [SPOT.sofaSide, [6.0, 2.0], SPOT.tableWipe] },
    { from: 16.5, to: 23, at: SPOT.tableWipe, facing: 0, action: 'scrub' },
    {
      from: 23,
      to: 25.2,
      at: SPOT.tableWipe,
      facing: facingTowards(SPOT.tableWipe, SPOT.kitchenVisit),
      clip: 'look-around',
      expression: 'surprised',
    },
    {
      from: 25.2,
      to: 27,
      at: SPOT.tableWipe,
      facing: facingTowards(SPOT.tableWipe, SPOT.kitchenVisit),
      clip: 'jump',
      expression: 'surprised',
    },
    {
      from: 27,
      to: 30,
      at: SPOT.tableWipe,
      facing: facingTowards(SPOT.tableWipe, SPOT.kitchenVisit),
      expression: 'embarrassed',
    },
  ],
};

const freeloader: CastMember = {
  id: 'freeloader',
  beats: [
    { from: 0, to: 3, at: SPOT.hall, facing: 90, clip: 'look-around', expression: 'hungry' },
    { from: 3, to: 9.5, path: [SPOT.hall, [2.7, 1.75], [5.6, 1.75], SPOT.chairSide] },
    { from: 9.5, to: 17, at: SPOT.chairSide, facing: 180, action: 'sit', rest: 'chair-3' },
    { from: 17, to: 17.6, at: SPOT.chairSide, facing: 90 },
    {
      from: 17.6,
      to: 21,
      path: [SPOT.chairSide, [5.85, 4.5], [8.6, 4.4], SPOT.kitchenVisit],
      expression: 'hungry',
    },
    {
      from: 21,
      to: 22,
      at: SPOT.kitchenVisit,
      facing: facingTowards(SPOT.kitchenVisit, SPOT.hob),
      expression: 'happy',
    },
    {
      from: 22,
      to: 23,
      at: SPOT.kitchenVisit,
      facing: facingTowards(SPOT.kitchenVisit, SPOT.hob),
      clip: 'wave',
      expression: 'happy',
    },
    {
      from: 23,
      to: 25.5,
      at: SPOT.kitchenVisit,
      facing: facingTowards(SPOT.kitchenVisit, SPOT.hob),
      clip: 'push',
      expression: 'angry',
    },
    {
      from: 25.5,
      to: 27.5,
      at: SPOT.kitchenVisit,
      facing: facingTowards(SPOT.kitchenVisit, SPOT.hob),
      clip: 'wave',
      expression: 'frustrated',
    },
    { from: 27.5, to: 30, path: [SPOT.kitchenVisit, SPOT.doorway, SPOT.leaveTo] },
  ],
};

export const FLAT_CAST: readonly CastMember[] = [boss, billpayer, gymbro, freeloader];

/** One key of the camera's glide: what it looks at and from where. */
export interface CameraKey {
  readonly t: number;
  /** The point looked at, in flat metres. */
  readonly target: readonly [number, number, number];
  /** Degrees round the target, 0 looking from +Z (the bedroom side) to -Z. */
  readonly azimuth: number;
  /** Degrees above the horizontal. */
  readonly pitch: number;
  readonly distance: number;
}

export const FLAT_CAMERA: readonly CameraKey[] = [
  { t: 0, target: [4.4, 0.7, 2.6], azimuth: -42, pitch: 46, distance: 8.6 },
  { t: 9, target: [5.0, 0.7, 2.7], azimuth: -22, pitch: 44, distance: 8.2 },
  { t: 17, target: [7.0, 0.7, 2.6], azimuth: 6, pitch: 42, distance: 8.0 },
  { t: 23, target: [9.2, 0.7, 2.2], azimuth: 32, pitch: 40, distance: 7.2 },
  { t: 30, target: [9.0, 0.7, 2.3], azimuth: 52, pitch: 42, distance: 7.6 },
];

export const FLAT_FRAME_SECONDS = 30;
