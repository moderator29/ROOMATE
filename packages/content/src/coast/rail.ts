/**
 * The seafront line: one halt on the shore, a single track along the
 * seawall, a level crossing where the beach road meets the coast road, and
 * our own two-tone tram-train (Cloud D Lane 37, `docs/design/coast/STATION.md`).
 *
 * The line is a Tailway line in shape (`TailwayLine`), so Lane 14's
 * timetable runs it unchanged. It is not in `TAILWAY_LINES` yet: adding it
 * there, and its stops to `TAILWAY_STOPS`, is Lane 14's adoption step. Its
 * stops are named here only; `runMinutes` fixes every run, so the timetable
 * does not need them placed in the city.
 *
 * Place coordinates are metres in the place's own frame: x along the track
 * (the tram's outbound run is +x), y up, z across it with the sea at -z.
 * Every name is ours. No real line, operator, station or place.
 */

import type { TailwayLine } from '../rail/network.js';

/** The halt players stand at. */
export const COAST_HALT_ID = 'gull-point';

export const COAST_LINE: TailwayLine = {
  id: 'shoreline',
  name: 'Shoreline',
  /* The board and fare model of a light line; the motion on show is `COAST_TRAM_SHOW`. */
  mode: 'glide',
  colour: '#5b3a6e',
  stops: ['cape-end', COAST_HALT_ID, 'harbour-steps'],
  path: [
    { x: -400, z: 0 },
    { x: 0, z: 0 },
    { x: 1800, z: 0 },
  ],
  ring: false,
  service: { first: 300, last: 1440 },
  /*
   * A tram every two hours each way, timed so the two directions call at the
   * halt an hour apart. At 1.5 real seconds a sim minute that is a tram past
   * the halt every 90 real seconds, alternating, and never two on the single
   * track in sight at once (a test holds this over a whole day).
   */
  headwayMinutes: 120,
  speedKph: 32,
  accelMinutes: 0.5,
  dwellMinutes: 1,
  runMinutes: { [`cape-end>${COAST_HALT_ID}`]: 8, [`${COAST_HALT_ID}>harbour-steps`]: 68 },
  platforms: {
    'cape-end': ['1', '1'],
    [COAST_HALT_ID]: ['1', '1'],
    'harbour-steps': ['1', '1'],
  },
  fare: 'glide',
  cars: 2,
};

/** What the signs and the line map say, in our own words. */
export const COAST_COPY = {
  haltName: 'Gull Point',
  haltCode: 'S3',
  lineName: 'Shoreline',
  /** The line map board, outbound order. The halt is the third. */
  mapStops: ['Cape End', 'Driftwood', 'Gull Point', 'Sea Steps', 'Lantern Bay', 'Harbour Steps'],
  /** The tram's destination blind for each direction. */
  blind: ['Harbour Steps', 'Cape End'] as const,
  fleetNumber: '07',
} as const;

/**
 * How the tram arrives, stands and leaves, in real seconds and metres. A
 * coastal tram is slow and gentle, unlike a metro: it comes in at about
 * 30 km/h, and its doors close exactly at the departure minute on the
 * timetable, the rule every platform in the game keeps.
 */
export const COAST_TRAM_SHOW = {
  approachSeconds: 14,
  doorsOpenSeconds: 1.6,
  boardSeconds: 9,
  doorsCloseSeconds: 2.2,
  departSeconds: 13,
  approachMetres: 95,
  departMetres: 110,
} as const;

/** The tram-train's body, metres. Two cars, one articulation. */
export const COAST_TRAM = {
  carLength: 12.6,
  gap: 0.7,
  carWidth: 2.5,
  /** Rail head to roof top. */
  height: 3.55,
  floor: 1.0,
  doorWidth: 1.1,
  doorHeight: 1.95,
  /** Doors per side per car, centres from the car centre. */
  doorX: [-3.6, 3.6],
} as const;

/** The track, the halt and the crossing, in place metres. */
export const COAST_LAYOUT = {
  trackZ: 0,
  gauge: 1.067,
  railTop: 0.32,
  /** The visible run of track, x. */
  trackFrom: -260,
  trackTo: 260,
  /** Where the front of a tram stops, outbound (+x); inbound stops mirrored about the halt centre. */
  haltCentreX: -14,
  stopMarkerOffset: 13.5,
  platform: { fromX: -42, toX: 14, edgeZ: 1.55, backZ: 6.4, height: 0.92 },
  canopy: { fromX: -32, toX: 2, height: 3.35 },
  crossing: { centreX: 34, roadWidth: 7.2 },
  coastRoad: { seaKerbZ: -14.2, landKerbZ: -4.6 },
  seawall: { topZ: -14.2, edgeZ: -17.4, height: 0.9 },
  /** Overhead line: mast spacing, contact wire and messenger height above the rail. */
  catenary: { spacing: 32, contactY: 5.3, messengerY: 6.55, mastZ: -2.9 },
} as const;

/**
 * The level crossing's timing, real seconds. The lamps and bell start
 * `warnSeconds` before any part of a tram reaches the crossing; the arms
 * start down `armsDelaySeconds` later and take `armsLowerSeconds`; they rise
 * once the tail has cleared the road by `clearMetres`, and the lamps stop
 * when the arms are up.
 */
export const COAST_CROSSING = {
  warnSeconds: 9,
  armsDelaySeconds: 2,
  armsLowerSeconds: 5,
  armsRiseSeconds: 4,
  clearMetres: 4,
  /** Metres either side of the road the crossing guards. */
  guardMetres: 3,
  /** Lamp flash rate, flashes a second per lamp. */
  flashHz: 0.9,
} as const;
