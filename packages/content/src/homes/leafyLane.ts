/**
 * Leafy Modern streets: the tuning for the residential lanes the roommates
 * live on (DECISIONS, 15 December 02:00 UTC). The generator that reads it is
 * `packages/world/src/homes/leafyLane.ts`; nothing here knows about three.js.
 *
 * The street section is the leafy suburb reference's: a narrow carriageway
 * with stone kerbs, a broad grass verge with mature trees in full leaf, a
 * pavement, then the front gardens. The lane bends gently, as the duplex
 * row's does, so the far end turns out of sight.
 */

import type { SpeciesId } from '../landscape/species.js';

/** Metres across the street, from the middle of the carriageway outwards. */
export interface LaneSection {
  readonly carriageway: number;
  /** Stone kerb, its width and how far it stands above the road. */
  readonly kerb: number;
  readonly kerbHeight: number;
  /** The grass verge between the kerb and the pavement, where the trees stand. */
  readonly verge: number;
  readonly pavement: number;
  /** The pavement's height over the road: the kerb's upstand, less a touch of fall. */
  readonly pavementHeight: number;
}

export interface LeafyLaneDef {
  readonly id: string;
  /** Original and place-free: no country, no real street. */
  readonly name: string;
  readonly seed: string;
  readonly section: LaneSection;
  /** The lane's centreline: z = amplitude · sin(2πx / wavelength + phase). */
  readonly curve: {
    readonly amplitude: number;
    readonly wavelength: number;
    readonly phase: number;
  };
  /** The road runs on this far past the last lot at each end, so the view never stops. */
  readonly runOut: number;
  /** Designs along each side, by id, in order along +x. */
  readonly north: readonly string[];
  readonly south: readonly string[];
  /** Metres between neighbouring lots. */
  readonly lotGap: number;
  /** Mature verge trees: the species mix, their spacing and how far each may wander. */
  readonly trees: {
    readonly species: readonly SpeciesId[];
    readonly spacing: number;
    readonly jitter: number;
    /** Mature: the top of the band, and a little past it. */
    readonly scale: readonly [number, number];
    /** Kept this far either side of a driveway or a path. */
    readonly clearOfAccess: number;
  };
  readonly lamps: {
    readonly spacing: number;
    readonly height: number;
    /** Each lamp's pool after dark: candela at full night, the cone's half angle (radians), reach (metres). */
    readonly pool: { readonly candela: number; readonly angle: number; readonly reach: number };
  };
  /** A few timber poles with wires, down one side. */
  readonly poles: { readonly spacing: number; readonly height: number; readonly sag: number };
  /** Share of houses with a car on the drive, and cars at the kerb. */
  readonly cars: { readonly onDrive: number; readonly atKerb: number };
  /** Paint on the colours parked cars are drawn in: muted, as a real street is. */
  readonly carColours: readonly string[];
  /** People on the pavements. */
  readonly walkers: number;
}

const SECTION: LaneSection = {
  carriageway: 6.4,
  kerb: 0.18,
  kerbHeight: 0.13,
  verge: 2.8,
  pavement: 1.9,
  pavementHeight: 0.12,
};

/**
 * Linden Rise: the roommates' leafy lane. Flat-roofed duplexes with their
 * gabled cousins between them, so no two neighbours are the same family, and
 * the Leafy block at the bend.
 */
export const LINDEN_RISE: LeafyLaneDef = {
  id: 'linden-rise',
  name: 'Linden Rise',
  seed: 'linden-rise-1',
  section: SECTION,
  curve: { amplitude: 4.5, wavelength: 300, phase: 0.9 },
  runOut: 70,
  north: [
    'duplex-stack',
    'leafy-gable',
    'duplex-split',
    'leafy-eaves',
    'duplex-corner',
    'leafy-gable',
    'duplex-stack',
    'leafy-block',
  ],
  south: [
    'leafy-eaves',
    'duplex-corner',
    'leafy-gable',
    'duplex-split',
    'leafy-eaves',
    'duplex-stack',
    'leafy-gable',
    'duplex-split',
    'duplex-corner',
  ],
  lotGap: 1.2,
  trees: {
    species: ['avenue-lime', 'avenue-oak', 'avenue-lime'],
    spacing: 15,
    jitter: 1.6,
    scale: [0.95, 1.15],
    clearOfAccess: 1.6,
  },
  lamps: { spacing: 32, height: 5.2, pool: { candela: 220, angle: 1, reach: 16 } },
  poles: { spacing: 38, height: 8.4, sag: 0.6 },
  cars: { onDrive: 0.7, atKerb: 3 },
  carColours: ['#2b2f35', '#c9ccd0', '#6b7480', '#7a2e2a', '#e9e9e6', '#33465a', '#4c4c48'],
  walkers: 9,
};

/**
 * Fern Close, Larkhill: the roommates' own close. Number 4 (a flat on each
 * floor) and Glasshouse (the glass bungalow) stand among Leafy neighbours,
 * with Number 14, Flat 3B's block, at the head of the close so the whole
 * cast's homes can be seen in one look. Number 14 stands on Market Row in
 * the game; it is here only for the harness view until CITY adopts it.
 */
export const FERN_CLOSE: LeafyLaneDef = {
  ...LINDEN_RISE,
  id: 'fern-close',
  name: 'Fern Close',
  seed: 'fern-close-1',
  curve: { amplitude: 3, wavelength: 220, phase: 0.2 },
  runOut: 60,
  north: ['leafy-gable', 'number-4', 'duplex-split', 'glasshouse', 'leafy-eaves', 'number-14'],
  south: [
    'duplex-corner',
    'leafy-eaves',
    'duplex-stack',
    'leafy-gable',
    'duplex-split',
    'leafy-eaves',
  ],
  walkers: 7,
};

export const LEAFY_LANES: readonly LeafyLaneDef[] = [LINDEN_RISE, FERN_CLOSE];
