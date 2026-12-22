/**
 * Kestrel Rise, the station quarter (ref 13): an island platform on a
 * viaduct above a quarter of shops and walk-ups, under a steel canopy,
 * with wires on every side. Metres; x runs along the line, z across it,
 * y up from the street. The trains are the network's own
 * (`RIVERSIDE_CENTRAL.train`), so the platform sits where they stop.
 */

import type { LandformSpec } from './landforms.js';

export const STATION_QUARTER = {
  /** Street to rail top. */
  railTop: 7.2,
  /** Rail top to the platform surface: the cars' floors are level with it. */
  platformHeight: 1.05,
  /** The island's half-width and its ends along the line. */
  islandHalf: 3.8,
  from: -56,
  to: 56,
  /** Each track's centre from the island's centreline. */
  trackZ: 5.4,
  /** The viaduct's deck: half-width, depth, piers. */
  viaductHalf: 8.4,
  deckDepth: 1.3,
  pierEvery: 18,
  viaductFrom: -420,
  viaductTo: 420,
  /** Sleepers are laid this far either way from the platform's middle: 100 metres past its ends. */
  sleepersTo: 156,
  canopy: {
    /** Platform surface to the underside of the roof at the eaves. */
    height: 4.1,
    half: 4.5,
    /** Columns along the centreline. */
    bay: 8,
    from: -48,
    to: 48,
  },
  /** Masts for the overhead wire, outside the tracks. */
  mastZ: 7.7,
  mastEvery: 44,
  contactHeight: 5.3,
  /** The streets either side of the viaduct, and the quarter's lots. */
  streetZ: 16,
  streetHalf: 3.6,
  pavement: 2.6,
  frontZ: 22.2,
  lotDepth: 12,
  backFrontZ: 44,
  lotsFrom: -230,
  lotsTo: 230,
  crossStreetX: 72,
  crossStreetHalf: 5,
  storeys: [2, 6] as const,
  storey: 3.0,
  shopHeight: 3.8,
  /** Morning haze: the quarter fades within a kilometre. */
  fog: { near: 40, far: 900 },
  /** Taller rows further out, for the skyline in the haze. */
  farRows: [82, 118] as const,
} as const;

export const STATION_QUARTER_LAND: readonly LandformSpec[] = [
  {
    id: 'north-ridge',
    x: -80,
    z: 520,
    rx: 1100,
    rz: 240,
    turn: 0.05,
    height: 120,
    level: 0,
    cliff: 0.1,
    forest: 0.85,
    crown: 7,
    conifer: false,
    beach: false,
    flatTop: false,
    seed: 4.1,
  },
  {
    id: 'south-ridge',
    x: 200,
    z: -560,
    rx: 1000,
    rz: 220,
    turn: -0.08,
    height: 90,
    level: 0,
    cliff: 0.1,
    forest: 0.8,
    crown: 7,
    conifer: false,
    beach: false,
    flatTop: false,
    seed: 7.3,
  },
];
