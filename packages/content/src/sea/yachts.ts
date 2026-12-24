/**
 * Gull Point's yachts (founder, 16 December: "I need many yachts, clean
 * living flows ... clean high quality looks ones with clean interior"):
 * four designs from an 18 m flybridge cruiser to a 45 m superyacht, moored
 * side-to along Yacht Row (a long pontoon off the breakwater's east arm)
 * and anchored out in the bay. Each has its own name, plate and owner
 * (`boatOwner`). Fictional names; no real yacht, yard or owner.
 * Metres and radians; the sea is towards -z; a yaw of 0 points the bow +x.
 */

export interface YachtDesign {
  readonly id: string;
  readonly length: number;
  readonly beam: number;
  readonly freeboard: number;
  readonly draft: number;
  readonly sheerRise: number;
  /** Decks of superstructure over the main deck: 1, 2 or 3. */
  readonly decks: 1 | 2 | 3;
  /** A flybridge on top under a hardtop with its own helm and sunpads. */
  readonly flybridge: boolean;
  /** The topsides, and the band of tinted glass along each deck. */
  readonly hull: string;
  /** A sport line: the house is lower and raked harder. */
  readonly sport: boolean;
}

export const YACHT_DESIGNS: Readonly<Record<string, YachtDesign>> = {
  cruiser: {
    id: 'cruiser',
    length: 18,
    beam: 5.0,
    freeboard: 1.7,
    draft: 1.2,
    sheerRise: 0.5,
    decks: 1,
    flybridge: true,
    hull: '#f4f2ec',
    sport: false,
  },
  coupe: {
    id: 'coupe',
    length: 24,
    beam: 5.6,
    freeboard: 1.9,
    draft: 1.5,
    sheerRise: 0.55,
    decks: 1,
    flybridge: true,
    hull: '#1d2a3d',
    sport: true,
  },
  tri: {
    id: 'tri',
    length: 34,
    beam: 7.4,
    freeboard: 2.3,
    draft: 2.0,
    sheerRise: 0.7,
    decks: 2,
    flybridge: true,
    hull: '#f4f2ec',
    sport: false,
  },
  superyacht: {
    id: 'superyacht',
    length: 45,
    beam: 8.8,
    freeboard: 2.7,
    draft: 2.6,
    sheerRise: 0.8,
    decks: 3,
    flybridge: false,
    hull: '#22344f',
    sport: false,
  },
};

export interface YachtBerth {
  readonly design: keyof typeof YACHT_DESIGNS;
  readonly name: string;
  readonly registration: string;
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  /** At anchor out in the bay (a slow swing), or alongside Yacht Row. */
  readonly anchored: boolean;
  /** The one whose saloon is open, lit and lived in. */
  readonly hero: boolean;
}

/** Yacht Row: the long pontoon west from the breakwater's east arm, on its floats. */
export const YACHT_ROW = {
  z: -100,
  fromX: 146,
  toX: 211,
  width: 3.0,
  /** Gap between a hull and the pontoon's edge, metres (the fenders). */
  standOff: 0.5,
} as const;

/** Half-beam of a design, for mooring it alongside. */
const alongside = (design: keyof typeof YACHT_DESIGNS, side: 1 | -1): number =>
  YACHT_ROW.z +
  side * (YACHT_ROW.width / 2 + YACHT_ROW.standOff + (YACHT_DESIGNS[design]?.beam ?? 5) / 2);

export const YACHTS: readonly YachtBerth[] = [
  /* North side of the row, bows west. */
  {
    design: 'coupe',
    name: 'Velvet Hour',
    registration: 'GP 512',
    x: 172,
    z: alongside('coupe', 1),
    yaw: Math.PI,
    anchored: false,
    hero: true,
  },
  {
    design: 'cruiser',
    name: 'Blue Haven',
    registration: 'GP 507',
    x: 196,
    z: alongside('cruiser', 1),
    yaw: Math.PI,
    anchored: false,
    hero: false,
  },
  /* South side, bows west. */
  {
    design: 'tri',
    name: 'Quiet Fortune',
    registration: 'GP 520',
    x: 170,
    z: alongside('tri', -1),
    yaw: Math.PI,
    anchored: false,
    hero: false,
  },
  {
    design: 'cruiser',
    name: 'Moonlit Bay',
    registration: 'GP 503',
    x: 200,
    z: alongside('cruiser', -1),
    yaw: Math.PI,
    anchored: false,
    hero: false,
  },
  /* At anchor in the bay. */
  {
    design: 'superyacht',
    name: 'Silver Wake',
    registration: 'GP 545',
    x: 30,
    z: -265,
    yaw: 2.6,
    anchored: true,
    hero: false,
  },
  {
    design: 'tri',
    name: 'Seventh Wave',
    registration: 'GP 533',
    x: 175,
    z: -235,
    yaw: 2.0,
    anchored: true,
    hero: false,
  },
  {
    design: 'coupe',
    name: 'Gilded Gull',
    registration: 'GP 528',
    x: -70,
    z: -195,
    yaw: 2.9,
    anchored: true,
    hero: false,
  },
];

/** Light in the hero's saloon: warm, and how bright by day and by night. */
export const YACHT_SALOON = {
  /** The oak laid over the deck: what is stood and sat on is over this. */
  floorM: 0.06,
  light: '#ffd6a0',
  dayIntensity: 0.55,
  nightIntensity: 1.4,
  sofa: '#e9e2d0',
  table: '#6b4a32',
  counter: '#f1eee6',
  counterTop: '#2b2f36',
} as const;
