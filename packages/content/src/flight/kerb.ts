/**
 * The departures kerb at Riverside International, outside the two doors:
 * the warm downlights set in the canopy's underside, the pools they leave
 * on the paving, and the travellers who have just got out of a car.
 *
 * Real kerbs are lit from the canopy in a regular grid, so a car pulling
 * in at night stops in a pool of light. Two rows run the canopy's length,
 * one over the doors' side and one over the kerb edge, clear of the columns.
 */

import type { StanderDef } from '../city/people.js';
import type { LuggagePiece } from './hallDressing.js';

/** The top of the forecourt paving, metres above the hall floor. */
const KERB_Y = 0.18;

export const AIRPORT_KERB = {
  floorY: KERB_Y,
  downlights: {
    /** Metres between fittings along the canopy. */
    everyM: 6,
    /** The two rows, as distances in from the canopy's door-side edge. */
    rowsInM: [2.5, 6.5],
    /** The fitting: a flush disc, metres. */
    fittingRadiusM: 0.3,
    colour: '#ffc98a',
    /** The lens when the lamps are off: brushed aluminium. */
    offColour: '#c9c6bf',
    /** The pool each lamp leaves on the paving. */
    poolRadiusM: 2.9,
    poolStrength: { night: 0.5, day: 0.08 },
  },
} as const;

/**
 * The terminal front at night, the way a real one glows after dark: a warm
 * orange line along the canopy's edge, blue light through the glazing, the
 * kerb road wet so every light lays a coloured streak across it, and a lit
 * clock under the canopy between the two doors.
 */
export const AIRPORT_NIGHT_FRONT = {
  canopyLine: { colour: '#ff9a3c', dayColour: '#d9d4c8', heightM: 0.14, glowDepthM: 1.6 },
  glazing: { colour: '#1f4f96', intensity: 0.38 },
  /** The kerb road after rain: smoother, so it takes the sky and the streaks. */
  wetRoad: { roughness: 0.42, darken: 0.82 },
  streaks: {
    /** Metres a streak runs across the road toward the viewer, and its width. */
    lengthM: 11,
    widthM: 1.2,
    strength: 0.95,
    /** The through lanes nearer the viewer take the same lights, fainter. */
    farShare: 0.45,
    orange: '#ff9a3c',
    yellow: '#ffc72e',
    blue: '#3d86ff',
    red: '#ff4a3a',
  },
  clock: { at: [17, 4.9, 45.2] as const, radiusM: 0.48, face: '#fbf7ee', ink: '#1b1d20' },
} as const;

/**
 * Travellers outside the doors, just dropped off: one checks the board
 * through the glass, one is on the phone, two wait for the third. They
 * stand off the doors' line so the people walking in keep a clear path.
 * Degrees, 0 is +Z: 180 faces the terminal, 0 faces the road.
 */
export const AIRPORT_KERB_TRAVELLERS: readonly StanderDef[] = [
  { id: 'kerb-1', model: 'techbro', x: 3.9, z: 36.4, facing: 165, busy: false },
  { id: 'kerb-2', model: 'influencer', x: 9.5, z: 37.6, facing: 200, busy: true },
  { id: 'kerb-3', model: 'student', x: 15.2, z: 36.8, facing: 140, busy: false },
  {
    id: 'kerb-4',
    model: 'banker',
    x: 16.4,
    z: 39.4,
    facing: 20,
    busy: true,
    build: { height: 1.03, girth: 1.02 },
  },
  { id: 'kerb-5', model: 'rider', x: 5.2, z: 40.6, facing: 120, busy: false },
];

const NAVY = '#2f4a5c';
const BRICK = '#8c3b32';
const TAN = '#b99460';
const MOSS = '#3e5e4a';
const MUSTARD = '#c99a2e';
const PLUM = '#7a4a63';

/** Each traveller's bags, at their side on the paving (drawn with the hall's luggage). */
export const AIRPORT_KERB_LUGGAGE: readonly LuggagePiece[] = [
  { kind: 'check', x: 4.5, y: KERB_Y, z: 36.6, yaw: 0.25, colour: BRICK },
  { kind: 'cabin', x: 10.05, y: KERB_Y, z: 37.5, yaw: -0.3, colour: NAVY },
  { kind: 'check', x: 15.75, y: KERB_Y, z: 37.2, yaw: 0.6, colour: MUSTARD },
  { kind: 'backpack', x: 14.8, y: KERB_Y, z: 37.3, yaw: -0.2, colour: MOSS },
  { kind: 'check', x: 17.0, y: KERB_Y, z: 39.1, yaw: -0.1, colour: PLUM },
  { kind: 'cabin', x: 16.9, y: KERB_Y, z: 39.75, yaw: 0.2, colour: TAN },
  { kind: 'duffel', x: 5.0, y: KERB_Y, z: 41.25, yaw: 1.2, colour: NAVY },
];
