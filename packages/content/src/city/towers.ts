/**
 * Towers: how tall the city stands, as data.
 *
 * The founder's references are cities, and the street was a small town:
 * nothing rose above the sixth storey (`docs/design/CITY-LEVEL.md`). These
 * numbers grow a tower out of the core of a street block, set back behind
 * the frontage that becomes its podium, and a ring of skyscrapers past the
 * district's edge. The generator is `packages/world/src/district/towers.ts`;
 * the facades are drawn from `TOWER_FACADES` in the client.
 */

/** The facade families. Each is one material, so one draw call for all of them. */
export type TowerFacade = 'curtain' | 'stone' | 'residential' | 'fins' | 'shopfront';

/** What stands on the roof. */
export type TowerCrown = 'plant' | 'mast' | 'band' | 'fins';

export interface TowerRule {
  /** Share of street blocks that grow a tower from their core, 0 to 1. */
  readonly share: number;
  /** Storeys, inclusive. */
  readonly minFloors: number;
  readonly maxFloors: number;
  /** One storey, metres. */
  readonly storey: number;
  /** How far the tower stands back from every street edge of its block, metres. */
  readonly setback: number;
  /** The smallest footprint side worth building, metres. */
  readonly minSide: number;
  /** Facade families and how often each is rolled. */
  readonly facades: readonly { readonly facade: TowerFacade; readonly weight: number }[];
  /** Tints multiplied over the facade's own colour, one per tower. */
  readonly tints: readonly string[];
}

/**
 * Downtown: Market Row and the blocks around it.
 *
 * Twenty to forty-four storeys is 70 to 150 metres, the band the founder's
 * street frames sit in; the tallest of the ring beyond go to 230. Seven
 * metres of setback keeps the tower's face behind the shops' fronts, so
 * from the pavement the frontage reads as a podium and the tower climbs
 * behind it, which is `ref-retail-street-towers-dusk.jpg` in one rule.
 */
export const DOWNTOWN_TOWERS: TowerRule = {
  share: 0.85,
  minFloors: 18,
  maxFloors: 44,
  storey: 3.5,
  setback: 7,
  minSide: 12,
  facades: [
    { facade: 'curtain', weight: 4 },
    { facade: 'stone', weight: 3 },
    { facade: 'residential', weight: 3 },
    { facade: 'fins', weight: 2 },
  ],
  tints: ['#ffffff', '#f2ece2', '#e6eef2', '#efe6da', '#dfe6e4', '#f6efe6'],
};

/**
 * Tower rules by name. A district names its rule rather than carrying it,
 * so a district's data stays a few kilobytes however rich the rule grows.
 */
export const TOWER_RULES = {
  downtown: DOWNTOWN_TOWERS,
} as const satisfies Readonly<Record<string, TowerRule>>;

export type TowerRuleId = keyof typeof TOWER_RULES;

/**
 * The ring of skyscrapers past the district (`QUALITY-BAR.md` rule 4: every
 * view ends in a city). Taller the further out, the tallest few well over
 * two hundred metres, and dense enough that every street ends in towers.
 */
export const SKYLINE_TOWERS = {
  /** Metres past the district's edge. */
  inner: 45,
  outer: 380,
  count: 240,
  minHeight: 40,
  maxHeight: 175,
  /** Share that are landmark-tall, and how tall those go. */
  tallShare: 0.1,
  tallMax: 235,
  minWidth: 18,
  maxWidth: 40,
  storey: 3.5,
  seed: 'riverside-skyline-02',
} as const;

/**
 * One facade family, in metres and colours. The client paints its maps from
 * these, so a facade's look is tuned here and never in the renderer.
 */
export interface TowerFacadeDef {
  /** One bay across, metres. */
  readonly bay: number;
  /** Bays and storeys in one painted tile; the tile repeats over the face. */
  readonly bays: number;
  readonly storeys: number;
  /** Share of a bay that is glass, across and up. */
  readonly glassWide: number;
  readonly glassTall: number;
  /** The wall, the frame and the glass, sRGB. */
  readonly wall: string;
  readonly frame: string;
  readonly glass: string;
  /** How mirror-like the glass is, 0 to 1. Curtain walls reflect the sky. */
  readonly glassMetal: number;
  readonly glassRough: number;
  readonly wallRough: number;
  /** A slab edge band at each floor, metres tall; 0 for none. */
  readonly slab: number;
  /** A balcony rail band at each floor: residential towers. */
  readonly balcony: boolean;
  /** A vertical fin at each bay edge: the dark-glass family. */
  readonly fin: boolean;
  /** Share of rooms lit after dark. */
  readonly lit: number;
  /** A shop's interior seen through the glass, lit day and night: the podium family. */
  readonly interior: boolean;
}

export const TOWER_FACADES: Readonly<Record<TowerFacade, TowerFacadeDef>> = {
  curtain: {
    bay: 1.6,
    bays: 8,
    storeys: 8,
    glassWide: 0.92,
    glassTall: 0.78,
    wall: '#56656f',
    frame: '#c9d0d4',
    glass: '#5f8299',
    glassMetal: 0.85,
    glassRough: 0.06,
    wallRough: 0.4,
    slab: 0,
    balcony: false,
    fin: false,
    lit: 0.3,
    interior: false,
  },
  stone: {
    bay: 3.2,
    bays: 6,
    storeys: 8,
    glassWide: 0.5,
    glassTall: 0.62,
    wall: '#cbbda5',
    frame: '#3d3a36',
    glass: '#33414a',
    glassMetal: 0.6,
    glassRough: 0.12,
    wallRough: 0.85,
    slab: 0.35,
    balcony: false,
    fin: false,
    lit: 0.34,
    interior: false,
  },
  residential: {
    bay: 3.4,
    bays: 6,
    storeys: 8,
    glassWide: 0.72,
    glassTall: 0.68,
    wall: '#ece8e0',
    frame: '#2f3235',
    glass: '#46606e',
    glassMetal: 0.65,
    glassRough: 0.1,
    wallRough: 0.75,
    slab: 0.4,
    balcony: true,
    fin: false,
    lit: 0.38,
    interior: false,
  },
  fins: {
    bay: 1.5,
    bays: 8,
    storeys: 8,
    glassWide: 0.84,
    glassTall: 0.84,
    wall: '#24292d',
    frame: '#9b7b55',
    glass: '#2c3a44',
    glassMetal: 0.9,
    glassRough: 0.05,
    wallRough: 0.5,
    slab: 0,
    balcony: false,
    fin: true,
    lit: 0.26,
    interior: false,
  },
  /*
   * The podium: a double-height shopfront, one storey of glass in slim dark
   * frames with a fascia band above it and the shop's own lit room behind,
   * which is the whole lower half of `ref-retail-street-towers-dusk.jpg`.
   */
  shopfront: {
    bay: 2.4,
    bays: 6,
    storeys: 1,
    glassWide: 0.9,
    glassTall: 0.66,
    wall: '#2b2a29',
    frame: '#1d1e20',
    glass: '#3c4a52',
    glassMetal: 0.35,
    glassRough: 0.08,
    wallRough: 0.6,
    slab: 0,
    balcony: false,
    fin: false,
    lit: 1,
    interior: true,
  },
};

/** Night: how bright a lit room burns, and the crown's light band. */
export const TOWER_NIGHT = {
  rooms: 1.15,
  crown: 2.4,
  /** The rooms are not dark by day: a hint of interior behind the glass. */
  roomsByDay: 0.0,
  /** A shop is lit all day; brighter once the street is dark. */
  shopsByDay: 0.55,
  shops: 1.6,
} as const;

/**
 * Downtown's sky backdrop: which panorama an hour shows, and how bright.
 * Hours on the sim clock; `apps/client/src/world/city/CitySky.tsx` reads it.
 */
export const CITY_SKY = {
  dawnFrom: 5.5,
  dayFrom: 8,
  dayTo: 17,
  goldenFrom: 17,
  duskFrom: 19.5,
  intensity: { day: 0.9, golden: 0.85, dusk: 0.7 },
  /** At full night the dusk panorama keeps this share, so stars of light stay. */
  nightShare: 0.25,
  /**
   * Aerial perspective: past `near` metres a tower fades toward its sky's
   * horizon haze, up to `amount` of it at `far`, so the skyline steps back
   * in paler layers instead of standing as flat slabs. The colours are the
   * cleaned panoramas' own horizon band (`ASSETS.csv`).
   */
  haze: {
    near: 60,
    far: 420,
    colour: { day: '#a3c2dc', golden: '#c9a9b8', dusk: '#6a5a86' },
    amount: { day: 0.55, golden: 0.5, dusk: 0.35 },
  },
  /** How strongly tower glass and metal mirror the sky panorama. */
  reflection: { day: 1, golden: 0.9, dusk: 0.45 },
} as const;

/**
 * The street wall: the ordinary buildings along the kerb, redrawn as a lit
 * shopfront podium with a painted facade above (`docs/design/CITY-LEVEL.md`).
 * Heights are rolled per building between these storeys, so the frontage
 * is a city street wall rather than a row of three-storey boxes.
 */
export const STREET_WALL = {
  /** The shopfront storey, metres: double height, like the references. */
  podium: 5,
  /** Upper storeys by silhouette family, inclusive. */
  storeys: {
    shophouse: [4, 8],
    tenement: [6, 11],
    tower: [12, 20],
  },
  storey: 3.4,
  /** Which facade families the floors above the shops take, and how often. */
  facades: [
    { facade: 'stone', weight: 4 },
    { facade: 'residential', weight: 4 },
    { facade: 'curtain', weight: 1 },
  ],
  /** The building's own colour is mixed this far towards white for the tint. */
  pale: 0.55,
  /** The glass canopy over the shops, metres out from the wall. */
  canopy: 1.6,
} as const satisfies {
  podium: number;
  storeys: Readonly<Record<string, readonly [number, number]>>;
  storey: number;
  facades: readonly { facade: TowerFacade; weight: number }[];
  pale: number;
  canopy: number;
};
