/**
 * The airport hall's anchors for filming (Film 3, "Take Off", Lane E):
 * where the camera stands for each part of the hall, and the spots the
 * roommates hit, in the terminal's own metres (`terminal.ts`). Every
 * camera here has been framed and checked at 1280x592 against the hall
 * as it is drawn (`AirportShell`, `HallFittings`, `HallDressing`, the
 * crowd and its staff), and every spot stands clear of furniture and of
 * the staff's own places.
 *
 * Play a shot at a place with `?at=<place>&debug=1&hour=<h>`; facing is in
 * degrees, 0 towards +Z (the doors), 90 towards +X (airside).
 */

import type { FilmKey } from '../city/film.js';

export interface AirportSpot {
  readonly x: number;
  readonly z: number;
  readonly facingDeg: number;
}

export interface AirportAnchor {
  /** The standing place to open the page at. */
  readonly place: string;
  /** A camera move that frames it, seconds from the start of the shot. */
  readonly camera: readonly FilmKey[];
  /** Where a group of up to five can stand and play. */
  readonly spots: readonly AirportSpot[];
  /** What else is here to play against. */
  readonly against: string;
}

export const AIRPORT_FILM_ANCHORS = {
  /** The departures hall from the doors: boards, check-in, the glass and the apron beyond. */
  hall: {
    place: 'airport',
    camera: [
      { t: 0, pos: [14.5, 3.6, 32.5], look: [2.5, 2.0, 24.5] },
      { t: 4.5, pos: [13.2, 2.9, 30.0], look: [5.0, 1.6, 17.5] },
      { t: 9, pos: [12.0, 2.4, 27.5], look: [14.0, 2.4, 10.0] },
    ],
    spots: [
      { x: 6.4, z: 26.4, facingDeg: 200 },
      { x: 7.4, z: 26.9, facingDeg: 180 },
      { x: 5.6, z: 27.6, facingDeg: 160 },
      { x: 8.4, z: 27.8, facingDeg: 190 },
      { x: 7.0, z: 28.4, facingDeg: 180 },
    ],
    against:
      'The departures board on the west wall (x 0.2, z 24), the information desk (9.6, 27.6), the doors (7, 33.9).',
  },
  /** Desk two's scale, on the passenger's side: the overweight bag. */
  checkin: {
    place: 'airport-checkin',
    camera: [
      { t: 0, pos: [9.6, 1.7, 21.6], look: [6.8, 0.9, 17.8] },
      { t: 5, pos: [8.9, 1.25, 20.0], look: [7.2, 0.95, 18.2] },
      { t: 8, pos: [7.9, 1.05, 19.5], look: [7.6, 1.0, 18.3] },
    ],
    spots: [
      { x: 7.6, z: 18.45, facingDeg: 200 },
      { x: 6.2, z: 18.9, facingDeg: 160 },
      { x: 5.4, z: 19.1, facingDeg: 140 },
      { x: 8.6, z: 19.0, facingDeg: 230 },
      { x: 8.4, z: 19.9, facingDeg: 210 },
    ],
    against:
      'The scale top at (7.04, 0.34, 17.45), its readout at y 0.52 facing the hall; the agent behind desk two.',
  },
  /** The walk-through arch: its passage runs along +X, the X-ray and its trays beside it. */
  security: {
    place: 'airport-security',
    camera: [
      { t: 0, pos: [22.6, 1.6, 22.6], look: [19.6, 1.1, 20.2] },
      { t: 6, pos: [21.8, 1.3, 21.6], look: [20.0, 1.05, 20.3] },
      { t: 9.5, pos: [21.0, 1.15, 20.9], look: [20.3, 1.05, 20.3] },
    ],
    spots: [
      { x: 17.8, z: 20.3, facingDeg: 90 },
      { x: 19.9, z: 20.3, facingDeg: 90 },
      { x: 20.9, z: 20.3, facingDeg: 90 },
      { x: 21.6, z: 21.2, facingDeg: 250 },
      { x: 17.0, z: 20.7, facingDeg: 90 },
    ],
    against:
      'The arch head at (19.8, 2.15, 20.3), the X-ray tunnel (21.7, 18.0), the tray table (20.2, 18.0), three officers.',
  },
  /** Gate row three, six metres of seats facing the glass, gate two's desk beyond. */
  gate: {
    place: 'airport-gate',
    camera: [
      { t: 0, pos: [33.2, 1.5, 16.0], look: [37.2, 0.7, 18.4] },
      { t: 5.5, pos: [35.2, 1.0, 16.9], look: [36.6, 0.75, 18.4] },
      { t: 10, pos: [34.0, 1.45, 16.2], look: [37.4, 0.8, 18.6] },
    ],
    spots: [
      { x: 36.1, z: 18.4, facingDeg: 270 },
      { x: 34.5, z: 17.5, facingDeg: 70 },
      { x: 38.8, z: 17.4, facingDeg: 90 },
      { x: 39.6, z: 17.2, facingDeg: 250 },
      { x: 33.8, z: 16.9, facingDeg: 60 },
    ],
    against:
      'Seat tops at y 0.46 along x 34 to 40, z 18.4; the gate desk (41.6, 16.4) and its totem (39.9, 16.3).',
  },
  /** Boarding: past gate two's desk towards the bridge door at the glass. */
  boarding: {
    place: 'airport-gate',
    camera: [
      { t: 0, pos: [37.5, 1.6, 21.6], look: [41.6, 1.1, 16.6] },
      { t: 5, pos: [39.0, 1.5, 20.2], look: [42.2, 1.2, 16.2] },
      { t: 9, pos: [38.6, 2.0, 18.6], look: [42.0, 2.4, 9.0] },
    ],
    spots: [
      { x: 41.0, z: 17.35, facingDeg: 160 },
      { x: 43.4, z: 15.4, facingDeg: 30 },
    ],
    against: 'The gate agents at (41.1, 15.6); the glass at z 14, the apron and the stands beyond.',
  },
} as const satisfies Readonly<Record<string, AirportAnchor>>;
